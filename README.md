# Number Guessing Game & Word Counter (NumWord)

A premium, web-based Python mini-project that combines two classic programming exercises into one modern dashboard application:

1. **Number Guessing Game** – guess a secret number generated on the Python server.
2. **Word Counter & Frequency Analyzer** – upload or paste text to get detailed statistics and top-word insights.

The project keeps the **core logic in Python** (random number generation, loops, conditionals, file handling, dictionaries, and exception handling) while presenting it through a polished Flask + HTML/CSS/JS interface.

---

## Project Objectives

- Demonstrate Python fundamentals in a practical, interactive application.
- Use the `random` module to generate a secret number on the server.
- Apply conditional logic (`if/elif/else`) to provide guessing hints.
- Use loops and string manipulation to analyze text.
- Read `.txt` files safely using Python file handling.
- Count word frequencies using dictionaries and `collections.Counter`.
- Persist game and analysis history using JSON files.
- Build a clean, responsive, and user-friendly web UI.

---

## Features

### Dashboard
- Welcome hero section with quick actions
- Total games played, total words analyzed, best score, and win rate
- Recent activity feed
- Responsive sidebar navigation and dark/light mode

### Number Guessing Game
- Secret number generated with Python `random.randint()`
- Difficulty levels:
  - **Easy:** 1–50, 10 attempts
  - **Medium:** 1–100, 7 attempts
  - **Hard:** 1–200, 5 attempts
- Hints: *Too high / Too low / Correct*
- Attempts counter, progress bar, score calculation
- Guess history chips
- Win/lose animations and confetti
- Game history saved to `data/game_history.json`

### Word Counter & Analyzer
- Upload a `.txt` file or paste text
- Stats shown:
  - Total words
  - Total characters
  - Characters without spaces
  - Total sentences
  - Total paragraphs
  - Average word length
  - Most frequent word
  - Unique word count
- Word frequency analysis (stop words ignored for top-words view)
- Top 10 words bar chart
- Frequency table
- Copy results and download analysis report (.txt)
- Analysis history saved to `data/word_history.json`

### Safety & Validation
- Only `.txt` uploads accepted
- 1 MB file size limit
- Secure filename handling
- Empty input and invalid guess validation
- Graceful error handling with user-friendly messages

---

## Technologies Used

- **Backend:** Python, Flask
- **Frontend:** HTML5, CSS3, JavaScript
- **Python Libraries:** `random`, `collections`, `re`, `os`, `json`, `datetime`, `werkzeug`
- **UI:** Google Fonts (Inter, Poppins), Font Awesome icons, custom CSS (glassmorphism)

---

## Python Concepts Demonstrated

- `random.randint()` for secret number generation
- `if / elif / else` for guess comparison and game state
- `for` loops for word counting and stats aggregation
- Functions for modular logic (`game.py`, `word_counter.py`, `history.py`)
- File handling with `open()` for reading uploaded text files
- Dictionaries and `collections.Counter` for word frequency
- String manipulation and regex (`re`) for cleaning and splitting text
- `try / except` for error handling
- Input validation and safe data handling

---

## Project Structure

```text
number-guessing-word-counter/
│
├── app.py                  # Flask app, routes, API endpoints
├── game.py                 # Number guessing game logic (Python random)
├── word_counter.py         # Word counting & frequency analysis logic
├── history.py              # JSON-based history storage
├── requirements.txt        # Python dependencies
├── README.md               # Project documentation
│
├── data/
│   ├── game_history.json   # Saved game results
│   └── word_history.json   # Saved word analysis summaries
│
├── uploads/                # Temporary upload folder (cleaned after read)
│
├── templates/
│   ├── index.html          # Dashboard
│   ├── game.html           # Number guessing game page
│   ├── word_counter.html   # Word counter & analyzer page
│   ├── game_history.html   # Game history page
│   ├── word_history.html   # Word analysis history page
│   └── about.html          # About/project details page
│
└── static/
    ├── css/
    │   └── style.css       # Styles (responsive, dark/light mode)
    ├── js/
    │   └── script.js       # Frontend interactivity & API calls
    └── images/             # (optional assets)
```

---

## Installation & Setup

### Prerequisites
- Python 3.8+ installed
- `pip` available

### 1. Open a terminal in the project folder

```powershell
cd "C:\Users\gowda\OneDrive\Documents\interncircle task 2\number-guessing-word-counter"
```

### 2. (Optional but recommended) Create a virtual environment

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
```

### 3. Install dependencies

```powershell
pip install -r requirements.txt
```

---

## How to Run the Application

Start the Flask server:

```powershell
python app.py
```

Then open your browser and visit:

**http://127.0.0.1:5000**

---

## How to Use

### Play the Number Guessing Game
1. Go to **Number Guessing Game** from the sidebar.
2. Select a difficulty (Easy/Medium/Hard).
3. Click **Start New Game**.
4. Enter a number and click **Submit Guess** (or press Enter).
5. Follow the hints until you win or run out of attempts.
6. View past results in **Game History**.

### Analyze Text
1. Go to **Word Counter**.
2. Paste text or upload a `.txt` file.
3. Click **Analyze Text**.
4. Review stats, the top-words chart, and the frequency table.
5. Copy or download the report if needed.
6. View previous analyses in **Word Analysis History**.

---

## Screenshots (Add Yours)

You can add screenshots to the `static/images/` folder and reference them here:

- `static/images/dashboard.png` – Dashboard
- `static/images/game.png` – Number Guessing Game
- `static/images/word-counter.png` – Word Counter & Analyzer
- `static/images/history.png` – History pages

Example:

```markdown
![Dashboard](static/images/dashboard.png)
```

---

## Notes

- The secret number is generated **server-side in Python** using `random.randint()`.
- Word frequency calculations are performed **server-side in Python** using string manipulation and `collections.Counter`.
- Uploaded files are read and then removed from the `uploads/` folder to keep it clean.
- History is stored locally in JSON files inside the `data/` directory.

---

## License

This project is created for educational purposes (college mini-project). Feel free to use and modify it for learning.