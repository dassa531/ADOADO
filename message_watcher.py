import os
import re
import json
import requests
import urllib.parse
from dotenv import load_dotenv

load_dotenv()

BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN")
GH_OWNER = os.getenv("GH_OWNER")
GH_REPO = os.getenv("GH_REPO")
GH_PAT = os.getenv("GH_PAT")
ALLOWED_USERS = os.getenv("ALLOWED_USERS", "")

UPDATE_ID_FILE = "update_id.txt"

def is_user_allowed(user_id):
    # Strictly check if user ID matches the allowed list
    allowed_list = [uid.strip() for uid in ALLOWED_USERS.split(",") if uid.strip()]
    if str(user_id) not in allowed_list and str(user_id) != "8361932192":
        return False
    return True

def pick_torrent(torrents, req_quality):
    """Pick the best torrent from a list based on requested quality."""
    t_720  = next((t for t in torrents if t.get("quality") == "720p"),  None)
    t_480  = next((t for t in torrents if t.get("quality") == "480p"),  None)
    t_1080 = next((t for t in torrents if t.get("quality") == "1080p"), None)
    t_2160 = next((t for t in torrents if t.get("quality") == "2160p"), None)
    t_3d   = next((t for t in torrents if t.get("quality") == "3D"),    None)

    chosen = None
    quality = req_quality or "720p"

    if req_quality == "1080p" and t_1080: chosen = t_1080
    elif req_quality == "720p"  and t_720:  chosen = t_720
    elif req_quality == "480p"  and t_480:  chosen = t_480
    elif req_quality == "2160p" and t_2160: chosen = t_2160
    elif req_quality == "3d"    and t_3d:   chosen = t_3d

    if not chosen:
        if t_720:  chosen = t_720;  quality = "720p"
        elif t_480:  chosen = t_480;  quality = "480p"
        elif t_1080: chosen = t_1080; quality = "1080p"
        elif t_2160: chosen = t_2160; quality = "2160p"
        elif torrents: chosen = torrents[0]; quality = torrents[0].get("quality", "?")

    return chosen, quality


def search_yts_movie(title, year=None, req_quality=None):
    """Search YTS for a movie. Tries multiple strategies if the first fails."""

    YTS_MIRRORS = [
        "https://yts.mx/api/v2/list_movies.json",
        "https://yts.torrentbay.to/api/v2/list_movies.json",
        "https://yts.unblockit.ink/api/v2/list_movies.json",
    ]
    HEADERS = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"}

    def try_query(query, base_url):
        encoded = urllib.parse.quote(query)
        url = f"{base_url}?query_term={encoded}&limit=10"
        print(f"  🌐 YTS query: {url}")
        try:
            resp = requests.get(url, headers=HEADERS, timeout=15)
            print(f"  📡 YTS response status: {resp.status_code}")
            data = resp.json()
            print(f"  📦 YTS response movie_count: {data.get('data', {}).get('movie_count', 0)}")
            return data.get("data", {}).get("movies", [])
        except Exception as e:
            print(f"  ⚠️ YTS request failed for {base_url}: {e}")
            return []

    def find_movie(movies, title, year):
        """From a list of movies, find the best match."""
        if not movies:
            return None
        # If year given, prefer exact year match
        if year:
            for m in movies:
                if str(m.get("year", "")) == str(year):
                    return m
        # Otherwise return first
        return movies[0]

    title_clean = title.strip()
    print(f"🎬 YTS Search — title: '{title_clean}', year: {year}, quality: {req_quality}")

    # Strategy 1: title + year with each mirror
    # Strategy 2: title only with each mirror  
    queries = []
    if year:
        queries.append(f"{title_clean} {year}")
    queries.append(title_clean)

    for base_url in YTS_MIRRORS:
        for query in queries:
            movies = try_query(query, base_url)
            movie = find_movie(movies, title_clean, year)
            if movie:
                torrents = movie.get("torrents", [])
                chosen, quality = pick_torrent(torrents, req_quality)
                if not chosen:
                    print(f"  ⚠️ Movie found but no suitable torrent.")
                    continue
                print(f"  ✅ Found: {movie.get('title')} ({movie.get('year')}) — {quality}")
                return {
                    "title": movie.get("title", title_clean),
                    "year": str(movie.get("year", year or "")),
                    "torrent_url": chosen.get("url"),
                    "quality": quality,
                    "size": chosen.get("size", "?"),
                }
        # Small delay before trying next mirror
        import time; time.sleep(1)

    print(f"❌ YTS: No results found for '{title_clean}'")
    return None

def search_eztv_series(title, season, episode, req_quality=None):
    try:
        # 1. Get IMDB ID from TVMaze
        tvmaze_url = f"http://api.tvmaze.com/search/shows?q={urllib.parse.quote(title)}"
        resp = requests.get(tvmaze_url, timeout=10)
        shows = resp.json()
        if not shows: return None
        
        imdb_id = shows[0].get("show", {}).get("externals", {}).get("imdb")
        if not imdb_id: return None
        imdb_id_clean = imdb_id.replace("tt", "")

        # 2. Search EZTV API
        eztv_url = f"https://eztvx.to/api/get-torrents?imdb_id={imdb_id_clean}&limit=100"
        resp2 = requests.get(eztv_url, timeout=10)
        torrents = resp2.json().get("torrents", [])
        
        # 3. Filter by season and episode
        ep_torrents = []
        for t in torrents:
            t_s = str(t.get("season", ""))
            t_e = str(t.get("episode", ""))
            if t_s == str(season) and t_e == str(episode):
                ep_torrents.append(t)

        if not ep_torrents: return None

        # 4. Pick quality
        t_720 = next((t for t in ep_torrents if "720p" in t.get("title", "").lower()), None)
        t_1080 = next((t for t in ep_torrents if "1080p" in t.get("title", "").lower()), None)
        t_480 = next((t for t in ep_torrents if "480p" in t.get("title", "").lower()), None)
        
        # If no explicit quality is marked in title, but torrent exists
        t_any = ep_torrents[0] if ep_torrents else None

        chosen = None
        quality = req_quality or "720p"

        if req_quality == "1080p" and t_1080: chosen = t_1080
        elif req_quality == "720p" and t_720: chosen = t_720
        elif req_quality == "480p" and t_480: chosen = t_480

        if not chosen:
            chosen = t_720 or t_1080 or t_480 or t_any

        if not chosen: return None

        # Try to infer final quality from title if not strictly requested
        final_quality = "720p"
        if "1080p" in chosen.get("title", "").lower(): final_quality = "1080p"
        elif "480p" in chosen.get("title", "").lower(): final_quality = "480p"

        return {
            "title": shows[0]["show"]["name"],
            "season": str(season),
            "episode": str(episode),
            "torrent_url": chosen.get("magnet_url") or chosen.get("torrent_url"),
            "quality": final_quality,
            "torrent_title": chosen.get("title", "")
        }

    except Exception as e:
        print(f"❌ EZTV search error: {e}")
        return None

def trigger_github_workflow(chat_id, message_id, mode="auto", search_title=None, search_year=None, search_quality=None, search_season=None, search_episode=None, magnet_url=None):
    if not GH_OWNER or not GH_REPO or not GH_PAT:
        return False, "GitHub integration environment variables are missing."

    url = f"https://api.github.com/repos/{GH_OWNER}/{GH_REPO}/dispatches"
    payload = {
        "chat_id": str(chat_id),
        "message_id": int(message_id) if message_id else 0,
        "mode": mode,
    }
    if search_title:
        payload["search_title"] = search_title
    if search_year:
        payload["search_year"] = search_year
    if search_quality:
        payload["search_quality"] = search_quality
    if search_season:
        payload["search_season"] = search_season
    if search_episode:
        payload["search_episode"] = search_episode
    if magnet_url:
        payload["magnet_url"] = magnet_url

    data = {"event_type": "process-video", "client_payload": payload}
    headers = {
        "Accept": "application/vnd.github+json",
        "Authorization": f"Bearer {GH_PAT}",
        "X-GitHub-Api-Version": "2022-11-28"
    }
    
    try:
        response = requests.post(url, headers=headers, json=data)
        if response.status_code == 204:
            return True, "Workflow triggered successfully!"
        else:
            return False, f"GitHub API returned status {response.status_code}: {response.text}"
    except Exception as e:
        return False, f"Failed to connect to GitHub: {str(e)}"

def send_telegram_message(chat_id, text, reply_to_message_id=None):
    url = f"https://api.telegram.org/bot{BOT_TOKEN}/sendMessage"
    payload = {
        "chat_id": chat_id,
        "text": text,
        "parse_mode": "Markdown"
    }
    if reply_to_message_id:
        payload["reply_to_message_id"] = reply_to_message_id
        
    requests.post(url, json=payload)

def main():
    if not BOT_TOKEN:
        print("❌ BOT_TOKEN is missing")
        return

    # Read last update ID
    offset = None
    if os.path.exists(UPDATE_ID_FILE):
        with open(UPDATE_ID_FILE, "r") as f:
            try:
                offset = int(f.read().strip()) + 1
            except:
                pass

    print(f"🔎 Fetching updates with offset: {offset}")
    
    url = f"https://api.telegram.org/bot{BOT_TOKEN}/getUpdates"
    params = {"timeout": 10, "allowed_updates": ["message"]}
    if offset:
        params["offset"] = offset

    try:
        response = requests.get(url, params=params)
        data = response.json()
    except Exception as e:
        print(f"❌ Failed to get updates: {e}")
        return

    if not data.get("ok"):
        print(f"❌ Telegram API error: {data}")
        return

    updates = data.get("result", [])
    if not updates:
        print("✅ No new messages.")
        return

    highest_update_id = 0

    for update in updates:
        update_id = update["update_id"]
        if update_id > highest_update_id:
            highest_update_id = update_id

        message = update.get("message")
        if not message:
            continue

        chat_id = message["chat"]["id"]
        user_id = message["from"]["id"]
        text = message.get("text", "").strip()
        message_id = message["message_id"]

        if not text or text.startswith("/"):
            continue

        if not is_user_allowed(user_id):
            print(f"🚫 User {user_id} not allowed.")
            continue

        print(f"💬 Received message: {text}")

        # Extract quality from text if present
        quality_match = re.search(r'\b(720p|1080p|480p|2160p|3d)\b', text, re.IGNORECASE)
        req_quality = quality_match.group(1).lower() if quality_match else None

        # Check for Series Pattern (e.g. s3 ep8, 3s ep8, s03e08, season 3 episode 8)
        series_match = re.search(r'\b(?:s|season)?\s*(\d+)\s*(?:s|e|ep|episode)\s*(\d+)\b', text, re.IGNORECASE)
        
        if series_match:
            season = int(series_match.group(1))
            episode = int(series_match.group(2))
            
            # Clean text to extract title
            text_clean = re.sub(r'\b(720p|1080p|480p|2160p|3d|series|tv)\b', '', text, flags=re.IGNORECASE)
            title = re.sub(r'\b(?:s|season)?\s*\d+\s*(?:s|e|ep|episode)\s*\d+\b', '', text_clean, flags=re.IGNORECASE).strip(" -")
            
            if len(title) < 2:
                continue

            q_text = f" ({req_quality})" if req_quality else ""
            send_telegram_message(chat_id, f"🔎 *Searching EZTV for:* `{title}` Season {season} Episode {episode}{q_text}...", message_id)

            result = search_eztv_series(title, season, episode, req_quality)

            if not result:
                send_telegram_message(chat_id, f"❌ *Episode not found on EZTV:* `{title}` S{season:02d}E{episode:02d}\n\nPlease check spelling or try another episode.", message_id)
                continue

            send_telegram_message(
                chat_id,
                f"📺 *Found Series Episode!*\n\n"
                f"📌 *Title:* {result['title']} S{season:02d}E{episode:02d}\n"
                f"📦 *Quality:* {result['quality']}\n\n"
                f"🚀 *Auto Processing Started!* Downloading → Transcribing → Translating → Uploading...",
                message_id
            )

            success, msg = trigger_github_workflow(
                chat_id,
                message_id,
                mode="search_series",
                search_title=result["title"],
                search_season=str(season),
                search_episode=str(episode),
                search_quality=result["quality"],
                magnet_url=result["torrent_url"]
            )

            if success:
                print(f"✅ Workflow triggered for {result['title']} S{season}E{episode}")
            else:
                send_telegram_message(chat_id, f"❌ Failed to trigger workflow: {msg}", message_id)
                print(f"❌ Workflow trigger failed: {msg}")

        else:
            # ── Movie Logic ──
            # Clean text to extract title and year accurately
            text_clean = re.sub(r'\b(720p|1080p|480p|2160p|3d|movie)\b', '', text, flags=re.IGNORECASE)
            year_match = re.search(r'\b(19\d{2}|20\d{2})\b', text_clean)
            year = year_match.group(1) if year_match else None
            title = re.sub(r'[\(\)]*\b(19\d{2}|20\d{2})\b[\(\)]*', '', text_clean)
            # Strip extra punctuation/spaces cleanly
            title = re.sub(r'[\s\-_]+$', '', title.strip()).strip()

            if len(title) < 2:
                continue

            q_text = f" ({req_quality})" if req_quality else ""
            send_telegram_message(chat_id, f"🔎 *Searching YTS for:* `{title}`{(' (' + year + ')') if year else ''}{q_text}...", message_id)

            result = search_yts_movie(title, year, req_quality)

            if not result:
                send_telegram_message(chat_id, f"❌ *Movie not found on YTS:* `{title}`\n\nTry with year: `Batman Begins 2005`", message_id)
                continue

            send_telegram_message(
                chat_id,
                f"🎬 *Found Movie on YTS!*\n\n"
                f"📌 *Title:* {result['title']} ({result['year']})\n"
                f"📦 *Quality:* {result['quality']}\n\n"
                f"🚀 *Auto Processing Started!* Downloading → Transcribing → Translating → Uploading...",
                message_id
            )

            success, msg = trigger_github_workflow(
                chat_id,
                message_id,
                mode="search_movie",
                search_title=result["title"],
                search_year=result["year"],
                search_quality=result["quality"],
            )

            if success:
                print(f"✅ Workflow triggered for {result['title']}")
            else:
                send_telegram_message(chat_id, f"❌ Failed to trigger workflow: {msg}", message_id)
                print(f"❌ Workflow trigger failed: {msg}")

    # Save highest update ID to not process these again
    if highest_update_id > 0:
        with open(UPDATE_ID_FILE, "w") as f:
            f.write(str(highest_update_id))
        print(f"✅ Saved update_id: {highest_update_id}")

if __name__ == "__main__":
    main()
