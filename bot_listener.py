import os
import time
import base64
import requests
import telebot
from telebot import types
from dotenv import load_dotenv

# Load environment variables if a .env file exists
load_dotenv()

BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN", "8949213295:AAHF1o_Wjfnq4ea73fAFsxF6-TLcJ8exdoU")
GH_OWNER = os.getenv("GH_OWNER")
GH_REPO = os.getenv("GH_REPO")
GH_PAT = os.getenv("GH_PAT")
ALLOWED_USERS = os.getenv("ALLOWED_USERS", "")

bot = telebot.TeleBot(BOT_TOKEN)

# --- Conversation State ---
# { chat_id: { "video_message_id": int, "step": str, "mode": str } }
pending_sessions = {}

# --- Helpers ---

def gh_headers():
    return {
        "Accept": "application/vnd.github+json",
        "Authorization": f"Bearer {GH_PAT}",
        "X-GitHub-Api-Version": "2022-11-28"
    }

def is_user_allowed(user_id):
    if not ALLOWED_USERS:
        return True
    allowed_list = [uid.strip() for uid in ALLOWED_USERS.split(",") if uid.strip()]
    return str(user_id) in allowed_list

# --- GitHub Actions ---

def trigger_github_workflow(chat_id, message_id, mode="auto", srt_b64=None):
    if not GH_OWNER or not GH_REPO or not GH_PAT:
        return False, None, "GitHub integration environment variables are missing."

    url = f"https://api.github.com/repos/{GH_OWNER}/{GH_REPO}/dispatches"
    payload = {
        "chat_id": str(chat_id),
        "message_id": int(message_id),
        "mode": mode,
    }
    if srt_b64:
        payload["srt_b64"] = srt_b64

    data = {"event_type": "process-video", "client_payload": payload}
    try:
        response = requests.post(url, headers=gh_headers(), json=data)
        if response.status_code == 204:
            time.sleep(3)
            run_id = get_latest_run_id()
            return True, run_id, "Workflow triggered successfully!"
        else:
            return False, None, f"GitHub API returned status {response.status_code}: {response.text}"
    except Exception as e:
        return False, None, f"Failed to connect to GitHub: {str(e)}"

def get_latest_run_id():
    url = f"https://api.github.com/repos/{GH_OWNER}/{GH_REPO}/actions/runs"
    try:
        resp = requests.get(url, headers=gh_headers(), params={"per_page": 1, "event": "repository_dispatch"})
        if resp.status_code == 200:
            runs = resp.json().get("workflow_runs", [])
            if runs:
                return runs[0]["id"]
    except Exception:
        pass
    return None

def cancel_latest_workflow():
    if not GH_OWNER or not GH_REPO or not GH_PAT:
        return False, "GitHub environment variables are missing."

    url = f"https://api.github.com/repos/{GH_OWNER}/{GH_REPO}/actions/runs"
    try:
        resp = requests.get(url, headers=gh_headers(), params={"per_page": 5, "event": "repository_dispatch", "status": "in_progress"})
        if resp.status_code != 200:
            return False, f"Could not fetch workflow runs: {resp.status_code}"

        runs = resp.json().get("workflow_runs", [])

        resp2 = requests.get(url, headers=gh_headers(), params={"per_page": 5, "event": "repository_dispatch", "status": "queued"})
        if resp2.status_code == 200:
            runs += resp2.json().get("workflow_runs", [])

        if not runs:
            return False, "No active workflow runs found to cancel."

        latest_run = sorted(runs, key=lambda r: r["created_at"], reverse=True)[0]
        run_id = latest_run["id"]
        created_at = latest_run.get("created_at", "")

        cancel_resp = requests.post(
            f"https://api.github.com/repos/{GH_OWNER}/{GH_REPO}/actions/runs/{run_id}/cancel",
            headers=gh_headers()
        )
        if cancel_resp.status_code == 202:
            return True, f"Run `#{run_id}` cancelled successfully! ✅\n_(Started: {created_at})_"
        else:
            return False, f"Failed to cancel run #{run_id}: {cancel_resp.status_code}\n{cancel_resp.text}"

    except Exception as e:
        return False, f"Error during cancel: {str(e)}"

def send_mode_keyboard(chat_id, reply_to_msg_id):
    markup = types.InlineKeyboardMarkup(row_width=1)
    markup.add(
        types.InlineKeyboardButton("🤖 1 — Full Auto (Whisper AI + Gemini + Hardcode)", callback_data="mode_auto"),
        types.InlineKeyboardButton("📄 2 — Sinhala SRT → Hardcode directly", callback_data="mode_sinhala_srt"),
        types.InlineKeyboardButton("🌐 3 — Any language SRT → Gemini → Sinhala → Hardcode", callback_data="mode_any_srt"),
    )
    bot.send_message(
        chat_id,
        "🎬 *Video received! Choose processing mode:*\n\n"
        "1️⃣ *Full Auto* — AI transcribes + translates to Sinhala + hardcodes\n"
        "2️⃣ *Sinhala SRT* — Send your Sinhala subtitle file → I hardcode it directly\n"
        "3️⃣ *Any Language SRT* — Send any subtitle file → Gemini translates to Sinhala → hardcode",
        parse_mode="Markdown",
        reply_to_message_id=reply_to_msg_id,
        reply_markup=markup
    )

# --- Video & Document Handler ---

@bot.message_handler(content_types=["video", "document"])
def handle_video_or_doc(message):
    user_id = message.from_user.id
    if not is_user_allowed(user_id):
        bot.reply_to(message, "🚫 You are not authorized to use this bot.")
        return

    chat_id = message.chat.id
    session = pending_sessions.get(chat_id)

    # Check type
    is_video = False
    is_srt = False

    if message.content_type == "video":
        is_video = True
    elif message.content_type == "document" and message.document:
        mime = message.document.mime_type or ""
        fname = message.document.file_name or ""
        if mime.startswith("video/"):
            is_video = True
        elif fname.lower().endswith(".srt") or mime in ("text/plain", "application/octet-stream"):
            is_srt = True

    # If waiting for SRT
    if session and session.get("step") == "awaiting_srt" and is_srt:
        handle_srt_upload(message, session)
        return

    # It must be a video
    if not is_video:
        if session and session.get("step") == "awaiting_srt":
            bot.reply_to(message, "⚠️ Please send a `.srt` subtitle file, not a video or other file.")
        else:
            bot.reply_to(message, "⚠️ Please send or forward a valid video file.")
        return

    # New video — ask for mode
    pending_sessions[chat_id] = {
        "video_message_id": message.message_id,
        "step": "awaiting_mode"
    }
    send_mode_keyboard(chat_id, message.message_id)


def handle_srt_upload(message, session):
    chat_id = message.chat.id
    video_message_id = session["video_message_id"]
    mode = session.get("mode", "any_srt")

    bot.reply_to(message, "⏳ *SRT file received! Uploading and starting process...*", parse_mode="Markdown")

    try:
        file_info = bot.get_file(message.document.file_id)
        downloaded = bot.download_file(file_info.file_path)
        srt_b64 = base64.b64encode(downloaded).decode("utf-8")
    except Exception as e:
        bot.reply_to(message, f"❌ Failed to download SRT file: {e}")
        pending_sessions.pop(chat_id, None)
        return

    pending_sessions.pop(chat_id, None)

    success, run_id, msg = trigger_github_workflow(chat_id, video_message_id, mode=mode, srt_b64=srt_b64)
    if success:
        run_info = f"\n\n🔖 Run ID: `{run_id}`" if run_id else ""
        bot.send_message(
            chat_id,
            f"🚀 *Workflow triggered!*{run_info}\n\nMode: `{mode}` — Processing will begin shortly.\nSend /cancel to stop.",
            parse_mode="Markdown"
        )
    else:
        bot.send_message(chat_id, f"❌ Failed to trigger workflow: {msg}")


# --- Inline Button Handler ---

@bot.callback_query_handler(func=lambda call: call.data.startswith("mode_"))
def handle_mode_selection(call):
    user_id = call.from_user.id
    if not is_user_allowed(user_id):
        bot.answer_callback_query(call.id, "🚫 You are not authorized.", show_alert=True)
        return

    chat_id = call.message.chat.id
    session = pending_sessions.get(chat_id)

    if not session:
        bot.answer_callback_query(call.id, "⚠️ Session expired. Please send the video again.")
        return

    bot.answer_callback_query(call.id)

    # Remove keyboard
    try:
        bot.edit_message_reply_markup(chat_id, call.message.message_id, reply_markup=None)
    except Exception:
        pass

    mode = call.data  # "mode_auto", "mode_sinhala_srt", "mode_any_srt"

    if mode == "mode_auto":
        video_message_id = session["video_message_id"]
        pending_sessions.pop(chat_id, None)

        bot.send_message(
            chat_id,
            "🤖 *Full Auto mode selected!*\n\n⏳ Starting GitHub Actions...\n💡 Send /cancel to stop.",
            parse_mode="Markdown"
        )

        success, run_id, msg = trigger_github_workflow(chat_id, video_message_id, mode="auto")
        if success:
            run_info = f"\n\n🔖 Run ID: `{run_id}`" if run_id else ""
            bot.send_message(
                chat_id,
                f"🚀 *Workflow triggered!*{run_info}\n\nProcessing will begin shortly.",
                parse_mode="Markdown"
            )
        else:
            bot.send_message(chat_id, f"❌ Failed to trigger workflow: {msg}")

    elif mode == "mode_sinhala_srt":
        pending_sessions[chat_id]["step"] = "awaiting_srt"
        pending_sessions[chat_id]["mode"] = "sinhala_srt"
        bot.send_message(
            chat_id,
            "📄 *Sinhala SRT mode selected!*\n\n"
            "Please send your *Sinhala `.srt` file* now.\n"
            "I will hardcode it directly onto the video. ✅",
            parse_mode="Markdown"
        )

    elif mode == "mode_any_srt":
        pending_sessions[chat_id]["step"] = "awaiting_srt"
        pending_sessions[chat_id]["mode"] = "any_srt"
        bot.send_message(
            chat_id,
            "🌐 *Any Language SRT mode selected!*\n\n"
            "Please send your *`.srt` subtitle file* now (English, Tamil, Hindi, etc.).\n"
            "Gemini AI will translate it to natural Sinhala and hardcode it. ✅",
            parse_mode="Markdown"
        )


# --- Cancel Command ---

@bot.message_handler(commands=["cancel"])
def handle_cancel(message):
    user_id = message.from_user.id
    if not is_user_allowed(user_id):
        bot.reply_to(message, "🚫 You are not authorized to use this bot.")
        return

    pending_sessions.pop(message.chat.id, None)
    bot.reply_to(message, "⏳ *Looking for active workflow runs to cancel...*", parse_mode="Markdown")

    success, result_msg = cancel_latest_workflow()
    if success:
        bot.send_message(message.chat.id, f"🛑 *Workflow Cancelled!*\n\n{result_msg}\n\nSend a new video whenever you are ready.", parse_mode="Markdown")
    else:
        bot.send_message(message.chat.id, f"⚠️ *Could not cancel:* {result_msg}", parse_mode="Markdown")


# --- Start / Help ---

@bot.message_handler(commands=["start", "help"])
def send_welcome(message):
    user_id = message.from_user.id
    if not is_user_allowed(user_id):
        bot.reply_to(message, "🚫 You are not authorized to use this bot.")
        return

    bot.reply_to(
        message,
        "👋 *Welcome to the Flicknest Subtitle Bot!*\n\n"
        "📤 *Send or forward a video* and choose your mode:\n\n"
        "1️⃣ *Full Auto* — Whisper transcribes → Gemini translates → Hardcode\n"
        "2️⃣ *Sinhala SRT* — You send Sinhala SRT → Hardcode directly\n"
        "3️⃣ *Any Language SRT* — You send any SRT → Gemini → Sinhala → Hardcode\n\n"
        "📋 *Commands:*\n"
        "  /cancel — Cancel the currently running job\n"
        "  /help — Show this message\n\n"
        "⭐ *Powered by Flicknest Automation Engine*",
        parse_mode="Markdown"
    )


if __name__ == "__main__":
    print("Telegram Bot Listener is running...")
    try:
        bot.remove_webhook()
    except Exception as e:
        print(f"Failed to remove webhook: {e}")
    bot.infinity_polling()
