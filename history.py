"""
History management for game results and word analysis results.
Uses JSON files for simple persistent storage.
"""

import json
import os
from datetime import datetime

# Base directory for data files (relative to this file).
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, "data")
GAME_HISTORY_FILE = os.path.join(DATA_DIR, "game_history.json")
WORD_HISTORY_FILE = os.path.join(DATA_DIR, "word_history.json")


def ensure_data_files():
    """Make sure the data directory and JSON files exist."""
    os.makedirs(DATA_DIR, exist_ok=True)

    # Create empty JSON arrays if files do not exist.
    for file_path in (GAME_HISTORY_FILE, WORD_HISTORY_FILE):
        if not os.path.exists(file_path):
            with open(file_path, "w", encoding="utf-8") as file:
                json.dump([], file)


def _read_json_list(file_path):
    """Read a JSON list from a file. Returns an empty list on error."""
    ensure_data_files()
    try:
        with open(file_path, "r", encoding="utf-8") as file:
            data = json.load(file)
            if isinstance(data, list):
                return data
            return []
    except (json.JSONDecodeError, OSError):
        # If the file is corrupted or unreadable, reset it to an empty list.
        try:
            with open(file_path, "w", encoding="utf-8") as file:
                json.dump([], file)
        except OSError:
            pass
        return []


def _write_json_list(file_path, data):
    """Write a list to a JSON file."""
    ensure_data_files()
    with open(file_path, "w", encoding="utf-8") as file:
        json.dump(data, file, indent=2)


def get_current_timestamp():
    """Return a formatted timestamp string for display."""
    return datetime.now().strftime("%Y-%m-%d %H:%M:%S")


# -----------------------------
# Game history functions
# -----------------------------

def load_game_history():
    """Load all game history entries."""
    return _read_json_list(GAME_HISTORY_FILE)


def save_game_result(game_state):
    """Save a completed game result to the history file."""
    history = load_game_history()

    entry = {
        "id": len(history) + 1,
        "date_time": get_current_timestamp(),
        "difficulty": game_state.get("difficulty", "medium").capitalize(),
        "attempts_used": game_state.get("attempts_used", 0),
        "max_attempts": game_state.get("max_attempts", 0),
        "score": game_state.get("score", 0),
        "result": "Won" if game_state.get("status") == "won" else "Lost",
        "secret_number": game_state.get("secret_number"),
        "range": f"{game_state.get('min_number')} - {game_state.get('max_number')}",
    }

    # Add newest entry at the beginning.
    history.insert(0, entry)
    _write_json_list(GAME_HISTORY_FILE, history)
    return entry


def clear_game_history():
    """Clear all saved game history."""
    _write_json_list(GAME_HISTORY_FILE, [])


def get_game_stats():
    """Compute summary statistics from game history."""
    history = load_game_history()
    total_games = len(history)
    wins = 0
    total_score = 0
    best_score = 0

    # Loop through history to calculate stats.
    for entry in history:
        score = int(entry.get("score", 0) or 0)
        total_score += score
        if score > best_score:
            best_score = score
        if entry.get("result") == "Won":
            wins += 1

    losses = total_games - wins
    win_rate = round((wins / total_games) * 100, 1) if total_games > 0 else 0
    average_score = round(total_score / total_games, 1) if total_games > 0 else 0

    return {
        "total_games": total_games,
        "wins": wins,
        "losses": losses,
        "win_rate": win_rate,
        "best_score": best_score,
        "average_score": average_score,
    }


# -----------------------------
# Word analysis history functions
# -----------------------------

def load_word_history():
    """Load all word analysis history entries."""
    return _read_json_list(WORD_HISTORY_FILE)


def save_word_analysis_result(analysis_result):
    """Save a word analysis summary to history."""
    history = load_word_history()
    stats = analysis_result.get("stats", {})

    entry = {
        "id": len(history) + 1,
        "date_time": get_current_timestamp(),
        "source_name": analysis_result.get("source_name", "Pasted Text"),
        "total_words": stats.get("total_words", 0),
        "total_characters": stats.get("total_characters", 0),
        "most_frequent_word": stats.get("most_frequent_word", "-"),
        "unique_word_count": stats.get("unique_word_count", 0),
    }

    history.insert(0, entry)
    # Keep history to a reasonable size (latest 100 entries).
    history = history[:100]
    _write_json_list(WORD_HISTORY_FILE, history)
    return entry


def clear_word_history():
    """Clear all saved word analysis history."""
    _write_json_list(WORD_HISTORY_FILE, [])


def get_word_stats():
    """Compute summary statistics from word analysis history."""
    history = load_word_history()
    total_analyses = len(history)
    total_words_analyzed = 0

    for entry in history:
        total_words_analyzed += int(entry.get("total_words", 0) or 0)

    return {
        "total_analyses": total_analyses,
        "total_words_analyzed": total_words_analyzed,
    }
