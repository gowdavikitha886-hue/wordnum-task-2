"""
Word counter and word frequency analysis logic.
This module demonstrates Python file handling, string manipulation,
loops, dictionaries, and the collections.Counter class.
"""

import os
import re
from collections import Counter

# A small set of common English stop words to ignore in frequency analysis.
STOP_WORDS = {
    "the", "is", "and", "a", "an", "of", "to", "in", "it", "that", "for",
    "on", "with", "as", "was", "were", "be", "by", "this", "are", "or",
    "from", "at", "but", "not", "have", "has", "had", "you", "we", "they",
    "he", "she", "i", "my", "your", "our", "their", "his", "her", "its",
    "them", "me", "us", "so", "if", "than", "too", "very", "can", "will",
    "just", "do", "does", "did", "into", "about", "up", "out", "no", "yes"
}


def read_text_file(file_path):
    """Read text from a .txt file safely.

    Raises ValueError for invalid files.
    """
    if not os.path.exists(file_path):
        raise ValueError("The selected file was not found.")

    try:
        with open(file_path, "r", encoding="utf-8") as file:
            content = file.read()
    except UnicodeDecodeError:
        # Try a fallback encoding if UTF-8 fails.
        with open(file_path, "r", encoding="latin-1") as file:
            content = file.read()
    except OSError as error:
        raise ValueError(f"Could not read the file: {error}") from error

    return content


def clean_and_split_words(text):
    """Convert text to lowercase, remove punctuation, and split into words.

    Uses regular expressions for simple punctuation removal.
    """
    text = text.lower()
    # Replace non-alphanumeric characters (except spaces and apostrophes) with spaces.
    text = re.sub(r"[^a-z0-9\s']", " ", text)
    # Split by whitespace to get words.
    raw_words = text.split()

    # Clean up stray apostrophes and empty tokens.
    words = []
    for word in raw_words:
        cleaned = word.strip("'")
        if cleaned:
            words.append(cleaned)
    return words


def count_sentences(text):
    """Count sentences using basic punctuation markers."""
    stripped = text.strip()
    if not stripped:
        return 0
    # Split on sentence-ending punctuation.
    parts = re.split(r"[.!?]+", stripped)
    # Count non-empty segments.
    count = 0
    for part in parts:
        if part.strip():
            count += 1
    return count


def count_paragraphs(text):
    """Count paragraphs separated by one or more blank lines."""
    stripped = text.strip()
    if not stripped:
        return 0
    paragraphs = re.split(r"\n\s*\n", stripped)
    count = 0
    for paragraph in paragraphs:
        if paragraph.strip():
            count += 1
    return count


def calculate_word_frequencies(words, ignore_stop_words=True, top_n=10):
    """Calculate word frequencies using a dictionary/Counter.

    Returns the full frequency dictionary and the top N words.
    """
    filtered_words = []
    for word in words:
        if ignore_stop_words and word in STOP_WORDS:
            continue
        filtered_words.append(word)

    # collections.Counter counts word occurrences efficiently.
    counter = Counter(filtered_words)

    # Also build a plain dictionary (demonstrates dictionary usage).
    frequency_dict = {}
    for word, freq in counter.items():
        frequency_dict[word] = freq

    # Get the top N most common words.
    top_words = counter.most_common(top_n)
    top_words_list = [{"word": word, "count": count} for word, count in top_words]

    return frequency_dict, top_words_list, len(filtered_words)


def analyze_text(text, source_name="Pasted Text"):
    """Analyze text and return statistics and word frequency results."""
    if text is None:
        text = ""

    original_text = text
    stripped_text = text.strip()

    # Handle empty input gracefully.
    if not stripped_text:
        return {
            "ok": False,
            "message": "The text is empty. Please upload a .txt file or paste some text to analyze.",
        }

    words = clean_and_split_words(stripped_text)
    total_words = len(words)
    total_characters = len(original_text)
    characters_without_spaces = len(re.sub(r"\s", "", original_text))
    total_sentences = count_sentences(stripped_text)
    total_paragraphs = count_paragraphs(stripped_text)

    # Calculate average word length.
    total_word_length = 0
    for word in words:
        total_word_length += len(word)
    average_word_length = round(total_word_length / total_words, 2) if total_words > 0 else 0

    # Word frequency analysis (ignoring stop words for the main chart).
    frequency_dict, top_words, counted_words = calculate_word_frequencies(
        words, ignore_stop_words=True, top_n=10
    )

    # Determine most frequent word (from filtered list). If all were stop words, fall back.
    most_frequent_word = "-"
    most_frequent_count = 0
    if top_words:
        most_frequent_word = top_words[0]["word"]
        most_frequent_count = top_words[0]["count"]
    elif words:
        # Fallback: count all words including stop words.
        all_counter = Counter(words)
        most_common = all_counter.most_common(1)
        if most_common:
            most_frequent_word = most_common[0][0]
            most_frequent_count = most_common[0][1]

    unique_word_count = len(set(words))

    # Build a simple frequency table including all words (sorted by frequency).
    all_freq_counter = Counter(words)
    all_frequencies = [
        {"word": word, "count": count}
        for word, count in all_freq_counter.most_common()
    ]

    result = {
        "ok": True,
        "source_name": source_name,
        "stats": {
            "total_words": total_words,
            "total_characters": total_characters,
            "characters_without_spaces": characters_without_spaces,
            "total_sentences": total_sentences,
            "total_paragraphs": total_paragraphs,
            "average_word_length": average_word_length,
            "most_frequent_word": most_frequent_word,
            "most_frequent_count": most_frequent_count,
            "unique_word_count": unique_word_count,
        },
        "top_words": top_words,
        "all_frequencies": all_frequencies,
        "frequency_dict": frequency_dict,
        "analyzed_text_preview": stripped_text[:500],
    }
    return result
