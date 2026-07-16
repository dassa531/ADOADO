import json
import os
import sys
import asyncio
import time
import base64
from asyncio import CancelledError
import subprocess
import math
import requests  # pyrefly: ignore [missing-import]
# pyrefly: ignore [missing-import]
from telethon import TelegramClient
# pyrefly: ignore [missing-import]
from telethon.errors import FloodWaitError
# pyrefly: ignore [missing-import]
from telethon.tl.types import DocumentAttributeVideo
# pyrefly: ignore [missing-import]
from google import genai
# pyrefly: ignore [missing-import]
from faster_whisper import WhisperModel
from dotenv import load_dotenv

load_dotenv()

# ─── Throttled Edit Helper ─────────────────────────────────────────────────────
_last_edit_time: float = 0.0
_EDIT_INTERVAL = 5.0  # minimum seconds between Telegram message edits

async def safe_edit(client, chat_id, msg_id, text, parse_mode="markdown"):
    """Edit a Telegram message with flood-wait handling and time throttling."""
    global _last_edit_time
    now = time.monotonic()
    if now - _last_edit_time < _EDIT_INTERVAL:
        return  # Too soon — skip this update
    try:
        await client.edit_message(chat_id, msg_id, text, parse_mode=parse_mode)
        _last_edit_time = time.monotonic()
    except FloodWaitError as fw:
        print(f"⚠️ Telegram FloodWait: sleeping {fw.seconds}s...")
        await asyncio.sleep(fw.seconds + 1)
        try:
            await client.edit_message(chat_id, msg_id, text, parse_mode=parse_mode)
            _last_edit_time = time.monotonic()
        except Exception:
            pass
    except Exception:
        pass  # Ignore other edit errors (e.g. message not modified)

# Load environment variables
BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN")
API_ID = os.getenv("TELEGRAM_API_ID")
API_HASH = os.getenv("TELEGRAM_API_HASH")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
GH_PAT = os.getenv("GH_PAT")
GH_OWNER = os.getenv("GH_OWNER")
GH_REPO = os.getenv("GH_REPO")
GITHUB_RUN_ID = os.getenv("GITHUB_RUN_ID")  # Auto-set by GitHub Actions runner
CHAT_ID = os.getenv("CHAT_ID")
MESSAGE_ID = os.getenv("MESSAGE_ID")

# ─── Cancellation Check ────────────────────────────────────────────────────────

def check_if_cancelled() -> bool:
    """Check if this GitHub Actions run has been cancelled by the user."""
    if not all([GH_PAT, GH_OWNER, GH_REPO, GITHUB_RUN_ID]):
        return False
    try:
        resp = requests.get(
            f"https://api.github.com/repos/{GH_OWNER}/{GH_REPO}/actions/runs/{GITHUB_RUN_ID}",
            headers={
                "Accept": "application/vnd.github+json",
                "Authorization": f"Bearer {GH_PAT}",
                "X-GitHub-Api-Version": "2022-11-28"
            },
            timeout=10
        )
        if resp.status_code == 200:
            status = resp.json().get("status", "")
            conclusion = resp.json().get("conclusion", "")
            return status == "completed" and conclusion == "cancelled"
    except Exception:
        pass
    return False

# ─── Progress Bar Helper ───────────────────────────────────────────────────────

def make_progress_bar(percent: int, length: int = 20) -> str:
    """Generate a beautiful progress bar string."""
    filled = int(length * percent / 100)
    bar = "█" * filled + "░" * (length - filled)
    return f"[{bar}] {percent}%"

def make_status_message(stage: str, percent: int, detail: str = "") -> str:
    """Build the full status message shown to the user."""
    bar = make_progress_bar(percent)
    
    stages = {
        "download":    ("📥", "Downloading Video"),
        "transcribe":  ("🎙️", "Transcribing Audio (Whisper AI)"),
        "translate":   ("🧠", "Translating to Sinhala (Gemini AI)"),
        "hardcode":    ("🎬", "Burning Subtitles (FFmpeg)"),
        "upload":      ("📤", "Uploading Final Video"),
        "done":        ("✅", "Processing Complete!"),
    }

    emoji, label = stages.get(stage, ("⚙️", stage))

    lines = [
        "🎬 *Flicknest Subtitle Engine*",
        "━━━━━━━━━━━━━━━━━━━━",
        "",
        f"{emoji} *{label}*",
        f"`{bar}`",
        "",
    ]

    # Show individual step status checklist
    step_list = [
        ("download",   "📥 Download Video"),
        ("transcribe", "🎙️ Transcribe Audio"),
        ("translate",  "🧠 Translate to Sinhala"),
        ("hardcode",   "🎬 Burn Subtitles"),
        ("upload",     "📤 Upload Final Video"),
    ]

    stage_order = [s[0] for s in step_list]
    current_idx = stage_order.index(stage) if stage in stage_order else -1

    for i, (s_key, s_label) in enumerate(step_list):
        if i < current_idx:
            lines.append(f"  ✅ {s_label}")
        elif i == current_idx:
            lines.append(f"  ▶️ {s_label}")
        else:
            lines.append(f"  ⏳ {s_label}")

    if detail:
        lines.append("")
        lines.append(f"📌 _{detail}_")

    lines.append("")
    lines.append("━━━━━━━━━━━━━━━━━━━━")
    lines.append("⭐ _Powered by Flicknest Automation Engine_")

    return "\n".join(lines)

# ─── Core Processing Functions ─────────────────────────────────────────────────

def format_timestamp(seconds):
    hours = int(seconds // 3600)
    minutes = int((seconds % 3600) // 60)
    secs = int(seconds % 60)
    msecs = int((seconds - int(seconds)) * 1000)
    return f"{hours:02d}:{minutes:02d}:{secs:02d},{msecs:03d}"

async def transcribe_video(video_path, srt_path, client, chat_id, status_msg):
    """Transcribe video audio to English SRT, with realtime segment progress."""
    print("🎙️ Whisper: Transcribing video to English SRT...")
    model = WhisperModel("small", device="cpu", compute_type="int8", num_workers=4)

    # Get video duration for progress calculation
    probe = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "default=noprint_wrappers=1:nokey=1", video_path],
        capture_output=True, text=True
    )
    try:
        total_duration = float(probe.stdout.strip())
    except Exception:
        total_duration = 0

    # beam_size=5 gives significantly better transcription accuracy (default whisper setting)
    # vad_filter=True prevents subtitles from appearing too early during silences
    segments_iter, info = model.transcribe(
        video_path, 
        beam_size=5, 
        vad_filter=True, 
        word_timestamps=True
    )
    
    all_segments = []
    last_update_pct = -1
    
    for segment in segments_iter:
        all_segments.append(segment)
        
        if total_duration > 0:
            raw_pct = (segment.end / total_duration) * 100
            # Map transcription progress to overall 10% → 45%
            overall_pct = int(10 + (raw_pct / 100) * 35)
        else:
            overall_pct = 25

        # Only update every 5% to avoid Telegram flood limits
        bucket = (overall_pct // 5) * 5
        if bucket != last_update_pct:
            last_update_pct = bucket
            detail = f"{int(segment.end // 60)}m {int(segment.end % 60)}s / {int(total_duration // 60)}m {int(total_duration % 60)}s transcribed"
            await safe_edit(
                client, chat_id, status_msg.id,
                make_status_message("transcribe", bucket, detail)
            )

    # Write SRT file
    with open(srt_path, "w", encoding="utf-8") as f:
        for idx, segment in enumerate(all_segments, 1):
            start_str = format_timestamp(segment.start)
            end_str = format_timestamp(segment.end)
            f.write(f"{idx}\n")
            f.write(f"{start_str} --> {end_str}\n")
            f.write(f"{segment.text.strip()}\n\n")

    print(f"✅ Whisper: Transcription completed. SRT saved to {srt_path}")

def sanitize_sinhala_srt(srt_text: str) -> str:
    """Remove rogue ASCII symbols and stray English letters from Sinhala subtitle text lines."""
    import re
    cleaned_lines = []
    timing_re = re.compile(r'^\d{2}:\d{2}:\d{2},\d{3}\s*-->\s*\d{2}:\d{2}:\d{2},\d{3}')
    index_re  = re.compile(r'^\d+\s*$')

    for line in srt_text.splitlines():
        stripped = line.strip()
        # Preserve blank lines, timing lines, and subtitle index lines as-is
        if not stripped or timing_re.match(stripped) or index_re.match(stripped):
            cleaned_lines.append(line)
            continue
        # This is a subtitle text line — clean it
        # 1. Remove rogue ASCII symbols (backtick, asterisk, pipe, tilde, caret, etc.)
        cleaned = re.sub(r'[`*|~^\\]', '', stripped)
        # 2. Remove isolated ASCII letters NOT surrounded by other ASCII (stray x, v, f inside Sinhala)
        #    Keeps English proper nouns (sequences of ASCII letters) but removes lone letters
        cleaned = re.sub(r'(?<=[^\x00-\x7F])([a-zA-Z])(?=[^\x00-\x7F])', '', cleaned)
        cleaned_lines.append(cleaned)

    return "\n".join(cleaned_lines)

async def translate_srt_to_sinhala(input_srt, output_srt, primary_api_key, client, chat_id, status_msg):
    """Translate English SRT to Sinhala concurrently with round-robin API key rotation and rate limit safety."""
    print("🧠 Gemini: Translating English SRT to Sinhala concurrently...")
    
    # ── 6 API Keys — Round-Robin rotation (cycling) ──
    # Keys 2-7 are loaded from environment variables to avoid exposing secrets in source code.
    # Add GEMINI_API_KEY_2 through GEMINI_API_KEY_7 to your .env file.
    import os as _os
    api_keys = [
        primary_api_key,                                      # Key 1 (from GitHub Secrets)
        _os.getenv("GEMINI_API_KEY_2", ""),  # Key 2
        _os.getenv("GEMINI_API_KEY_3", ""),  # Key 3
        _os.getenv("GEMINI_API_KEY_4", ""),  # Key 4
        _os.getenv("GEMINI_API_KEY_5", ""),  # Key 5
        _os.getenv("GEMINI_API_KEY_6", ""),  # Key 6
        _os.getenv("GEMINI_API_KEY_7", ""),  # Key 7
    ]
    # Remove any None/empty keys
    api_keys = [k for k in api_keys if k]
    total_keys = len(api_keys)
    print(f"🔑 Loaded {total_keys} API keys for sequential processing")

    with open(input_srt, "r", encoding="utf-8") as f:
        lines = f.readlines()

    blocks = []
    current_block = []
    for line in lines:
        current_block.append(line)
        if line.strip() == "":
            if current_block:
                blocks.append(current_block)
                current_block = []
    if current_block:
        blocks.append(current_block)

    chunk_size = 25
    total_chunks = math.ceil(len(blocks) / chunk_size)
    print(f"📦 Total subtitle blocks: {len(blocks)} → {total_chunks} chunks of {chunk_size}")

    translated_blocks = []
    translated_blocks.append(
        "1\n"
        "00:00:01,000 --> 00:00:08,000\n"
        "{\\an5\\fs64}"
        "<font color=\"#FFFF00\"><b>⭐ t.me/flicknest8 ⭐</b></font>\n"
        "<font color=\"#FFFFFF\">මෙම උපසිරැසි ගැන්වීම Flicknest කණ්ඩායම විසින් කරන ලද්දකි</font>\n"
        "<font color=\"#00FFFF\">සිංහල උපසිරැසි සහිතව Movies නැරඹීමට දැන්ම පිවිසෙන්න</font>\n"
        "Powered by <font color=\"#3498DB\">FLIXEL</font>\n\n\n"
    )

    for chunk_num, idx in enumerate(range(0, len(blocks), chunk_size), 1):
        chunk = blocks[idx: idx + chunk_size]
        chunk_text = "".join(["".join(b) for b in chunk])

        prompt = f"""You are a professional Sri Lankan movie subtitle translator with 15+ years of experience. \
Your job is to translate English movie subtitles into natural, fluent, spoken Sinhala (සිංහල) — \
exactly the way a skilled human subtitler would do it for a Sri Lankan cinema release.

CRITICAL TRANSLATION RULES:
1. NEVER do word-for-word (literal) translation. Always translate the MEANING and FEELING, not the words.
2. Use natural, everyday spoken Sinhala that Sri Lankan people actually say in conversation — NOT formal written Sinhala.
3. Adapt idioms, slang, and expressions culturally. If an English expression doesn't exist in Sinhala, find the closest natural Sinhala equivalent.
4. Match the emotion and tone: if the character is angry, the Sinhala should feel angry. If joking, make it sound like a joke.
5. Keep subtitles SHORT and punchy — just like real cinema subtitles. Avoid long sentences.
6. Do NOT use Google Translate style output. It should sound like a real Sri Lankan person speaking.
7. Common spoken forms to use:
   - "I" → "මං" (not "මම" in casual speech)
   - "you" → "ඔයා" or "උඹ" (depending on context/tone)
   - "we" → "අපි"
   - "he/she" → "එයා" or "උනා"
   - "don't" → "එපා" / "කරන්නෙ නෑ"
   - "I don't know" → "මං දන්නෙ නෑ"
   - "what are you doing?" → "ඔයා මොකද කරන්නෙ?"
   - Swear/strong emotions → use appropriate Sinhala equivalents naturally
8. For names, places, and technical words — keep them in English as-is.
9. CHARACTER PURITY RULES — VERY IMPORTANT:
   - The translated Sinhala text lines must contain ONLY Sinhala Unicode characters (U+0D80–U+0DFF), spaces, punctuation (.,!?-–…), and English proper nouns.
   - NEVER include backticks (`), asterisks (*), underscores (_), pipe (|), or any other ASCII symbols in the translated text.
   - NEVER mix English letters into Sinhala words (no 'x', 'v', 'f' etc. inside Sinhala words).
   - Vowel signs (pillam) must always be attached to their base consonant — do NOT place a virama (්) after a vowel sign.
10. STRICT FORMAT RULES — Do NOT change these:
   - Keep all line numbers exactly as they are
   - Keep all timing lines exactly as they are (e.g., 00:01:20,000 --> 00:01:23,000)
   - Only translate the subtitle text lines
   - Output ONLY valid SRT format. No explanations, no markdown, no extra text.

Here is the English SRT content to translate:
{chunk_text}
"""
        translated_text = None
        model_index = 0
        # Model fallback list — switches to next model on 503 overload
        model_list = ['gemini-3.1-flash-lite', 'gemini-3.5-flash', 'gemini-flash-latest']

        for attempt in range(1, total_keys * len(model_list) + 1):
            # Always cycle keys from Key #1 → Key #2 → ... → Key #7 → back to Key #1
            key_index = (attempt - 1) % total_keys
            current_key = api_keys[key_index]
            current_model = model_list[model_index % len(model_list)]

            try:
                gemini_client = genai.Client(api_key=current_key)

                def make_call(model=current_model, client=gemini_client):
                    return client.models.generate_content(
                        model=model,
                        contents=prompt,
                    )

                response = await asyncio.to_thread(make_call)
                clean_text = response.text.replace("```srt", "").replace("```", "").strip()
                clean_text = sanitize_sinhala_srt(clean_text)
                if clean_text:
                    translated_text = clean_text
                    print(f"  ✅ Chunk {chunk_num}/{total_chunks} done with Key #{key_index + 1} [{current_model}].")
                    break
                else:
                    print(f"  ⚠️ Chunk {chunk_num} attempt {attempt}: Empty response.")
            except Exception as e:
                err_msg = str(e)
                print(f"  ⚠️ Chunk {chunk_num} attempt {attempt} (Key #{key_index + 1}) error: {err_msg[:120]}")

                is_rate_limited = "429" in err_msg or "quota" in err_msg.lower() or "exhausted" in err_msg.lower()
                is_unavailable = "503" in err_msg or "unavailable" in err_msg.lower() or "high demand" in err_msg.lower()

                if is_rate_limited:
                    print(f"  🔄 Key #{key_index + 1} rate limited. Trying next key...")
                    # After trying all keys once, extract retry wait from error message
                    if (attempt % total_keys) == 0:
                        import re
                        match = re.search(r"retry in ([\d\.]+)\s*s", err_msg, re.IGNORECASE)
                        sleep_time = float(match.group(1)) + 1.0 if match else 10.0
                        print(f"  ⏳ All keys exhausted once. Sleeping {sleep_time:.1f}s...")
                        await asyncio.sleep(sleep_time)
                elif is_unavailable:
                    # Switch to next model in list instead of long sleep
                    model_index += 1
                    new_model = model_list[model_index % len(model_list)]
                    print(f"  🔀 Model overloaded (503). Switching to [{new_model}]...")
                    await asyncio.sleep(3)
                else:
                    await asyncio.sleep(2)

        if translated_text:
            translated_blocks.append(translated_text + "\n\n")
        else:
            print(f"  ❌ Chunk {chunk_num} failed all attempts. Keeping original English.")
            translated_blocks.append(chunk_text + "\n\n")

        # Sleep briefly between chunks to prevent hitting RPM limits
        await asyncio.sleep(2)

    with open(output_srt, "w", encoding="utf-8") as f:
        f.write("".join(translated_blocks))
    print(f"✅ Gemini: Translation completed. Sinhala SRT saved to {output_srt}")

def hardcode_subtitles(video_path, srt_path, output_path):
    """Burn Sinhala subtitles into the video using FFmpeg with Noto Sans Sinhala for proper pillam rendering."""
    print("🎬 FFmpeg: Hardcoding Sinhala subtitles onto video...")
    # NOTE: Using 'Noto Sans Sinhala' instead of LKLUG.
    # LKLUG lacks proper HarfBuzz/OpenType shaping → pillam (vowel marks) detach from base letters.
    # Noto Sans Sinhala has full complex script support → all pillam render correctly.

    # Verify SRT file exists before proceeding
    if not os.path.exists(srt_path):
        raise RuntimeError(f"SRT file not found: {srt_path}")
    srt_size = os.path.getsize(srt_path)
    print(f"✅ SRT file confirmed: {srt_path} ({srt_size} bytes)")

    # FFmpeg subtitles filter requires forward slashes and escaped colons in paths
    # e.g. C:\path\file.srt → C\:/path/file.srt
    safe_srt = srt_path.replace("\\", "/").replace(":", "\\:")

    # Verify Noto Sans Sinhala font is available
    font_check = subprocess.run(["fc-list"], capture_output=True, text=True)
    if "Noto Sans Sinhala" in font_check.stdout:
        print("✅ Font found: Noto Sans Sinhala")
    else:
        print("⚠️ WARNING: 'Noto Sans Sinhala' font NOT found! Subtitles may not render correctly.")
        print("Available Sinhala fonts:", [l for l in font_check.stdout.splitlines() if "inhala" in l or "lklug" in l.lower()])

    # Convert SRT → ASS for proper Sinhala complex script shaping via libass + HarfBuzz
    ass_path = srt_path.replace(".srt", ".ass")
    convert_cmd = [
        "ffmpeg", "-y",
        "-i", srt_path,
        ass_path
    ]
    conv_result = subprocess.run(convert_cmd, capture_output=True, text=True)
    if conv_result.returncode != 0 or not os.path.exists(ass_path):
        print("⚠️ SRT→ASS conversion failed, falling back to SRT filter.")
        ass_path = None
    else:
        print(f"✅ SRT→ASS conversion done: {ass_path}")
        # Patch the ASS file to use Noto Sans Sinhala font
        with open(ass_path, "r", encoding="utf-8") as f:
            ass_content = f.read()
        # Replace default font with Noto Sans Sinhala for proper pillam rendering
        ass_content = ass_content.replace("Fontname: Arial", "Fontname: Noto Sans Sinhala")
        ass_content = ass_content.replace("Fontname: Helvetica", "Fontname: Noto Sans Sinhala")
        import re

        # Fix PlayResX/PlayResY: libass needs correct resolution to compute line positions.
        # If PlayRes is 0x0 (FFmpeg default for SRT→ASS), libass stacks all lines on top of each other.
        ass_content = re.sub(r'PlayResX:\s*\d+', 'PlayResX: 1280', ass_content)
        ass_content = re.sub(r'PlayResY:\s*\d+', 'PlayResY: 720', ass_content)
        # WrapStyle 0 = smart wrap, 2 = no wrap (let libass handle long lines naturally)
        ass_content = re.sub(r'WrapStyle:\s*\d+', 'WrapStyle: 0', ass_content)

        def patch_style(line):
            if line.startswith("Style: Default"):
                parts = line.split(",")
                if len(parts) >= 23:
                    # ASS Style field order (comma-split):
                    # [0]=Name [1]=Font [2]=Size [3]=PrimaryColour [4]=SecondaryColour
                    # [5]=OutlineColour [6]=BackColour [7]=Bold [8]=Italic [9]=Underline
                    # [10]=StrikeOut [11]=ScaleX [12]=ScaleY [13]=Spacing [14]=Angle
                    # [15]=BorderStyle [16]=Outline [17]=Shadow [18]=Alignment
                    # [19]=MarginL [20]=MarginR [21]=MarginV [22]=Encoding
                    parts[1] = "Noto Sans Sinhala"  # Font name
                    parts[2] = "32"                  # Font size (increased for better readability)
                    parts[3] = "&H00FFFFFF"          # PrimaryColour (white)
                    parts[4] = "&H000000FF"          # SecondaryColour
                    parts[5] = "&H00000000"          # OutlineColour (black border)
                    parts[6] = "&H00000000"          # BackColour
                    parts[7] = "1"                   # Bold
                    parts[13] = "0"                  # Spacing (0 = default, Sinhala needs no extra spacing)
                    parts[15] = "1"                  # BorderStyle (outline=1)
                    parts[16] = "1.5"                # Outline width
                    parts[17] = "0"                  # Shadow (none)
                    parts[18] = "2"                  # Alignment: 2 = bottom-center
                    parts[19] = "20"                 # MarginL
                    parts[20] = "20"                 # MarginR
                    parts[21] = "40"                 # MarginV (distance from bottom)
                    return ",".join(parts)
            return line
        ass_lines = [patch_style(l) for l in ass_content.splitlines()]
        
        # Add permanent top-right watermark (ASS format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text)
        # Color &H800080& is dark purple in ASS (BBGGRR format). \an9 is top-right alignment. \fs24 is font size.
        watermark_line = "Dialogue: 0,0:00:00.00,9:59:59.99,Default,,0,0,0,,{\\an9\\c&H800080&\\b1\\fs24\\pos(1260,20)}Flicknest"
        
        # Insert watermark right after [Events] header or Format line
        events_idx = -1
        for i, line in enumerate(ass_lines):
            if line.startswith("Format: Layer, Start, End, Style, Name"):
                events_idx = i
                break
        
        if events_idx != -1:
            ass_lines.insert(events_idx + 1, watermark_line)
        else:
            ass_lines.append(watermark_line)

        with open(ass_path, "w", encoding="utf-8") as f:
            f.write("\n".join(ass_lines))
        print(f"✅ ASS patched: PlayRes=1280x720, WrapStyle=0, Font=Noto Sans Sinhala, Added Watermark")

    if ass_path and os.path.exists(ass_path):
        safe_ass = ass_path.replace("\\", "/").replace(":", "\\:")
        vf_filter = (
            f"scale='if(gt(ih,720),trunc(720*dar/2)*2,trunc(iw/2)*2)':'if(gt(ih,720),720,trunc(ih/2)*2)',setsar=1,"
            f"ass={safe_ass}:fontsdir=/usr/share/fonts/truetype/noto-sinhala"
        )
    else:
        # Fallback to SRT subtitles filter
        vf_filter = (
            f"scale='if(gt(ih,720),trunc(720*dar/2)*2,trunc(iw/2)*2)':'if(gt(ih,720),720,trunc(ih/2)*2)',setsar=1,"
            f"subtitles={safe_srt}:force_style='Fontname=Noto Sans Sinhala,FontSize=32,Bold=1,"
            f"PrimaryColour=&HFFFFFF,OutlineColour=&H000000,BorderStyle=1,Outline=1.5,Shadow=0,MarginV=40,Alignment=2'"
        )

    ffmpeg_cmd = [
        "ffmpeg",
        "-loglevel", "error",      # Changed from 'warning' to 'error' — surface audio failures clearly
        "-i", video_path,
        "-map", "0:v:0",           # Explicitly select first video stream
        "-map", "0:a:0?",          # Explicitly select first audio stream (? = optional, won't fail if none)
        "-vf", vf_filter,
        "-c:v", "libx264",
        "-preset", "ultrafast",   # Fastest encoding preset
        "-crf", "23",             # Good quality (0=lossless, 51=worst)
        "-pix_fmt", "yuv420p",    # Ensures broad compatibility (required for Telegram player)
        "-movflags", "+faststart", # Move MOOV atom to beginning — enables Telegram timeline/seeking
        "-threads", "0",          # Auto-use all CPU cores
        "-c:a", "aac",            # Re-encode audio to AAC for MP4 container compatibility
        "-ac", "2",               # Force stereo (2ch) — handles 5.1 surround from EZTV MKVs
        "-b:a", "192k",           # Higher bitrate for better audio quality
        "-af", "aresample=async=1:min_hard_comp=0.100000:first_pts=0",  # Fix audio sync drift
        output_path,
        "-y"
    ]
    print(f"Running FFmpeg command: {' '.join(ffmpeg_cmd)}")
    result = subprocess.run(ffmpeg_cmd, capture_output=True, text=True)
    # Always print stderr so font/subtitle warnings are visible in logs
    if result.stderr.strip():
        print(f"📋 FFmpeg log:\n{result.stderr.strip()}")
    if result.returncode != 0:
        raise RuntimeError("FFmpeg subtitle burning failed.")
    print(f"✅ FFmpeg: Subtitles burned successfully. Output file: {output_path}")

# ─── Pixeldrain, Gemini Metadata & Website Auto-post Helpers ───────────────────

def upload_to_pixeldrain(file_path):
    """Uploads the video file to Pixeldrain and returns direct stream and download links."""
    print(f"📤 Pixeldrain: Uploading file '{file_path}'...")
    try:
        url = "https://pixeldrain.com/api/file"
        file_name = os.path.basename(file_path)
        with open(file_path, "rb") as f:
            response = requests.post(
                url, 
                files={"file": f}, 
                data={"anonymous": "true"}
            )
        
        if response.status_code in [200, 201]:
            data = response.json()
            if data.get("success"):
                file_id = data.get("id")
                stream_link = f"https://pixeldrain.com/api/file/{file_id}"
                download_link = f"https://pixeldrain.com/api/file/{file_id}?download"
                print(f"✅ Pixeldrain: Upload success! ID: {file_id}")
                return stream_link, download_link
            
        print(f"❌ Pixeldrain: Upload response failed: {response.text}")
    except Exception as e:
        print(f"❌ Pixeldrain: Upload exception: {e}")
    return None, None

async def extract_movie_metadata(video_title, api_key):
    """Uses TMDB API to find/extract movie or series metadata based on the file name/title."""
    import re
    print(f"🎬 TMDB: Searching metadata for '{video_title}'...")

    tmdb_key = os.getenv("TMDB_API_KEY")
    if not tmdb_key:
        # Fallback to local API Key if api_key passed in is gemini key but we have tmdb_key in env
        tmdb_key = api_key

    # Clean video title to get a clean search query
    # E.g. "Movie.Title.2024.1080p.WEBRip..." -> "Movie Title"
    clean_query = video_title
    # Remove common video torrent naming patterns
    clean_query = re.sub(r'\b(1080p|720p|2160p|4k|uhd|bluray|hdtv|webrip|web-dl|x264|h264|x265|hevc|dd5\.1|dual|multi|aac|mp4|mkv)\b.*', '', clean_query, flags=re.IGNORECASE)
    # Remove year patterns but extract year if exists
    year_match = re.search(r'\b(19\d\d|20\d\d)\b', clean_query)
    target_year = year_match.group(1) if year_match else None
    if target_year:
        clean_query = clean_query.replace(target_year, '')
    
    clean_query = re.sub(r'[\.\-\_\+]', ' ', clean_query) # replace dots/dashes/underscores with spaces
    clean_query = re.sub(r'\s+', ' ', clean_query).strip() # trim multiple spaces

    # Identify if it is likely a TV Series (contains S01, E01, Episode, Season, etc.)
    is_series = False
    series_match = re.search(r'\b(s\d{1,2}e\d{1,2}|s\d{1,2}|e\d{1,2}|season\s*\d+|episode\s*\d+)\b', video_title, re.IGNORECASE)
    if series_match:
        is_series = True
        # Clean series season/episode info from the search query
        clean_query = re.sub(r'\b(s\d{1,2}e\d{1,2}|s\d{1,2}|e\d{1,2}|season\s*\d+|episode\s*\d+)\b.*', '', clean_query, flags=re.IGNORECASE).strip()

    print(f"🔍 TMDB: Cleaned query: '{clean_query}' (Category: {'Series' if is_series else 'Movie'}, Year: {target_year})")

    fallback_data = {
        "title": clean_query or video_title,
        "description": "No description available.",
        "genres": ["Action"],
        "actors": ["Unknown"],
        "director": "Unknown",
        "year": int(target_year) if target_year else 2026,
        "runtime": "Unknown",
        "rating": 7.0,
        "language": "English",
        "country": "Unknown",
        "trailerLink": "#",
        "imdbRating": 7.0,
        "quality": "1080p",
        "category": "Series" if is_series else "Movie",
        "poster": "https://picsum.photos/seed/default/400/600",
        "backdrop": "https://picsum.photos/seed/default/1920/1080"
    }

    if not tmdb_key:
        print("⚠️ TMDB: No TMDB_API_KEY found, returning fallback.")
        return fallback_data

    try:
        # Step 1: Search movie/tv show
        search_type = "tv" if is_series else "movie"
        search_url = f"https://api.themoviedb.org/3/search/{search_type}"
        params = {
            "api_key": tmdb_key,
            "query": clean_query,
            "language": "en-US"
        }
        if target_year:
            if is_series:
                params["first_air_date_year"] = target_year
            else:
                params["primary_release_year"] = target_year

        search_response = requests.get(search_url, params=params, timeout=10)
        if search_response.status_code != 200:
            print(f"⚠️ TMDB: Search API failed with status {search_response.status_code}")
            return fallback_data

        results = search_response.json().get("results", [])
        if not results:
            # Try searching without year if search failed
            if target_year:
                params.pop("primary_release_year", None)
                params.pop("first_air_date_year", None)
                search_response = requests.get(search_url, params=params, timeout=10)
                results = search_response.json().get("results", [])
            
            if not results and is_series:
                # Try fallback searching as movie if tv show search returned nothing
                search_url = "https://api.themoviedb.org/3/search/movie"
                search_response = requests.get(search_url, params={"api_key": tmdb_key, "query": clean_query}, timeout=10)
                results = search_response.json().get("results", [])
                if results:
                    is_series = False

        if not results:
            print("⚠️ TMDB: No search results found.")
            return fallback_data

        # Use the first result
        match_item = results[0]
        item_id = match_item.get("id")
        
        # Step 2: Fetch detailed metadata and credits
        detail_type = "tv" if is_series else "movie"
        detail_url = f"https://api.themoviedb.org/3/{detail_type}/{item_id}"
        detail_params = {
            "api_key": tmdb_key,
            "append_to_response": "credits,videos",
            "language": "en-US"
        }

        detail_response = requests.get(detail_url, params=detail_params, timeout=10)
        if detail_response.status_code != 200:
            print(f"⚠️ TMDB: Detail API failed with status {detail_response.status_code}")
            return fallback_data

        detail_data = detail_response.json()

        # Parse fields
        title = detail_data.get("name" if is_series else "title")
        description = detail_data.get("overview", "No description available.")
        
        # Image Paths
        poster_path = detail_data.get("poster_path")
        backdrop_path = detail_data.get("backdrop_path")
        poster = f"https://image.tmdb.org/t/p/w500{poster_path}" if poster_path else "https://picsum.photos/seed/default/400/600"
        backdrop = f"https://image.tmdb.org/t/p/original{backdrop_path}" if backdrop_path else "https://picsum.photos/seed/default/1920/1080"
        
        # Genres
        genres = [g.get("name") for g in detail_data.get("genres", [])]
        if not genres:
            genres = ["Action"]
            
        # Year
        date_str = detail_data.get("first_air_date" if is_series else "release_date", "")
        year = int(date_str.split("-")[0]) if date_str else (int(target_year) if target_year else 2026)

        # Runtime
        if is_series:
            episode_run_times = detail_data.get("episode_run_time", [])
            runtime = f"{episode_run_times[0]}m" if episode_run_times else "45m"
        else:
            rt_minutes = detail_data.get("runtime")
            if rt_minutes:
                hours = rt_minutes // 60
                mins = rt_minutes % 60
                runtime = f"{hours}h {mins}m" if hours > 0 else f"{mins}m"
            else:
                runtime = "1h 45m"

        # Rating / IMDb Rating
        rating = round(detail_data.get("vote_average", 7.0), 1)
        
        # Language & Country
        lang_code = detail_data.get("original_language", "en")
        language = lang_code.upper()
        
        countries = detail_data.get("origin_country" if is_series else "production_countries", [])
        if countries:
            if is_series:
                country = countries[0]
            else:
                country = countries[0].get("name", "Unknown")
        else:
            country = "United States"

        # Cast & Director
        credits = detail_data.get("credits", {})
        cast = credits.get("cast", [])
        actors = [member.get("name") for member in cast[:5]]
        if not actors:
            actors = ["Unknown"]

        director = "Unknown"
        crew = credits.get("crew", [])
        if is_series:
            created_by = detail_data.get("created_by", [])
            if created_by:
                director = created_by[0].get("name")
        else:
            for member in crew:
                if member.get("job") == "Director":
                    director = member.get("name")
                    break

        # Trailer Link
        trailer_link = "#"
        videos = detail_data.get("videos", {}).get("results", [])
        for v in videos:
            if v.get("site") == "YouTube" and v.get("type") in ["Trailer", "Teaser"]:
                trailer_link = f"https://www.youtube.com/watch?v={v.get('key')}"
                break

        print(f"✅ TMDB: Metadata successfully extracted! ({title})")
        return {
            "title": title,
            "description": description,
            "genres": genres,
            "actors": actors,
            "director": director,
            "year": year,
            "runtime": runtime,
            "rating": rating,
            "language": language,
            "country": country,
            "trailerLink": trailer_link,
            "imdbRating": rating,
            "quality": "1080p",
            "category": "Series" if is_series else "Movie",
            "poster": poster,
            "backdrop": backdrop
        }

    except Exception as e:
        print(f"⚠️ TMDB metadata extraction failed: {e}")
        return fallback_data

def post_to_website(metadata):
    """Sends the metadata JSON to the Next.js API endpoint to save in the database."""
    print("🌐 Website: Sending movie details to Next.js API...")
    url = os.getenv("WEBSITE_API_URL")
    api_key = os.getenv("ADMIN_API_KEY")
    
    if not url or not api_key:
        print("⚠️ Website: WEBSITE_API_URL or ADMIN_API_KEY not configured. Skipping post.")
        return False
        
    try:
        headers = {
            "Content-Type": "application/json",
            "x-api-key": api_key
        }
        response = requests.post(url, json=metadata, headers=headers)
        if response.status_code in [200, 201]:
            print("✅ Website: Auto-post successful!")
            return True
        print(f"❌ Website: Auto-post failed with status {response.status_code}: {response.text}")
    except Exception as e:
        print(f"❌ Website: Error posting to API: {e}")
    return False

# ─── Main Orchestrator ─────────────────────────────────────────────────────────

async def main():
    required_vars = {
        "BOT_TOKEN": BOT_TOKEN,
        "API_ID": API_ID,
        "API_HASH": API_HASH,
        "CHAT_ID": CHAT_ID,
        "MESSAGE_ID": MESSAGE_ID
    }
    missing = [k for k, v in required_vars.items() if not v]
    
    if missing:
        print(f"❌ Error: Missing required environment variables: {', '.join(missing)}")
        print("Please check your GitHub Actions Secrets or the workflow payload.")
        sys.exit(1)

    print(f"🔖 GitHub Run ID: {GITHUB_RUN_ID}")

    client = TelegramClient('bot_session', int(API_ID), API_HASH)
    await client.start(bot_token=BOT_TOKEN)

    status_msg = None

    try:
        print(f"Fetching triggering message {MESSAGE_ID} from chat {CHAT_ID}...")
        trigger_message = await client.get_messages(int(CHAT_ID), ids=int(MESSAGE_ID))

        if not trigger_message:
            print("❌ Error: Triggering message not found.")
            sys.exit(1)

        # Detect direct Video or SRT Document reply
        is_direct_video = False
        is_srt_reply = False
        
        if trigger_message.media:
            if hasattr(trigger_message.media, 'document'):
                mime = trigger_message.media.document.mime_type or ""
                # check file name or mime
                if mime.startswith("video/"):
                    is_direct_video = True
                elif trigger_message.file and trigger_message.file.name and trigger_message.file.name.lower().endswith('.srt'):
                    is_srt_reply = True
            elif hasattr(trigger_message.media, 'video') or getattr(trigger_message, 'video', None):
                is_direct_video = True

        if not is_direct_video and not is_srt_reply:
            if trigger_message.file and trigger_message.file.name:
                if trigger_message.file.name.lower().endswith('.srt'):
                    is_srt_reply = True
                else:
                    is_direct_video = True

        resolved_mode = "auto"
        video_message = None
        srt_message = None

        eng_srt = "english.srt"
        sin_srt = "sinhala.srt"

        env_mode = os.getenv("MODE")
        env_srt_b64 = os.getenv("SRT_B64")

        if env_mode and env_srt_b64:
            print(f"📦 Found workflow input Mode: {env_mode}")
            resolved_mode = env_mode
            video_message = trigger_message
            
            # Decode SRT
            try:
                decoded_srt = base64.b64decode(env_srt_b64).decode("utf-8", errors="ignore")
                target_srt_path = sin_srt if resolved_mode == "sinhala_srt" else eng_srt
                # Sanitize if it's Sinhala SRT
                if resolved_mode == "sinhala_srt":
                    decoded_srt = sanitize_sinhala_srt(decoded_srt)
                with open(target_srt_path, "w", encoding="utf-8") as f:
                    f.write(decoded_srt)
                print(f"✅ Wrote decoded SRT to: {target_srt_path}")
            except Exception as e:
                print(f"❌ Failed to decode and write SRT_B64: {e}")
                sys.exit(1)
        elif is_srt_reply:
            if not trigger_message.reply_to:
                print("❌ Error: SRT document received but it is not replying to any video message.")
                sys.exit(1)
            
            reply_to_msg_id = trigger_message.reply_to.reply_to_msg_id
            print(f"Fetching parent video message {reply_to_msg_id}...")
            video_message = await client.get_messages(int(CHAT_ID), ids=reply_to_msg_id)
            srt_message = trigger_message
            
            # Check caption for /translate
            caption_text = (srt_message.message or "").lower()
            if "/translate" in caption_text:
                resolved_mode = "any_srt"
            else:
                resolved_mode = "sinhala_srt"
        else:
            video_message = trigger_message
            resolved_mode = "auto"

        print(f"🎯 Resolved Mode: {resolved_mode}")

        # Send progress message
        status_msg = await client.send_message(
            int(CHAT_ID),
            make_status_message("download", 5, "Starting download..."),
            reply_to=int(MESSAGE_ID),
            parse_mode="markdown"
        )

        # Download Video
        print("📥 Telegram: Downloading video file...")
        async def download_progress(received_bytes, total_bytes):
            if total_bytes:
                pct = int((received_bytes / total_bytes) * 100)
                overall_pct = int(pct / 100 * 10)
                bucket = (overall_pct // 5) * 5
                detail = f"{received_bytes // (1024*1024)} MB / {total_bytes // (1024*1024)} MB"
                await safe_edit(
                    client, int(CHAT_ID), status_msg.id,
                    make_status_message("download", max(5, bucket), detail)
                )

        input_video = await client.download_media(video_message, progress_callback=download_progress)
        print(f"✅ Video downloaded to: {input_video}")

        if check_if_cancelled():
            raise asyncio.CancelledError("Job was cancelled by user after download.")

        # Always output as .mp4 — Telegram needs MP4 with H.264 to show inline video player + seekable timeline
        base_name = os.path.splitext(os.path.basename(input_video))[0]
        output_video = f"flicknest_{base_name}.mp4"

        # Execute Mode
        if resolved_mode == "auto":
            if not GEMINI_API_KEY:
                print("❌ GEMINI_API_KEY is required for auto mode.")
                sys.exit(1)

            await safe_edit(client, int(CHAT_ID), status_msg.id,
                make_status_message("transcribe", 10, "Loading Whisper AI model..."))
            await transcribe_video(input_video, eng_srt, client, int(CHAT_ID), status_msg)

            if check_if_cancelled():
                raise asyncio.CancelledError("Job was cancelled by user after transcription.")

            await safe_edit(client, int(CHAT_ID), status_msg.id,
                make_status_message("translate", 45, "Sending to Gemini AI..."))
            await translate_srt_to_sinhala(eng_srt, sin_srt, GEMINI_API_KEY, client, int(CHAT_ID), status_msg)

            if check_if_cancelled():
                raise CancelledError("Job was cancelled by user after translation.")

        elif resolved_mode == "sinhala_srt":
            if not os.path.exists(sin_srt):
                await safe_edit(client, int(CHAT_ID), status_msg.id,
                    make_status_message("download", 15, "Downloading Sinhala SRT file..."))
                srt_path = await client.download_media(srt_message, file=sin_srt)
                print(f"✅ Sinhala SRT downloaded to: {srt_path}")
            else:
                print("✅ Using pre-written Sinhala SRT from environment.")
            
            # Run sanitize_sinhala_srt on the file to ensure correct characters
            try:
                with open(sin_srt, "r", encoding="utf-8") as f:
                    content = f.read()
                sanitized_content = sanitize_sinhala_srt(content)
                with open(sin_srt, "w", encoding="utf-8") as f:
                    f.write(sanitized_content)
                print("✅ Sanitized Sinhala SRT characters.")
            except Exception as e:
                print(f"⚠️ Failed to sanitize downloaded SRT: {e}")
            
            await safe_edit(client, int(CHAT_ID), status_msg.id,
                make_status_message("hardcode", 60, "Preparing to hardcode subtitles..."))

        elif resolved_mode == "any_srt":
            if not os.path.exists(eng_srt):
                await safe_edit(client, int(CHAT_ID), status_msg.id,
                    make_status_message("download", 15, "Downloading input SRT file..."))
                srt_path = await client.download_media(srt_message, file=eng_srt)
                print(f"✅ Input SRT downloaded to: {srt_path}")
            else:
                print("✅ Using pre-written input SRT from environment.")

            if not GEMINI_API_KEY:
                print("❌ GEMINI_API_KEY is required for translation.")
                sys.exit(1)

            await safe_edit(client, int(CHAT_ID), status_msg.id,
                make_status_message("translate", 45, "Translating SRT to Sinhala via Gemini AI..."))
            await translate_srt_to_sinhala(eng_srt, sin_srt, GEMINI_API_KEY, client, int(CHAT_ID), status_msg)

            if check_if_cancelled():
                raise CancelledError("Job was cancelled by user after translation.")

        # Hardcode
        await safe_edit(client, int(CHAT_ID), status_msg.id,
            make_status_message("hardcode", 75, "FFmpeg burning subtitles..."))
        hardcode_subtitles(input_video, sin_srt, output_video)

        # Upload
        await safe_edit(client, int(CHAT_ID), status_msg.id,
            make_status_message("upload", 90, "Uploading processed video..."))
        print("📤 Telegram: Uploading processed video...")

        async def upload_progress(sent_bytes, total_bytes):
            if total_bytes:
                pct = int((sent_bytes / total_bytes) * 100)
                overall_pct = int(90 + (pct / 100) * 9)
                bucket = (overall_pct // 5) * 5
                detail = f"{sent_bytes // (1024*1024)} MB / {total_bytes // (1024*1024)} MB uploaded"
                await safe_edit(
                    client, int(CHAT_ID), status_msg.id,
                    make_status_message("upload", min(99, bucket), detail)
                )

        # --- File size check before upload ---
        # Telegram bots max upload size is 2GB. SaveBigFilePartRequest error = file too large.
        MAX_BYTES = 1.9 * 1024 * 1024 * 1024  # 1.9 GB safety limit
        file_size = os.path.getsize(output_video)
        print(f"📦 Output video size: {file_size / (1024*1024*1024):.2f} GB")

        if file_size > MAX_BYTES:
            print(f"⚠️ File too large ({file_size / (1024*1024*1024):.2f} GB > 1.9 GB). Re-encoding with higher compression...")
            await safe_edit(client, int(CHAT_ID), status_msg.id,
                make_status_message("upload", 88, "File too large, re-compressing..."))
            
            compressed_video = "compressed_" + output_video
            compress_cmd = [
                "ffmpeg", "-loglevel", "warning",
                "-i", output_video,
                "-c:v", "libx264",
                "-preset", "fast",
                "-crf", "28",    # Higher CRF = smaller file (max ~30 before noticeable quality loss)
                "-c:a", "copy",
                compressed_video, "-y"
            ]
            compress_result = subprocess.run(compress_cmd, capture_output=True, text=True)
            if compress_result.returncode == 0 and os.path.exists(compressed_video):
                print(f"✅ Compressed to: {os.path.getsize(compressed_video) / (1024*1024*1024):.2f} GB")
                os.replace(compressed_video, output_video)
            else:
                print(f"⚠️ Compression failed: {compress_result.stderr[:300]}. Attempting upload of original anyway...")

        uploaded_msg = await client.send_file(
            int(CHAT_ID),
            output_video,
            caption="🎬 **Flicknest Exclusive Release**\n\n📢 **Channel:** @Flicknestsub\n📝 **Subtitles:** Sinhala (AI Hardcoded)\n\n⭐️ *Powered by Flicknest Automation Engine* ⭐️",
            reply_to=int(MESSAGE_ID),
            supports_streaming=True,
            progress_callback=upload_progress
        )

        # Upload to Pixeldrain and Auto-post to Next.js Website
        await safe_edit(client, int(CHAT_ID), status_msg.id,
            make_status_message("upload", 95, "Uploading to Pixeldrain & auto-posting..."))
            
        stream_link, download_link = upload_to_pixeldrain(output_video)
        
        if stream_link:
            metadata = await extract_movie_metadata(base_name, GEMINI_API_KEY)
            metadata["watchLink"] = stream_link
            metadata["downloadLink"] = download_link
            
            # Construct direct Telegram message link
            clean_chat_id = str(CHAT_ID).replace("-100", "")
            telegram_link = f"https://t.me/c/{clean_chat_id}/{uploaded_msg.id}"
            metadata["telegramLink"] = telegram_link
            
            # Send to Next.js API
            post_to_website(metadata)

        # Done
        await safe_edit(client, int(CHAT_ID), status_msg.id,
            make_status_message("done", 100, "All done! Enjoy your video 🎉")
        )
        print("🎉 Processing completed successfully!")

    except CancelledError as ce:
        print(f"🛑 Job cancelled: {str(ce)}")
        cancel_text = (
            "🛑 *Job Cancelled!*\n\n"
            "The subtitle processing was stopped as requested.\n"
            "Send a video again whenever you're ready! 🎬"
        )
        if status_msg:
            try:
                await client.edit_message(int(CHAT_ID), status_msg.id, cancel_text, parse_mode="markdown")
            except Exception:
                await client.send_message(int(CHAT_ID), cancel_text, reply_to=int(MESSAGE_ID), parse_mode="markdown")
        else:
            await client.send_message(int(CHAT_ID), cancel_text, reply_to=int(MESSAGE_ID), parse_mode="markdown")
        sys.exit(0)
    except Exception as e:
        print(f"❌ Error during processing: {str(e)}")
        err_text = f"❌ *Subtitle hardcoding failed!*\n\n`{str(e)}`"
        if status_msg:
            try:
                await client.edit_message(int(CHAT_ID), status_msg.id, err_text, parse_mode="markdown")
            except Exception:
                await client.send_message(int(CHAT_ID), err_text, reply_to=int(MESSAGE_ID), parse_mode="markdown")
        else:
            await client.send_message(int(CHAT_ID), err_text, reply_to=int(MESSAGE_ID), parse_mode="markdown")
        sys.exit(1)
    finally:
        await client.disconnect()

if __name__ == "__main__":
    asyncio.run(main())
