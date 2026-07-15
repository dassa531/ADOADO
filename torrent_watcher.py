import os
import sys
import xml.etree.ElementTree as ET
import urllib.request
import subprocess
import asyncio
import re
from telethon import TelegramClient

# Load Environment variables
BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN")
API_ID = os.getenv("TELEGRAM_API_ID")
API_HASH = os.getenv("TELEGRAM_API_HASH")
CHAT_ID = os.getenv("CHAT_ID")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

YTS_RSS_URL = "https://yts.mx/rss"
EZTV_RSS_URL = "https://eztv.re/ezrss.xml"
PROCESSED_FILE = "processed.txt"

# ─── Gemini Popularity Check ─────────────────────────────────────────────────
_gemini_popularity_cache: dict = {}

def is_series_popular_gemini(show_name: str) -> bool:
    """Ask Gemini if this TV series is currently popular/trending.
    Returns True if popular, False if obscure/unknown.
    Caches results to avoid repeated API calls for the same show."""
    if show_name in _gemini_popularity_cache:
        return _gemini_popularity_cache[show_name]
    
    if not GEMINI_API_KEY:
        print("⚠️ GEMINI_API_KEY not set — skipping popularity check, allowing series.")
        return True
    
    try:
        import json as _json
        import urllib.request as _req
        
        prompt = (
            f'Is "{show_name}" a currently popular or well-known TV series '
            f'that many people watch worldwide? Reply with ONLY "YES" or "NO". '
            f'Say YES for mainstream hits (Breaking Bad, Game of Thrones, Stranger Things, etc). '
            f'Say NO for obscure, low-budget, local, or very niche shows.'
        )
        
        url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={GEMINI_API_KEY}"
        payload = _json.dumps({"contents": [{"parts": [{"text": prompt}]}]}).encode('utf-8')
        request = _req.Request(url, data=payload, headers={'Content-Type': 'application/json'}, method='POST')
        
        with _req.urlopen(request, timeout=15) as resp:
            data = _json.loads(resp.read().decode('utf-8'))
            answer = data['candidates'][0]['content']['parts'][0]['text'].strip().upper()
            is_popular = answer.startswith('YES')
            print(f"🤖 Gemini popularity check: '{show_name}' → {answer} ({'✅ Allow' if is_popular else '🚫 Skip'})")
            _gemini_popularity_cache[show_name] = is_popular
            return is_popular
    except Exception as e:
        print(f"⚠️ Gemini popularity check failed for '{show_name}': {e} — allowing by default")
        _gemini_popularity_cache[show_name] = True
        return True


# ─── Blacklist: Title keywords to REJECT from both YTS and EZTV ───
TITLE_BLACKLIST_KEYWORDS = [
    # Cooking / Food
    "cook", "cooking", "kitchen", "chef", "bake", "baking", "bbq", "grill",
    "recipe", "food network", "masterchef", "top chef", "hell's kitchen",
    "great british bake", "chopped", "iron chef", "gordon ramsay",
    # Reality / Competition
    "survivor", "big brother", "bachelor", "bachelorette", "love island",
    "dancing with the stars", "american idol", "the voice", "x factor",
    "real housewives", "keeping up", "kardashian", "jersey shore",
    "90 day", "married at first", "naked and afraid", "alone",
    # Talk / Daytime
    "ellen", "oprah", "dr phil", "jerry springer", "maury", "late show",
    "tonight show", "late night", "daily show", "colbert", "fallon",
    "conan", "kimmel", "treehouse masters", "property brothers",
    # Documentary/non-fiction usually unwanted
    "60 minutes", "dateline", "20/20", "20 20",
    # Anime — blocked
    "anime", "[judas]", "[subsplease]", "[erai-raws]", "[horriblesubs]",
    "[commie]", "[ember]", "[yameii]", "[crunchyroll]",
]

# ─── Whitelist: TVmaze genres that ARE allowed ───
ALLOWED_GENRES = {
    "drama", "action", "adventure", "science-fiction", "science fiction",
    "fantasy", "thriller", "crime", "mystery", "horror",
    "supernatural", "espionage", "western", "historical", "war",
    "comedy",  # keep comedy series (sitcoms etc) but not reality
    # Note: "anime" removed — anime is blocked
}

# Import process_video elements dynamically
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from process_video import transcribe_video, translate_srt_to_sinhala, hardcode_subtitles, make_status_message, safe_edit

def load_processed_movies():
    if not os.path.exists(PROCESSED_FILE):
        return set()
    with open(PROCESSED_FILE, "r", encoding="utf-8") as f:
        return set(line.strip() for line in f if line.strip())

def save_processed_movie(movie_title):
    with open(PROCESSED_FILE, "a", encoding="utf-8") as f:
        f.write(f"{movie_title}\n")

def fetch_rss_feed(url):
    try:
        req = urllib.request.Request(
            url, 
            headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'}
        )
        with urllib.request.urlopen(req, timeout=20) as response:
            return response.read()
    except Exception as e:
        print(f"❌ Error fetching RSS Feed ({url}): {e}")
        return None

def select_best_yts_torrent(title, default_url):
    """Query YTS API to select 720p if size <= 1.5GB, otherwise look for 480p. Fallback to 720p if 480p is unavailable."""
    # title e.g. "Moana 2 (2024) [720p] [YTS.MX]"
    match = re.match(r'(.*?)\s*\((\d{4})\)', title)
    if match:
        clean_title = match.group(1).strip()
        year = match.group(2).strip()
        query = f"{clean_title} {year}"
    else:
        query = title.split("720p")[0].strip()
    
    try:
        import json
        url = f"https://yts.mx/api/v2/list_movies.json?query_term={urllib.parse.quote(query)}"
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req, timeout=10) as resp:
            data = json.loads(resp.read().decode('utf-8'))
            movies = data.get('data', {}).get('movies', [])
            if movies:
                movie = movies[0]
                torrents = movie.get('torrents', [])
                
                t_720 = next((t for t in torrents if t.get('quality') == '720p'), None)
                t_480 = next((t for t in torrents if t.get('quality') == '480p'), None)
                
                if t_720:
                    size_gb = t_720.get('size_bytes', 0) / (1024 * 1024 * 1024)
                    print(f"🎬 YTS API: Found 720p torrent of size {size_gb:.2f} GB")
                    if size_gb <= 1.5:
                        print("✅ Size is <= 1.5 GB. Selecting 720p.")
                        return t_720['url'], "720p"
                    else:
                        print(f"⚠️ 720p size ({size_gb:.2f} GB) > 1.5 GB. Looking for 480p...")
                        if t_480:
                            print("✅ Found 480p. Selecting 480p.")
                            return t_480['url'], "480p"
                        else:
                            print("⚠️ 480p not found. Falling back to 720p.")
                            return t_720['url'], "720p"
    except Exception as e:
        print(f"⚠️ Error selecting best YTS torrent via API: {e}")
    return default_url, "720p"

def parse_movies_from_yts(xml_data):
    movies = []
    if not xml_data:
        return movies
    try:
        root = ET.fromstring(xml_data)
        for item in root.findall('.//item'):
            title = item.find('title').text or ""
            enclosure = item.find('enclosure')
            torrent_url = enclosure.get('url') if enclosure is not None else None

            # Reject blacklisted titles (anime, cooking, reality shows etc.)
            if is_title_blacklisted(title):
                continue

            # Only accept 720p — skip 1080p to save processing time & storage
            if "720p" in title.lower() and "1080p" not in title.lower() and torrent_url:
                movies.append({
                    "title": title,
                    "download_url": torrent_url,
                    "type": "Movie"
                })
            elif "1080p" in title.lower():
                print(f"⏭️ Skipping 1080p: {title}")
    except Exception as e:
        print(f"❌ Error parsing YTS XML: {e}")
    return movies


def is_title_blacklisted(title):
    """Return True if the title contains any blacklisted keyword (cooking/reality/talk shows)."""
    title_lower = title.lower()
    for kw in TITLE_BLACKLIST_KEYWORDS:
        if kw in title_lower:
            print(f"🚫 Blacklisted keyword '{kw}' found in title: {title}")
            return True
    return False

def is_genre_allowed_tvmaze(show_name):
    """Query TVmaze to check if a show's genres are in the ALLOWED_GENRES whitelist.
    Returns True if allowed, False if it is a cooking/reality/talk show.
    Returns True (allow) on API errors so we don't block due to lookup failures."""
    try:
        url = f"https://api.tvmaze.com/singlesearch/shows?q={urllib.parse.quote(show_name)}"
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req, timeout=8) as resp:
            show = json.loads(resp.read().decode('utf-8'))
            genres = [g.lower() for g in show.get('genres', [])]
            show_type = (show.get('type') or "").lower()
            
            print(f"🔍 TVmaze: '{show_name}' → genres={genres}, type='{show_type}'")
            
            # Block explicitly non-scripted types
            if show_type in ("reality", "talk show", "game show", "documentary", "panel show", "variety"):
                print(f"🚫 Blocked by TVmaze show type: '{show_type}'")
                return False
            
            # If genres list is non-empty, require at least one allowed genre
            if genres:
                for g in genres:
                    if g in ALLOWED_GENRES:
                        return True
                print(f"🚫 No allowed genre found. Show genres: {genres}")
                return False
            
            # No genre info → allow (better than blocking legitimate shows)
            return True
    except Exception as e:
        print(f"⚠️ TVmaze genre check failed for '{show_name}': {e} — allowing by default")
        return True

def parse_series_from_eztv(xml_data):
    series = []
    if not xml_data:
        return series
    try:
        namespaces = {
            'torrent': 'http://xmlns.ezrss.it/0.1/',
            'eztv': 'https://eztv.re/'
        }
        root = ET.fromstring(xml_data)
        for item in root.findall('.//item'):
            title = item.find('title').text or ""

            # ── Layer 1: Fast title keyword blacklist ──
            if is_title_blacklisted(title):
                continue

            magnet_uri = None
            magnet_el = item.find('torrent:magnetURI', namespaces)
            if magnet_el is not None:
                magnet_uri = magnet_el.text
            else:
                magnet_el_alt = item.find('magnetURI')
                if magnet_el_alt is not None:
                    magnet_uri = magnet_el_alt.text

            if not magnet_uri:
                continue

            # Parse size in bytes
            size_bytes = 0
            size_el = item.find('torrent:contentLength', namespaces)
            if size_el is not None:
                try:
                    size_bytes = int(size_el.text)
                except ValueError:
                    pass
            
            if size_bytes == 0:
                desc_el = item.find('description')
                desc = (desc_el.text or "") if desc_el is not None else ""
                match = re.search(r'Size:\s*([\d\.]+)\s*(MB|GB)', desc, re.IGNORECASE)
                if match:
                    val = float(match.group(1))
                    unit = match.group(2).upper()
                    if unit == "MB":
                        size_bytes = int(val * 1024 * 1024)
                    else:
                        size_bytes = int(val * 1024 * 1024 * 1024)

            # Determine quality
            quality = "480p"
            if "720p" in title.lower():
                quality = "720p"
            elif "1080p" in title.lower():
                quality = "1080p"

            series.append({
                "title": title,
                "download_url": magnet_uri,
                "type": "Series",
                "quality": quality,
                "size_bytes": size_bytes
            })
    except Exception as e:
        print(f"❌ Error parsing EZTV XML: {e}")
    return series

def download_torrent_video(download_url, output_dir="downloads"):
    os.makedirs(output_dir, exist_ok=True)
    
    # Check if download URL is a magnet link or a direct HTTP torrent link
    if download_url.startswith("magnet:"):
        print("🎬 Downloading video from magnet link using aria2c...")
        aria_cmd = [
            "aria2c",
            "--seed-time=0",
            "--bt-metadata-only=false",
            "-d", output_dir,
            download_url
        ]
    else:
        torrent_file = os.path.join(output_dir, "movie.torrent")
        print(f"📥 Downloading Torrent file: {download_url}")
        try:
            urllib.request.urlretrieve(download_url, torrent_file)
        except Exception as e:
            print(f"❌ Failed to download torrent file: {e}")
            return None

        print("🎬 Downloading video using aria2c...")
        aria_cmd = [
            "aria2c",
            "--seed-time=0",
            "--follow-torrent=mem",
            "-d", output_dir,
            torrent_file
        ]
    
    # Run download process
    result = subprocess.run(aria_cmd, capture_output=True, text=True)
    if result.returncode != 0:
        print(f"❌ aria2c download failed:\n{result.stderr}")
        return None
        
    # Search for downloaded video file (.mp4 or .mkv)
    for root, dirs, files in os.walk(output_dir):
        for file in files:
            if file.lower().endswith(('.mp4', '.mkv')):
                return os.path.join(root, file)
                
    return None

import json

def get_metadata(title, release_type):
    """Fetch poster, genres, rating, and description using public APIs."""
    meta = {
        "poster_url": None,
        "genres": "Drama / Action",
        "rating": "N/A",
        "description": "No description available."
    }
    
    try:
        if release_type == "Movie":
            # Extract clean title: e.g., "Moana 2 2024 720p BluRay..." -> "Moana 2"
            clean_title = re.split(r'\s+\d{4}\s+720p', title, flags=re.IGNORECASE)[0].strip()
            # If split failed, fallback to 720p split
            if clean_title == title:
                clean_title = title.split("720p")[0].strip()
            
            url = f"https://yts.mx/api/v2/list_movies.json?query_term={urllib.parse.quote(clean_title)}"
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(req, timeout=10) as resp:
                data = json.loads(resp.read().decode('utf-8'))
                movies = data.get('data', {}).get('movies', [])
                if movies:
                    movie = movies[0]
                    meta["poster_url"] = movie.get('large_cover_image') or movie.get('medium_cover_image')
                    meta["rating"] = str(movie.get('rating', 'N/A'))
                    if movie.get('genres'):
                        meta["genres"] = ", ".join(movie.get('genres'))
                    meta["description"] = movie.get('synopsis') or movie.get('description_full') or meta["description"]
                    
        else: # Series
            # Extract clean title: e.g., "House of the Dragon S02E01..." -> "House of the Dragon"
            clean_title = re.split(r'\s+S\d+E\d+', title, flags=re.IGNORECASE)[0].strip()
            if clean_title == title:
                clean_title = title.split("720p")[0].strip()
                
            url = f"https://api.tvmaze.com/singlesearch/shows?q={urllib.parse.quote(clean_title)}"
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(req, timeout=10) as resp:
                show = json.loads(resp.read().decode('utf-8'))
                if show:
                    if show.get('image'):
                        meta["poster_url"] = show['image'].get('original') or show['image'].get('medium')
                    if show.get('rating') and show['rating'].get('average'):
                        meta["rating"] = str(show['rating']['average'])
                    if show.get('genres'):
                        meta["genres"] = ", ".join(show['genres'])
                    if show.get('summary'):
                        # Strip HTML tags from summary
                        summary = re.sub(r'<[^>]*>', '', show['summary'])
                        meta["description"] = summary
    except Exception as e:
        print(f"⚠️ Error fetching metadata: {e}")
        
    return meta

async def process_and_upload(video_path, movie_title, release_type):
    print(f"🚀 Processing {release_type}: {movie_title}")
    client = TelegramClient('bot_watcher_session', int(API_ID), API_HASH)
    await client.start(bot_token=BOT_TOKEN)
    
    # Pre-warm Telethon's entity cache by fetching all dialogs the bot is part of.
    # Without this, get_entity(integer_id) fails on fresh sessions because
    # the bot has no local record of the channel's access hash.
    print("🔄 Pre-warming entity cache via get_dialogs()...")
    try:
        async for _ in client.iter_dialogs():
            pass  # Just iterate to populate the internal entity cache
        print("✅ Entity cache pre-warmed.")
    except Exception as dial_err:
        print(f"⚠️ Could not pre-warm entity cache: {dial_err}")

    # Resolve entities now that the cache is populated
    chat_entity = None
    info_channel_entity = None
    dest_entities = {}
    
    target_ids = {
        int(CHAT_ID): "chat_entity",
        -1002502414128: "info_channel_entity",
    }
    
    for cid in target_ids:
        try:
            entity = await client.get_entity(cid)
            dest_entities[cid] = entity
            if cid == int(CHAT_ID):
                chat_entity = entity
            if cid == -1002502414128:
                info_channel_entity = entity
            print(f"✅ Resolved entity for {cid}: {getattr(entity, 'title', entity)}")
        except Exception as ee:
            print(f"⚠️ Warning: Could not resolve entity for {cid}: {ee}")
            # Fall back to raw int; this will only work if Telegram accepts it
            dest_entities[cid] = cid
            if cid == int(CHAT_ID):
                chat_entity = int(CHAT_ID)  # last resort: use raw int
            if cid == -1002502414128:
                info_channel_entity = -1002502414128

    # 1. Send status notification
    status_msg = await client.send_message(
        chat_entity,
        f"🤖 **Auto Watcher:** Found new {release_type}: `{movie_title}`\nStarting transcription..."
    )
    
    eng_srt = "english.srt"
    sin_srt = "sinhala.srt"
    output_video = f"sinhala_{os.path.basename(video_path)}"
    
    try:
        # 2. Transcribe Video (English)
        await safe_edit(client, chat_entity, status_msg.id, f"🎙️ **Whisper:** Transcribing audio to English ({release_type})...")
        await transcribe_video(video_path, eng_srt, client, chat_entity, status_msg)
        
        # 3. Translate SRT to Sinhala
        await safe_edit(client, chat_entity, status_msg.id, "🧠 **Gemini:** Translating subtitles to Sinhala...")
        await translate_srt_to_sinhala(eng_srt, sin_srt, GEMINI_API_KEY, client, chat_entity, status_msg)
        
        # 4. Hardcode Subtitles into Video
        await safe_edit(client, chat_entity, status_msg.id, "🎬 **FFmpeg:** Burning Sinhala subtitles into video...")
        hardcode_subtitles(video_path, sin_srt, output_video)
        
        # 5. Upload finished movie/episode back to Telegram
        await safe_edit(client, chat_entity, status_msg.id, f"📤 **Telegram:** Uploading Sinhala subbed {release_type}...")
        
        async def upload_progress(sent_bytes, total_bytes):
            if total_bytes:
                pct = int((sent_bytes / total_bytes) * 100)
                if pct % 10 == 0:
                    await safe_edit(
                        client, chat_entity, status_msg.id,
                        f"📤 **Telegram:** Uploading Sinhala subbed {release_type}... {pct}% ({sent_bytes // (1024*1024)}MB / {total_bytes // (1024*1024)}MB)"
                    )
                    
        # Upload finished movie/episode to the target channel (CHAT_ID only)
        # Previously also uploaded to -1003627956547 but that was the same as CHAT_ID, causing double uploads
        dest_chats = [int(CHAT_ID)]
        for dest in dest_chats:
            print(f"📤 Uploading {release_type} to channel/chat: {dest}")
            await client.send_file(
                dest_entities.get(dest, dest),
                output_video,
                caption=f"🎥 **{movie_title}**\n\n⭐ Subtitles: Sinhala (Hardcoded)\n⭐ Type: {release_type}\n⭐ Powered by Flicknest Bot",
                supports_streaming=True,
                progress_callback=upload_progress if dest == int(CHAT_ID) else None
            )
        
        # 6. Fetch Metadata and Post Info Card to FLICK NEST Channel (-1002502414128)
        print("🔎 Fetching metadata for Sinhala Info Card...")
        meta = get_metadata(movie_title, release_type)
        
        # Shorten description if too long
        desc = meta["description"]
        if len(desc) > 500:
            desc = desc[:497] + "..."
            
        sinhala_card = (
            f"🎬 **{movie_title}**\n\n"
            f"🎭 **කාණ්ඩය (Genres):** {meta['genres']}\n"
            f"⭐ **IMDb අගය (Rating):** {meta['rating']}/10\n\n"
            f"📝 **කතාව (Description):**\n_{desc}_\n\n"
            f"───────────────────\n"
            f"🇱🇰 **Flicknest Cinema අත්දැකීම දැන්ම ලබාගන්න!**\n\n"
            f"මෙම {release_type.lower()} එක සඳහා **සිංහල උපසිරැසි (Sinhala Subtitles) වීඩියෝවටම ඇතුළත් කර (Hardcoded)** සකසා ඇත!\n\n"
            f"👇 **නොමිලේ නැරඹීමට හෝ Download කිරීමට පහත Bot වෙත පිවිස මෙම නම Search කරන්න:**\n"
            f"🤖 @Flixelaibot_new_bot"
        )
        
        info_channel = -1002502414128
        print(f"📤 Uploading Info Card to channel: {info_channel}")
        if meta["poster_url"]:
            # Download poster image locally
            poster_path = "poster.jpg"
            try:
                urllib.request.urlretrieve(meta["poster_url"], poster_path)
                await client.send_file(
                    info_channel_entity,
                    poster_path,
                    caption=sinhala_card
                )
                if os.path.exists(poster_path):
                    os.remove(poster_path)
            except Exception as pe:
                print(f"⚠️ Failed to send poster image, sending text card: {pe}")
                await client.send_message(info_channel_entity, sinhala_card)
        else:
            await client.send_message(info_channel_entity, sinhala_card)
            
        await client.send_message(
            chat_entity,
            f"✅ **Auto Watcher:** Successfully processed, uploaded movie, and posted Info Card!"
        )
        
        # Update Database
        save_processed_movie(movie_title)
        
    except Exception as e:
        print(f"❌ Error during auto processing: {e}")
        await client.send_message(
            int(CHAT_ID),
            f"❌ **Auto Watcher Error:** Failed to process `{movie_title}`. Error: `{str(e)[:200]}`"
        )
    finally:
        # Cleanup temporary files
        for f in [eng_srt, sin_srt, output_video, video_path]:
            if f and os.path.exists(f):
                try:
                    os.remove(f)
                except Exception:
                    pass
        await client.disconnect()

def clean_any_title(title):
    # Strip common quality tags and brackets to get base title/episode
    t = re.split(r'\s*\[?(?:720p|1080p|2160p|480p|3D|HDTV|WEB-DL|x264|x265)\]?', title, flags=re.IGNORECASE)[0].strip()
    t = re.sub(r'\[YTS\.MX\]', '', t, flags=re.IGNORECASE).strip()
    # Normalize series episode name e.g. "House of the Dragon S02E01"
    match = re.search(r'(.*?S\d+E\d+)', t, re.IGNORECASE)
    if match:
        return match.group(1).strip().lower()
    return t.strip().lower()

def load_processed_movies():
    if not os.path.exists(PROCESSED_FILE):
        return set()
    with open(PROCESSED_FILE, "r", encoding="utf-8") as f:
        return set(clean_any_title(line.strip()) for line in f if line.strip())

async def main():
    if not all([BOT_TOKEN, API_ID, API_HASH, CHAT_ID, GEMINI_API_KEY]):
        print("❌ Error: Missing required environment variables.")
        sys.exit(1)

    print("🔎 Fetching YTS RSS feed (Movies)...")
    yts_data = fetch_rss_feed(YTS_RSS_URL)
    yts_releases = parse_movies_from_yts(yts_data)
    print(f"Found {len(yts_releases)} movies in YTS feed.")

    print("🔎 Fetching EZTV RSS feed (TV Series)...")
    eztv_data = fetch_rss_feed(EZTV_RSS_URL)
    eztv_releases = parse_series_from_eztv(eztv_data)
    print(f"Found {len(eztv_releases)} episodes in EZTV feed.")

    processed = load_processed_movies()

    # Group EZTV releases by clean base title to choose best quality
    eztv_grouped = {}
    for r in eztv_releases:
        key = clean_any_title(r['title'])
        if key not in processed:
            if key not in eztv_grouped:
                eztv_grouped[key] = []
            eztv_grouped[key].append(r)

    # Process grouped EZTV series to select best torrent
    selected_series = []
    genre_checked_cache = {}  # Cache TVmaze results so we don't hit API for same show twice
    for key, items in eztv_grouped.items():
        # ── Layer 2: TVmaze genre whitelist check ──
        # Extract human-readable show name from the key (strip episode info)
        show_name_match = re.match(r'(.+?)\s+s\d+e\d+', key, re.IGNORECASE)
        show_name = show_name_match.group(1).strip() if show_name_match else key.strip()
        
        if show_name not in genre_checked_cache:
            genre_checked_cache[show_name] = is_genre_allowed_tvmaze(show_name)
        
        if not genre_checked_cache[show_name]:
            print(f"🚫 Skipping series (blocked by genre filter): {items[0]['title']}")
            continue

        # ── Layer 3: Gemini AI popularity check — only process famous/trending series ──
        if not is_series_popular_gemini(show_name):
            print(f"🚫 Skipping series (not popular enough per Gemini): {items[0]['title']}")
            continue

        # Find 720p item
        t_720 = next((item for item in items if item['quality'] == '720p'), None)
        # Find 480p/SD item
        t_480 = next((item for item in items if item['quality'] == '480p'), None)
        
        if t_720:
            size_gb = t_720['size_bytes'] / (1024 * 1024 * 1024)
            print(f"📺 Series Group '{key}': Found 720p version ({size_gb:.2f} GB)")
            if size_gb <= 1.5:
                print("✅ Size <= 1.5 GB. Selecting 720p.")
                selected_series.append(t_720)
            else:
                print("⚠️ Size > 1.5 GB. Looking for 480p...")
                if t_480:
                    print("✅ Found 480p. Selecting 480p.")
                    selected_series.append(t_480)
                else:
                    print("⚠️ 480p not found. Falling back to 720p.")
                    selected_series.append(t_720)
        elif t_480:
            print(f"📺 Series Group '{key}': Only 480p version found. Selecting 480p.")
            selected_series.append(t_480)
        elif items:
            # Fallback to whatever is available
            selected_series.append(items[0])

    # Group YTS movies by clean base title
    yts_grouped = {}
    for r in yts_releases:
        key = clean_any_title(r['title'])
        if key not in processed:
            if key not in yts_grouped:
                yts_grouped[key] = []
            yts_grouped[key].append(r)

    selected_movies = []
    for key, items in yts_grouped.items():
        # Find 720p item in feed as fallback
        t_720 = next((item for item in items if "720p" in item['title'].lower()), items[0])
        # Resolve best torrent via YTS API
        best_url, q = select_best_yts_torrent(t_720['title'], t_720['download_url'])
        t_720['download_url'] = best_url
        t_720['title'] = re.sub(r'720p|1080p', q, t_720['title'], flags=re.IGNORECASE)
        selected_movies.append(t_720)

    all_new_releases = selected_series + selected_movies
    
    if not all_new_releases:
        print("✅ No new movies or series episodes to process.")
        return

    # Process only the oldest new release to stay safe on runner resource limits
    target = all_new_releases[0] # Using 0 index to get the oldest release in the feed
    print(f"✨ New Release Identified ({target['type']}): {target['title']}")
    
    video_path = download_torrent_video(target['download_url'])
    if video_path and os.path.exists(video_path):
        print(f"✅ Video file downloaded successfully: {video_path}")
        await process_and_upload(video_path, target['title'], target['type'])
    else:
        print("❌ Failed to download torrent video.")

if __name__ == "__main__":
    asyncio.run(main())
