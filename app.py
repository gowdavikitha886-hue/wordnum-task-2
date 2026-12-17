"""
Flask application for the Number Guessing Game & Word Counter project.
This file connects the frontend pages with the Python backend logic.
"""

import os
from flask import (
    Flask,
    render_template,
    request,
    jsonify,
    session,
    redirect,
    url_for,
)
from werkzeug.utils import secure_filename

from game import create_new_game, process_guess, get_difficulty_settings, sanitize_game_state
from word_counter import analyze_text, read_text_file
from history import (
    ensure_data_files,
    save_game_result,
    load_game_history,
    clear_game_history,
    get_game_stats,
    save_word_analysis_result,
    load_word_history,
    clear_word_history,
    get_word_stats,
)


# Create the Flask app.
app = Flask(__name__)
app.secret_key = "number-guessing-word-counter-secret-key"  # For session-based game state.

# Configuration for uploads.
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
UPLOAD_FOLDER = os.path.join(BASE_DIR, "uploads")
ALLOWED_EXTENSIONS = {"txt"}
MAX_FILE_SIZE_BYTES = 1 * 1024 * 1024  # 1 MB limit

app.config["UPLOAD_FOLDER"] = UPLOAD_FOLDER
app.config["MAX_CONTENT_LENGTH"] = MAX_FILE_SIZE_BYTES

# Ensure required folders/files exist at startup.
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
ensure_data_files()


def allowed_file(filename):
    """Check if the uploaded file has an allowed extension (.txt)."""
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


def get_dashboard_data():
    """Gather data for the dashboard cards and recent activity."""
    game_stats = get_game_stats()
    word_stats = get_word_stats()
    recent_games = load_game_history()[:3]
    recent_words = load_word_history()[:3]

    # Build a simple combined recent activity list.
    recent_activity = []
    for entry in recent_games:
        recent_activity.append(
            {
                "type": "game",
                "title": f"Game {entry.get('result', '')}",
                "detail": f"{entry.get('difficulty', '')} • Score {entry.get('score', 0)}",
                "date_time": entry.get("date_time", ""),
            }
        )
    for entry in recent_words:
        recent_activity.append(
            {
                "type": "word",
                "title": "Text Analyzed",
                "detail": f"{entry.get('source_name', 'Text')} • {entry.get('total_words', 0)} words",
                "date_time": entry.get("date_time", ""),
            }
        )

    # Sort by date_time string (format is consistent) and keep latest 5.
    recent_activity.sort(key=lambda item: item.get("date_time", ""), reverse=True)
    recent_activity = recent_activity[:5]

    return {
        "game_stats": game_stats,
        "word_stats": word_stats,
        "recent_games": recent_games,
        "recent_words": recent_words,
        "recent_activity": recent_activity,
    }


# -----------------------------
# Page routes
# -----------------------------

@app.route("/")
def index():
    """Render the dashboard home page."""
    data = get_dashboard_data()
    return render_template("index.html", **data, active_page="home")


@app.route("/game")
def game_page():
    """Render the number guessing game page."""
    settings = {
        "easy": get_difficulty_settings("easy"),
        "medium": get_difficulty_settings("medium"),
        "hard": get_difficulty_settings("hard"),
    }
    return render_template("game.html", settings=settings, active_page="game")


@app.route("/word-counter")
def word_counter_page():
    """Render the word counter page."""
    return render_template("word_counter.html", active_page="word_counter")


@app.route("/game-history")
def game_history_page():
    """Render the game history page."""
    history = load_game_history()
    stats = get_game_stats()
    return render_template(
        "game_history.html",
        history=history,
        stats=stats,
        active_page="game_history",
    )


@app.route("/word-history")
def word_history_page():
    """Render the word analysis history page."""
    history = load_word_history()
    stats = get_word_stats()
    return render_template(
        "word_history.html",
        history=history,
        stats=stats,
        active_page="word_history",
    )


@app.route("/about")
def about_page():
    """Render an about/project details page."""
    return render_template("about.html", active_page="about")


# -----------------------------
# Game API routes
# -----------------------------

@app.route("/api/game/start", methods=["POST"])
def start_game():
    """Start a new game with the selected difficulty."""
    data = request.get_json(silent=True) or {}
    difficulty = (data.get("difficulty") or "medium").lower()

    # Create a new game state (secret number generated in Python).
    game_state = create_new_game(difficulty)

    # Store the full game state in the server-side session.
    session["game_state"] = game_state

    return jsonify(
        {
            "ok": True,
            "message": f"New {difficulty} game started! Guess the number.",
            "game_state": sanitize_game_state(game_state),
        }
    )


@app.route("/api/game/state", methods=["GET"])
def game_state():
    """Return the current game state (without revealing the secret)."""
    current = session.get("game_state")
    if not current:
        return jsonify({"ok": True, "game_state": None})
    return jsonify({"ok": True, "game_state": sanitize_game_state(current)})


@app.route("/api/game/guess", methods=["POST"])
def make_guess():
    """Process a guess for the current game."""
    current = session.get("game_state")
    if not current:
        return jsonify(
            {
                "ok": False,
                "message": "No active game found. Please start a new game first.",
            }
        ), 400

    data = request.get_json(silent=True) or {}
    guess_value = data.get("guess")

    # Use Python game logic to validate and process the guess.
    result = process_guess(current, guess_value)

    # Save updated state back to session.
    session["game_state"] = current

    # If the game ended, store it in history.
    if result.get("ok") and current.get("status") in ("won", "lost"):
        # Avoid duplicate saves by marking the session state.
        if not current.get("saved_to_history"):
            save_game_result(current)
            current["saved_to_history"] = True
            session["game_state"] = current

    return jsonify(result)


@app.route("/api/game/quit", methods=["POST"])
def quit_game():
    """Quit the current game and reveal the secret number."""
    current = session.get("game_state")
    if not current:
        return jsonify({"ok": True, "message": "No active game to quit."})

    # Mark as lost/quit and reveal the number without saving as a played win.
    current["status"] = "lost"
    current["score"] = 0
    current["saved_to_history"] = True  # Do not auto-save quits as losses.
    session["game_state"] = current

    return jsonify(
        {
            "ok": True,
            "message": f"Game ended. The secret number was {current.get('secret_number')}.",
            "game_state": sanitize_game_state(current, reveal_secret=True),
        }
    )


# -----------------------------
# Word counter API routes
# -----------------------------

@app.route("/api/word-counter/analyze", methods=["POST"])
def analyze_word_counter():
    """Analyze text from an uploaded .txt file or pasted text."""
    pasted_text = request.form.get("text", "")
    uploaded_file = request.files.get("file")
    source_name = "Pasted Text"
    text_to_analyze = pasted_text

    try:
        # If a file is provided, prefer the file content.
        if uploaded_file and uploaded_file.filename:
            filename = secure_filename(uploaded_file.filename)

            # Validate file extension.
            if not allowed_file(filename):
                return jsonify(
                    {
                        "ok": False,
                        "message": "Invalid file type. Please upload a .txt file only.",
                    }
                ), 400

            # Save the file temporarily, then read it using Python file handling.
            os.makedirs(app.config["UPLOAD_FOLDER"], exist_ok=True)
            temp_path = os.path.join(app.config["UPLOAD_FOLDER"], filename)
            uploaded_file.save(temp_path)

            try:
                # Check file size manually as an extra safeguard.
                file_size = os.path.getsize(temp_path)
                if file_size > MAX_FILE_SIZE_BYTES:
                    return jsonify(
                        {
                            "ok": False,
                            "message": "File is too large. Please upload a file up to 1 MB.",
                        }
                    ), 400

                text_to_analyze = read_text_file(temp_path)
                source_name = filename
            finally:
                # Clean up uploaded file after reading.
                try:
                    if os.path.exists(temp_path):
                        os.remove(temp_path)
                except OSError:
                    pass

        # If no file and no text, return an error.
        if not text_to_analyze or not text_to_analyze.strip():
            return jsonify(
                {
                    "ok": False,
                    "message": "Please upload a .txt file or paste some text to analyze.",
                }
            ), 400

        # Perform the analysis using Python logic.
        result = analyze_text(text_to_analyze, source_name=source_name)
        if not result.get("ok"):
            return jsonify(result), 400

        # Save summary to history.
        save_word_analysis_result(result)

        return jsonify(result)

    except ValueError as error:
        # Known validation/file errors.
        return jsonify({"ok": False, "message": str(error)}), 400
    except Exception:
        # Generic fallback for unexpected errors.
        return jsonify(
            {
                "ok": False,
                "message": "An unexpected error occurred while analyzing the text. Please try again.",
            }
        ), 500


# -----------------------------
# History management routes
# -----------------------------

@app.route("/api/game-history/clear", methods=["POST"])
def clear_game_history_route():
    """Clear game history."""
    clear_game_history()
    return jsonify({"ok": True, "message": "Game history cleared successfully."})


@app.route("/api/word-history/clear", methods=["POST"])
def clear_word_history_route():
    """Clear word analysis history."""
    clear_word_history()
    return jsonify({"ok": True, "message": "Word analysis history cleared successfully."})


# -----------------------------
# Error handlers
# -----------------------------

@app.errorhandler(413)
def file_too_large(_error):
    """Handle files that exceed the configured size limit."""
    return jsonify(
        {"ok": False, "message": "File is too large. Maximum allowed size is 1 MB."}
    ), 413


@app.errorhandler(404)
def page_not_found(_error):
    """Redirect unknown pages to the dashboard."""
    return redirect(url_for("index"))


if __name__ == "__main__":
    # Run the Flask development server.
    # Debug mode helps during development; it can be turned off for production.
    app.run(host="127.0.0.1", port=5000, debug=True)
