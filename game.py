"""
Game logic for the Number Guessing Game.
This module uses Python's random module to generate secret numbers
and contains functions for game setup, guess validation, and scoring.
"""

import random

# Difficulty settings for the game.
# Each difficulty defines the number range and allowed attempts.
DIFFICULTY_SETTINGS = {
    "easy": {"min": 1, "max": 50, "attempts": 10},
    "medium": {"min": 1, "max": 100, "attempts": 7},
    "hard": {"min": 1, "max": 200, "attempts": 5},
}


def get_difficulty_settings(difficulty):
    """Return settings for the selected difficulty.
    Defaults to medium if an invalid difficulty is provided."""
    difficulty = (difficulty or "medium").lower()
    return DIFFICULTY_SETTINGS.get(difficulty, DIFFICULTY_SETTINGS["medium"])


def create_new_game(difficulty="medium"):
    """Create a new game state with a random secret number.

    Uses random.randint() to generate the secret number on the server side.
    Returns a dictionary representing the game state.
    """
    settings = get_difficulty_settings(difficulty)
    secret_number = random.randint(settings["min"], settings["max"])

    game_state = {
        "difficulty": difficulty.lower(),
        "min_number": settings["min"],
        "max_number": settings["max"],
        "max_attempts": settings["attempts"],
        "attempts_used": 0,
        "attempts_left": settings["attempts"],
        "secret_number": secret_number,
        "status": "playing",  # playing, won, lost
        "score": 0,
        "guesses": [],
    }
    return game_state


def calculate_score(difficulty, attempts_used, max_attempts):
    """Calculate the score based on difficulty and remaining attempts.

    Fewer attempts = higher score. Difficulty gives a multiplier.
    """
    difficulty = (difficulty or "medium").lower()
    multipliers = {"easy": 10, "medium": 20, "hard": 30}
    multiplier = multipliers.get(difficulty, 20)

    # Remaining attempts bonus (including the winning attempt)
    remaining = max_attempts - attempts_used + 1
    if remaining < 1:
        remaining = 1

    # Base score plus bonus for efficiency
    base_score = 50 * multiplier
    bonus = remaining * 10 * multiplier
    return base_score + bonus


def process_guess(game_state, guess_value):
    """Process a player's guess and update the game state.

    Returns a result dictionary with feedback for the UI.
    """
    # If the game is already over, do not process further guesses.
    if game_state.get("status") != "playing":
        return {
            "ok": False,
            "message": "This game is already finished. Start a new game to play again.",
            "game_state": sanitize_game_state(game_state),
        }

    # Validate that the guess is an integer.
    try:
        guess = int(guess_value)
    except (TypeError, ValueError):
        return {
            "ok": False,
            "message": "Please enter a valid whole number.",
            "game_state": sanitize_game_state(game_state),
        }

    min_number = game_state["min_number"]
    max_number = game_state["max_number"]

    # Validate the guess range.
    if guess < min_number or guess > max_number:
        return {
            "ok": False,
            "message": f"Please enter a number between {min_number} and {max_number}.",
            "game_state": sanitize_game_state(game_state),
        }

    # Update attempts.
    game_state["attempts_used"] += 1
    game_state["attempts_left"] = game_state["max_attempts"] - game_state["attempts_used"]
    game_state["guesses"].append(guess)

    secret = game_state["secret_number"]

    # Compare the guess with the secret number using if/elif/else.
    if guess == secret:
        game_state["status"] = "won"
        game_state["score"] = calculate_score(
            game_state["difficulty"],
            game_state["attempts_used"],
            game_state["max_attempts"],
        )
        return {
            "ok": True,
            "result": "correct",
            "message": f"Congratulations! {guess} is the correct number!",
            "game_state": sanitize_game_state(game_state, reveal_secret=True),
        }
    elif guess > secret:
        hint = "Too high! Try a smaller number."
        result = "too_high"
    else:
        hint = "Too low! Try a bigger number."
        result = "too_low"

    # Check if the player has run out of attempts.
    if game_state["attempts_left"] <= 0:
        game_state["status"] = "lost"
        game_state["score"] = 0
        return {
            "ok": True,
            "result": "lost",
            "message": f"Game over! The secret number was {secret}.",
            "game_state": sanitize_game_state(game_state, reveal_secret=True),
        }

    return {
        "ok": True,
        "result": result,
        "message": hint,
        "game_state": sanitize_game_state(game_state),
    }


def sanitize_game_state(game_state, reveal_secret=False):
    """Return a safe copy of the game state for the frontend.

    The secret number is hidden while the game is in progress.
    """
    safe_state = {
        "difficulty": game_state["difficulty"],
        "min_number": game_state["min_number"],
        "max_number": game_state["max_number"],
        "max_attempts": game_state["max_attempts"],
        "attempts_used": game_state["attempts_used"],
        "attempts_left": game_state["attempts_left"],
        "status": game_state["status"],
        "score": game_state["score"],
        "guesses": list(game_state.get("guesses", [])),
    }

    # Only reveal the secret number when the game is finished or explicitly requested.
    if reveal_secret or game_state.get("status") != "playing":
        safe_state["secret_number"] = game_state.get("secret_number")
    else:
        safe_state["secret_number"] = None

    return safe_state
