/**
 * NumWord - Frontend JavaScript
 * Handles UI interactions, API calls, theme, animations, and charts.
 */

(() => {
  'use strict';

  // -----------------------------
  // Utilities
  // -----------------------------
  const $ = (id) => document.getElementById(id);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function showToast(message, type = 'info') {
    const container = $('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    const iconMap = {
      success: 'fa-circle-check',
      error: 'fa-circle-exclamation',
      warning: 'fa-triangle-exclamation',
      info: 'fa-circle-info'
    };

    toast.innerHTML = `
      <span class="toast-icon"><i class="fa-solid ${iconMap[type] || iconMap.info}"></i></span>
      <span class="toast-message">${escapeHtml(message)}</span>
    `;

    container.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 3500);
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function formatNumber(n) {
    const num = Number(n);
    if (Number.isNaN(num)) return n;
    return num.toLocaleString();
  }

  async function apiRequest(url, options = {}) {
    const response = await fetch(url, {
      headers: {
        'Accept': 'application/json',
        ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
        ...(options.headers || {})
      },
      ...options
    });

    let data = null;
    try {
      data = await response.json();
    } catch (e) {
      data = { ok: false, message: 'Unexpected server response.' };
    }

    if (!response.ok) {
      const error = new Error(data?.message || 'Request failed.');
      error.data = data;
      error.status = response.status;
      throw error;
    }
    return data;
  }

  // -----------------------------
  // Theme toggle
  // -----------------------------
  function initTheme() {
    const toggle = $('themeToggle');
    const icon = $('themeIcon');
    const saved = localStorage.getItem('numword-theme');
    if (saved === 'light') {
      document.body.classList.add('light-theme');
    }
    updateThemeIcon(icon);

    if (toggle) {
      toggle.addEventListener('click', () => {
        document.body.classList.toggle('light-theme');
        const isLight = document.body.classList.contains('light-theme');
        localStorage.setItem('numword-theme', isLight ? 'light' : 'dark');
        updateThemeIcon(icon);
        showToast(isLight ? 'Light mode enabled.' : 'Dark mode enabled.', 'info');
      });
    }
  }

  function updateThemeIcon(icon) {
    if (!icon) return;
    const isLight = document.body.classList.contains('light-theme');
    icon.className = isLight ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
  }

  // -----------------------------
  // Mobile sidebar
  // -----------------------------
  function initMobileSidebar() {
    const btn = $('mobileMenuBtn');
    const sidebar = $('sidebar');
    const overlay = $('mobileOverlay');
    if (!btn || !sidebar || !overlay) return;

    const open = () => {
      sidebar.classList.add('open');
      overlay.classList.add('show');
    };
    const close = () => {
      sidebar.classList.remove('open');
      overlay.classList.remove('show');
    };

    btn.addEventListener('click', open);
    overlay.addEventListener('click', close);

    // Close when a nav link is clicked (mobile).
    $$('.nav-link', sidebar).forEach(link => {
      link.addEventListener('click', () => {
        if (window.innerWidth <= 900) close();
      });
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 900) close();
    });
  }

  // -----------------------------
  // Reveal on scroll
  // -----------------------------
  function initReveal() {
    const elements = $$('.reveal');
    if (!elements.length) return;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });

    elements.forEach(el => observer.observe(el));
  }

  // -----------------------------
  // Animated counters (dashboard)
  // -----------------------------
  function initCounters() {
    const counters = $$('[data-count]');
    if (!counters.length) return;

    const animate = (el) => {
      const target = parseFloat(el.dataset.count || '0');
      const suffix = el.dataset.suffix || '';
      const isFloat = String(el.dataset.count).includes('.');
      const duration = 1200;
      const start = performance.now();

      const step = (now) => {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const value = target * eased;
        el.textContent = (isFloat ? value.toFixed(1) : Math.floor(value).toLocaleString()) + suffix;
        if (progress < 1) requestAnimationFrame(step);
        else el.textContent = (isFloat ? target.toFixed(1) : Math.floor(target).toLocaleString()) + suffix;
      };
      requestAnimationFrame(step);
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          animate(entry.target);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.4 });

    counters.forEach(el => observer.observe(el));
  }

  // -----------------------------
  // Sound effects (Web Audio, no external files)
  // -----------------------------
  let audioCtx = null;
  function getAudioCtx() {
    if (!audioCtx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) audioCtx = new AudioContext();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, duration = 0.15, type = 'sine', volume = 0.08, delay = 0) {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.value = volume;
    osc.connect(gain);
    gain.connect(ctx.destination);
    const start = ctx.currentTime + delay;
    osc.start(start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.stop(start + duration);
  }

  function playWinSound() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => playTone(f, 0.18, 'sine', 0.07, i * 0.1));
  }
  function playLoseSound() {
    [330, 261.6, 196].forEach((f, i) => playTone(f, 0.22, 'triangle', 0.06, i * 0.12));
  }
  function playClickSound() {
    playTone(660, 0.08, 'sine', 0.04, 0);
  }
  function playErrorSound() {
    playTone(220, 0.15, 'square', 0.03, 0);
  }

  // -----------------------------
  // Confetti
  // -----------------------------
  function launchConfetti() {
    const canvas = $('confettiCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const colors = ['#8b5cf6', '#22d3ee', '#f472b6', '#fbbf24', '#34d399', '#a78bfa'];
    const pieces = [];
    const count = 160;

    for (let i = 0; i < count; i++) {
      pieces.push({
        x: width * 0.5 + (Math.random() - 0.5) * 200,
        y: height * 0.35 + (Math.random() - 0.5) * 80,
        vx: (Math.random() - 0.5) * 10,
        vy: Math.random() * -10 - 4,
        size: Math.random() * 8 + 5,
        color: colors[Math.floor(Math.random() * colors.length)],
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.2,
        shape: Math.random() > 0.5 ? 'rect' : 'circle',
        life: 1
      });
    }

    let frame = 0;
    function draw() {
      frame++;
      ctx.clearRect(0, 0, width, height);
      let alive = false;

      pieces.forEach(p => {
        p.vy += 0.18; // gravity
        p.vx *= 0.99;
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.rotationSpeed;
        p.life -= 0.008;

        if (p.life > 0 && p.y < height + 40) {
          alive = true;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.fillStyle = p.color;
          if (p.shape === 'rect') {
            ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
          } else {
            ctx.beginPath();
            ctx.arc(0, 0, p.size / 2.5, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      });

      if (alive && frame < 260) {
        requestAnimationFrame(draw);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    }
    requestAnimationFrame(draw);
  }
  // -----------------------------
  // Number Guessing Game
  // -----------------------------
  function initGamePage() {
    const startBtn = $('startGameBtn');
    const guessBtn = $('submitGuessBtn');
    const quitBtn = $('quitGameBtn');
    const guessInput = $('guessInput');
    if (!startBtn || !guessBtn || !guessInput) return; // not on game page

    const feedback = $('guessFeedback');
    const feedbackIcon = $('feedbackIcon');
    const feedbackTitle = $('feedbackTitle');
    const feedbackText = $('feedbackText');
    const statusPill = $('gameStatusPill');
    const statusText = $('gameStatusText');
    const mysteryNumber = $('mysteryNumber');
    const mysteryLabel = $('mysteryLabel');
    const statRange = $('statRange');
    const statAttemptsLeft = $('statAttemptsLeft');
    const statAttemptsUsed = $('statAttemptsUsed');
    const statScore = $('statScore');
    const progressFill = $('attemptsProgress');
    const progressPercent = $('progressPercent');
    const guessHistory = $('guessHistory');

    let currentState = null;

    function getSelectedDifficulty() {
      const checked = document.querySelector('input[name="difficulty"]:checked');
      return checked ? checked.value : 'medium';
    }

    function getRangeForDifficulty(diff) {
      const ranges = {
        easy: { min: 1, max: 50, attempts: 10 },
        medium: { min: 1, max: 100, attempts: 7 },
        hard: { min: 1, max: 200, attempts: 5 }
      };
      return ranges[diff] || ranges.medium;
    }

    function updateRangeUI() {
      const diff = getSelectedDifficulty();
      const r = getRangeForDifficulty(diff);
      statRange.textContent = `${r.min} - ${r.max}`;
      if (!currentState || currentState.status !== 'playing') {
        statAttemptsLeft.textContent = r.attempts;
        statAttemptsUsed.textContent = '0';
        statScore.textContent = '0';
        progressFill.style.width = '0%';
        progressPercent.textContent = '0%';
        guessInput.min = r.min;
        guessInput.max = r.max;
        guessInput.placeholder = `Enter a number (${r.min}-${r.max})...`;
      }
    }

    function setFeedback(type, title, text, iconClass) {
      feedback.className = `guess-feedback ${type || ''}`.trim();
      feedbackIcon.innerHTML = `<i class="fa-solid ${iconClass || 'fa-lightbulb'}"></i>`;
      feedbackTitle.textContent = title;
      feedbackText.textContent = text;
    }

    function setStatus(status) {
      statusPill.className = 'game-status-pill';
      if (status === 'playing') {
        statusPill.classList.add('playing');
        statusText.textContent = 'In progress';
      } else if (status === 'won') {
        statusPill.classList.add('won');
        statusText.textContent = 'You won!';
      } else if (status === 'lost') {
        statusPill.classList.add('lost');
        statusText.textContent = 'Game over';
      } else {
        statusText.textContent = 'Not started';
      }
    }

    function renderGuesses(guesses, secret, status) {
      guessHistory.innerHTML = '';
      if (!guesses || guesses.length === 0) {
        guessHistory.innerHTML = '<p class="muted-empty">No guesses yet. Start guessing!</p>';
        return;
      }
      guesses.forEach(g => {
        const chip = document.createElement('span');
        let cls = 'guess-chip';
        if (status === 'won' && g === secret) cls += ' correct';
        else if (secret !== null && secret !== undefined && status !== 'playing') {
          if (g === secret) cls += ' correct';
          else if (g > secret) cls += ' high';
          else cls += ' low';
        } else {
          // During play we don't know secret; we can infer from last feedback context by storing hints.
          // We'll handle hint classes by attaching data when rendering from response.
          cls += '';
        }
        chip.className = cls;
        chip.textContent = g;
        guessHistory.appendChild(chip);
      });
    }

    // We keep a local hint map for the current game's guesses for coloring.
    let guessHints = []; // 'high' | 'low' | 'correct'

    function renderGuessesWithHints(guesses) {
      guessHistory.innerHTML = '';
      if (!guesses || guesses.length === 0) {
        guessHistory.innerHTML = '<p class="muted-empty">No guesses yet. Start guessing!</p>';
        return;
      }
      guesses.forEach((g, idx) => {
        const chip = document.createElement('span');
        const hint = guessHints[idx] || '';
        chip.className = `guess-chip ${hint}`.trim();
        chip.textContent = g;
        guessHistory.appendChild(chip);
      });
    }

    function animateScore(target) {
      const start = 0;
      const duration = 900;
      const t0 = performance.now();
      function step(now) {
        const p = Math.min((now - t0) / duration, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        statScore.textContent = Math.floor(start + (target - start) * eased).toLocaleString();
        if (p < 1) requestAnimationFrame(step);
        else statScore.textContent = Number(target).toLocaleString();
      }
      requestAnimationFrame(step);
    }

    function renderState(state, options = {}) {
      currentState = state;
      if (!state) {
        updateRangeUI();
        setStatus('idle');
        mysteryNumber.textContent = '?';
        mysteryNumber.className = 'mystery-number';
        mysteryLabel.textContent = 'Secret number is hidden';
        guessInput.disabled = true;
        guessBtn.disabled = true;
        quitBtn.disabled = true;
        guessHistory.innerHTML = '<p class="muted-empty">No guesses yet. Start guessing!</p>';
        return;
      }

      const { min_number, max_number, max_attempts, attempts_used, attempts_left, status, score, guesses, secret_number } = state;
      statRange.textContent = `${min_number} - ${max_number}`;
      statAttemptsLeft.textContent = attempts_left;
      statAttemptsUsed.textContent = attempts_used;

      const pct = max_attempts > 0 ? Math.round((attempts_used / max_attempts) * 100) : 0;
      progressFill.style.width = `${pct}%`;
      progressPercent.textContent = `${pct}%`;

      guessInput.min = min_number;
      guessInput.max = max_number;
      guessInput.placeholder = `Enter a number (${min_number}-${max_number})...`;

      setStatus(status);

      if (status === 'playing') {
        mysteryNumber.textContent = '?';
        mysteryNumber.className = 'mystery-number';
        mysteryLabel.textContent = `I'm thinking of a number between ${min_number} and ${max_number}`;
        guessInput.disabled = false;
        guessBtn.disabled = false;
        quitBtn.disabled = false;
        statScore.textContent = '0';
      } else {
        // finished
        guessInput.disabled = true;
        guessBtn.disabled = true;
        quitBtn.disabled = true;
        mysteryNumber.textContent = secret_number ?? '?';
        mysteryNumber.className = 'mystery-number revealed ' + (status === 'won' ? 'won' : '');
        mysteryLabel.textContent = status === 'won' ? 'You found the secret number!' : 'The secret number was revealed';
        if (options.animateScore) animateScore(score || 0);
        else statScore.textContent = Number(score || 0).toLocaleString();
      }

      // Render guesses. If we got a fresh state from server without hint info, preserve local hints when lengths match.
      if (Array.isArray(guesses)) {
        if (guessHints.length !== guesses.length) {
          // Rebuild hints conservatively (no secret during play). Keep existing where possible.
          const newHints = [];
          for (let i = 0; i < guesses.length; i++) {
            newHints[i] = guessHints[i] || '';
          }
          guessHints = newHints;
        }
        // If game ended and secret is known, color by comparison.
        if (status !== 'playing' && secret_number != null) {
          guessHints = guesses.map(g => {
            if (g === secret_number) return 'correct';
            if (g > secret_number) return 'high';
            return 'low';
          });
        }
        renderGuessesWithHints(guesses);
      }
    }

    async function startGame() {
      const difficulty = getSelectedDifficulty();
      try {
        startBtn.disabled = true;
        startBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Starting...';
        const data = await apiRequest('/api/game/start', {
          method: 'POST',
          body: JSON.stringify({ difficulty })
        });
        guessHints = [];
        renderState(data.game_state);
        setFeedback('info', 'Game started!', data.message || 'Good luck! Make your first guess.', 'fa-flag-checkered');
        guessInput.value = '';
        guessInput.focus();
        playClickSound();
        showToast(`New ${difficulty} game started!`, 'success');
      } catch (err) {
        setFeedback('error', 'Could not start game', err.message || 'Please try again.', 'fa-circle-exclamation');
        showToast(err.message || 'Could not start game.', 'error');
        playErrorSound();
      } finally {
        startBtn.disabled = false;
        startBtn.innerHTML = '<i class="fa-solid fa-play"></i> Start New Game';
      }
    }

    async function submitGuess() {
      if (!currentState || currentState.status !== 'playing') {
        showToast('Start a new game first.', 'warning');
        return;
      }
      const raw = guessInput.value.trim();
      if (raw === '') {
        setFeedback('warning', 'Enter a number', 'Please type your guess before submitting.', 'fa-triangle-exclamation');
        guessInput.focus();
        playErrorSound();
        return;
      }

      try {
        guessBtn.disabled = true;
        guessBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Checking...';
        const data = await apiRequest('/api/game/guess', {
          method: 'POST',
          body: JSON.stringify({ guess: raw })
        });

        // Determine hint for the last guess
        const resultType = data.result; // correct, too_high, too_low, lost
        if (resultType === 'correct') guessHints.push('correct');
        else if (resultType === 'too_high') guessHints.push('high');
        else if (resultType === 'too_low') guessHints.push('low');
        else if (resultType === 'lost') {
          // last guess was wrong; infer from message not possible, but we can compare using secret in returned state
          const gs = data.game_state;
          const lastGuess = gs && gs.guesses ? gs.guesses[gs.guesses.length - 1] : null;
          if (gs && gs.secret_number != null && lastGuess != null) {
            if (lastGuess > gs.secret_number) guessHints.push('high');
            else if (lastGuess < gs.secret_number) guessHints.push('low');
            else guessHints.push('correct');
          } else {
            guessHints.push('');
          }
        }

        renderState(data.game_state, { animateScore: resultType === 'correct' });

        if (resultType === 'correct') {
          setFeedback('success', 'Correct! You nailed it!', data.message, 'fa-trophy');
          playWinSound();
          launchConfetti();
          showToast('Congratulations! You guessed it right!', 'success');
        } else if (resultType === 'too_high') {
          setFeedback('warning', 'Too high!', data.message, 'fa-arrow-down');
          playClickSound();
        } else if (resultType === 'too_low') {
          setFeedback('info', 'Too low!', data.message, 'fa-arrow-up');
          playClickSound();
        } else if (resultType === 'lost') {
          setFeedback('error', 'Game over!', data.message, 'fa-face-frown');
          playLoseSound();
          showToast('Game over! Try again.', 'error');
        } else {
          // validation error (ok false) shouldn't land here, but just in case
          setFeedback('warning', 'Hmm...', data.message || 'Try again.', 'fa-circle-info');
        }

        guessInput.value = '';
        if (data.game_state && data.game_state.status === 'playing') {
          guessInput.focus();
        }
      } catch (err) {
        const msg = err?.data?.message || err.message || 'Something went wrong.';
        setFeedback('error', 'Invalid guess', msg, 'fa-circle-exclamation');
        showToast(msg, 'error');
        playErrorSound();
      } finally {
        guessBtn.disabled = !(currentState && currentState.status === 'playing');
        guessBtn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Submit Guess';
      }
    }

    async function quitGame() {
      if (!currentState || currentState.status !== 'playing') return;
      try {
        quitBtn.disabled = true;
        const data = await apiRequest('/api/game/quit', { method: 'POST' });
        // mark hints based on secret
        if (data.game_state && data.game_state.secret_number != null) {
          const secret = data.game_state.secret_number;
          guessHints = (data.game_state.guesses || []).map(g => g === secret ? 'correct' : (g > secret ? 'high' : 'low'));
        }
        renderState(data.game_state);
        setFeedback('warning', 'Game ended', data.message, 'fa-flag');
        showToast('Game ended. You can start a new one!', 'info');
      } catch (err) {
        showToast(err.message || 'Could not quit game.', 'error');
      } finally {
        quitBtn.disabled = true;
      }
    }

    // Event listeners
    startBtn.addEventListener('click', startGame);
    guessBtn.addEventListener('click', submitGuess);
    quitBtn.addEventListener('click', quitGame);

    guessInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        submitGuess();
      }
    });

    // Update range display when difficulty changes (only when no active game)
    $$('input[name="difficulty"]').forEach(radio => {
      radio.addEventListener('change', () => {
        if (!currentState || currentState.status !== 'playing') {
          updateRangeUI();
        }
      });
    });

    // Load existing game state (if user refreshed)
    (async () => {
      updateRangeUI();
      try {
        const data = await apiRequest('/api/game/state');
        if (data.game_state) {
          // We don't have hint history from server; rebuild basic hints if finished
          currentState = data.game_state;
          if (data.game_state.status !== 'playing' && data.game_state.secret_number != null) {
            const secret = data.game_state.secret_number;
            guessHints = (data.game_state.guesses || []).map(g => g === secret ? 'correct' : (g > secret ? 'high' : 'low'));
          } else {
            // playing game but hints unknown after refresh - leave neutral
            guessHints = (data.game_state.guesses || []).map(() => '');
          }
          renderState(data.game_state);
          if (data.game_state.status === 'playing') {
            setFeedback('info', 'Game resumed', 'Your previous game is still active. Keep guessing!', 'fa-gamepad');
            guessInput.focus();
          } else {
            setFeedback('info', 'Last game loaded', 'Start a new game to play again.', 'fa-clock-rotate-left');
          }
        } else {
          renderState(null);
        }
      } catch (e) {
        renderState(null);
      }
    })();
  }
  // -----------------------------
  // Word Counter
  // -----------------------------
  function initWordCounterPage() {
    const analyzeBtn = $('analyzeBtn');
    const clearBtn = $('clearTextBtn');
    const loadSampleBtn = $('loadSampleBtn');
    const textInput = $('textInput');
    const fileInput = $('fileInput');
    const browseFileBtn = $('browseFileBtn');
    const fileDropZone = $('fileDropZone');
    const selectedFile = $('selectedFile');
    const selectedFileName = $('selectedFileName');
    const selectedFileSize = $('selectedFileSize');
    const removeFileBtn = $('removeFileBtn');
    const copyResultsBtn = $('copyResultsBtn');
    const downloadReportBtn = $('downloadReportBtn');

    if (!analyzeBtn || !textInput) return; // not on word counter page

    let lastResult = null;
    let currentFile = null;

    function updateLiveCounts() {
      const text = textInput.value || '';
      const chars = text.length;
      // Simple word count for live preview (backend does the authoritative count)
      const words = text.trim() ? text.trim().split(/\s+/).length : 0;
      $('liveCharCount').textContent = `${chars.toLocaleString()} character${chars === 1 ? '' : 's'}`;
      $('liveWordCount').textContent = `${words.toLocaleString()} word${words === 1 ? '' : 's'}`;
    }

    function setFile(file) {
      currentFile = file || null;
      if (currentFile) {
        selectedFile.style.display = 'flex';
        selectedFileName.textContent = currentFile.name;
        selectedFileSize.textContent = formatBytes(currentFile.size);
      } else {
        selectedFile.style.display = 'none';
        selectedFileName.textContent = '';
        selectedFileSize.textContent = '';
        fileInput.value = '';
      }
    }

    function formatBytes(bytes) {
      if (bytes < 1024) return bytes + ' B';
      if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
      return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
    }

    function clearAll() {
      textInput.value = '';
      setFile(null);
      lastResult = null;
      updateLiveCounts();
      resetResultsUI();
      showToast('Cleared input and results.', 'info');
    }

    function resetResultsUI() {
      $('resultSourceName').textContent = 'No analysis yet';
      $('resTotalWords').textContent = '0';
      $('resTotalChars').textContent = '0';
      $('resCharsNoSpaces').textContent = '0';
      $('resSentences').textContent = '0';
      $('resParagraphs').textContent = '0';
      $('resAvgWordLen').textContent = '0';
      $('resMostFrequent').textContent = '-';
      $('resUniqueWords').textContent = '0';
      $('frequencyChart').innerHTML = `
        <div class="empty-state small">
          <div class="empty-icon"><i class="fa-solid fa-chart-bar"></i></div>
          <p class="empty-title">No data to display</p>
          <p class="empty-text">Analyze some text to see the word frequency chart here.</p>
        </div>`;
      $('frequencyTableBody').innerHTML = `
        <tr class="empty-row">
          <td colspan="4">
            <div class="table-empty">
              <i class="fa-solid fa-table"></i>
              <span>Run an analysis to see word frequencies.</span>
            </div>
          </td>
        </tr>`;
    }

    function renderResults(result) {
      lastResult = result;
      const stats = result.stats || {};
      $('resultSourceName').textContent = result.source_name || 'Analyzed Text';
      $('resTotalWords').textContent = formatNumber(stats.total_words || 0);
      $('resTotalChars').textContent = formatNumber(stats.total_characters || 0);
      $('resCharsNoSpaces').textContent = formatNumber(stats.characters_without_spaces || 0);
      $('resSentences').textContent = formatNumber(stats.total_sentences || 0);
      $('resParagraphs').textContent = formatNumber(stats.total_paragraphs || 0);
      $('resAvgWordLen').textContent = (stats.average_word_length || 0).toString();
      $('resMostFrequent').textContent = stats.most_frequent_word ? `${stats.most_frequent_word} (${stats.most_frequent_count || 0})` : '-';
      $('resUniqueWords').textContent = formatNumber(stats.unique_word_count || 0);

      renderChart(result.top_words || []);
      renderTable(result.top_words || [], stats.total_words || 0);
    }

    function renderChart(topWords) {
      const chart = $('frequencyChart');
      if (!topWords.length) {
        chart.innerHTML = `
          <div class="empty-state small">
            <div class="empty-icon"><i class="fa-solid fa-chart-bar"></i></div>
            <p class="empty-title">No frequent words found</p>
            <p class="empty-text">Try analyzing text with more meaningful words (common stop words are ignored).</p>
          </div>`;
        return;
      }

      const max = Math.max(...topWords.map(w => w.count), 1);
      chart.innerHTML = topWords.map(item => {
        const pct = (item.count / max) * 100;
        return `
          <div class="chart-row">
            <div class="chart-label" title="${escapeHtml(item.word)}">${escapeHtml(item.word)}</div>
            <div class="chart-bar-track">
              <div class="chart-bar-fill" style="width: 0%" data-width="${pct}%"></div>
            </div>
            <div class="chart-value">${item.count}</div>
          </div>`;
      }).join('');

      // Animate bars
      requestAnimationFrame(() => {
        $$('.chart-bar-fill', chart).forEach(bar => {
          bar.style.width = bar.dataset.width;
        });
      });
    }

    function renderTable(topWords, totalWords) {
      const tbody = $('frequencyTableBody');
      if (!topWords.length) {
        tbody.innerHTML = `
          <tr class="empty-row">
            <td colspan="4">
              <div class="table-empty">
                <i class="fa-solid fa-table"></i>
                <span>No frequency data available.</span>
              </div>
            </td>
          </tr>`;
        return;
      }

      const totalForShare = topWords.reduce((sum, item) => sum + item.count, 0) || 1;
      tbody.innerHTML = topWords.map((item, index) => {
        const share = ((item.count / totalForShare) * 100).toFixed(1);
        return `
          <tr>
            <td>${index + 1}</td>
            <td><strong>${escapeHtml(item.word)}</strong></td>
            <td>${item.count}</td>
            <td>${share}%</td>
          </tr>`;
      }).join('');
    }

    async function analyzeText() {
      const text = textInput.value.trim();
      if (!currentFile && !text) {
        showToast('Please upload a .txt file or paste some text to analyze.', 'warning');
        playErrorSound();
        return;
      }

      // Validate file type on client too
      if (currentFile) {
        const name = currentFile.name.toLowerCase();
        if (!name.endsWith('.txt')) {
          showToast('Only .txt files are allowed.', 'error');
          playErrorSound();
          return;
        }
        if (currentFile.size > 1024 * 1024) {
          showToast('File is too large. Maximum size is 1 MB.', 'error');
          playErrorSound();
          return;
        }
      }

      const formData = new FormData();
      formData.append('text', textInput.value);
      if (currentFile) {
        formData.append('file', currentFile);
      }

      try {
        analyzeBtn.disabled = true;
        analyzeBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Analyzing...';

        const response = await fetch('/api/word-counter/analyze', {
          method: 'POST',
          body: formData
        });
        const data = await response.json();

        if (!response.ok || !data.ok) {
          throw new Error(data.message || 'Analysis failed.');
        }

        renderResults(data);
        showToast('Text analyzed successfully!', 'success');
        playClickSound();
      } catch (err) {
        showToast(err.message || 'Could not analyze the text.', 'error');
        playErrorSound();
      } finally {
        analyzeBtn.disabled = false;
        analyzeBtn.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles"></i> Analyze Text';
      }
    }

    function buildReportText(result) {
      if (!result) return '';
      const s = result.stats || {};
      const lines = [];
      lines.push('NUMBER GUESSING GAME & WORD COUNTER - WORD ANALYSIS REPORT');
      lines.push('='.repeat(60));
      lines.push(`Source: ${result.source_name || 'Pasted Text'}`);
      lines.push(`Generated: ${new Date().toLocaleString()}`);
      lines.push('');
      lines.push('SUMMARY');
      lines.push('-'.repeat(30));
      lines.push(`Total words: ${s.total_words || 0}`);
      lines.push(`Total characters: ${s.total_characters || 0}`);
      lines.push(`Characters (no spaces): ${s.characters_without_spaces || 0}`);
      lines.push(`Total sentences: ${s.total_sentences || 0}`);
      lines.push(`Total paragraphs: ${s.total_paragraphs || 0}`);
      lines.push(`Average word length: ${s.average_word_length || 0}`);
      lines.push(`Most frequent word: ${s.most_frequent_word || '-'} (${s.most_frequent_count || 0})`);
      lines.push(`Unique word count: ${s.unique_word_count || 0}`);
      lines.push('');
      lines.push('TOP 10 FREQUENT WORDS (stop words ignored)');
      lines.push('-'.repeat(30));
      (result.top_words || []).forEach((item, i) => {
        lines.push(`${i + 1}. ${item.word} - ${item.count}`);
      });
      if (!(result.top_words || []).length) {
        lines.push('No frequent words found.');
      }
      lines.push('');
      lines.push('End of report.');
      return lines.join('\n');
    }

    async function copyResults() {
      if (!lastResult) {
        showToast('Analyze some text first.', 'warning');
        return;
      }
      const report = buildReportText(lastResult);
      try {
        await navigator.clipboard.writeText(report);
        showToast('Results copied to clipboard!', 'success');
      } catch (e) {
        // Fallback
        const ta = document.createElement('textarea');
        ta.value = report;
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        try {
          document.execCommand('copy');
          showToast('Results copied to clipboard!', 'success');
        } catch (err) {
          showToast('Could not copy results.', 'error');
        }
        document.body.removeChild(ta);
      }
    }

    function downloadReport() {
      if (!lastResult) {
        showToast('Analyze some text first.', 'warning');
        return;
      }
      const report = buildReportText(lastResult);
      const blob = new Blob([report], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const baseName = (lastResult.source_name || 'analysis').replace(/[^a-z0-9_\-\.]/gi, '_');
      a.href = url;
      a.download = `word-analysis-${baseName}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('Report downloaded.', 'success');
    }

    // Tabs
    $$('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        $$('.tab-btn').forEach(b => b.classList.remove('active'));
        $$('.tab-content').forEach(c => c.classList.remove('active'));
        btn.classList.add('active');
        const tabId = btn.dataset.tab;
        const tab = $(tabId);
        if (tab) tab.classList.add('active');
      });
    });

    // File handling
    browseFileBtn.addEventListener('click', () => fileInput.click());
    fileDropZone.addEventListener('click', (e) => {
      if (e.target.closest('#browseFileBtn')) return;
      fileInput.click();
    });
    fileInput.addEventListener('change', () => {
      const file = fileInput.files && fileInput.files[0];
      if (file) {
        if (!file.name.toLowerCase().endsWith('.txt')) {
          showToast('Only .txt files are allowed.', 'error');
          setFile(null);
          return;
        }
        setFile(file);
        showToast(`Selected file: ${file.name}`, 'info');
      }
    });
    removeFileBtn.addEventListener('click', () => setFile(null));

    // Drag and drop
    ['dragenter', 'dragover'].forEach(evt => {
      fileDropZone.addEventListener(evt, (e) => {
        e.preventDefault();
        fileDropZone.classList.add('dragover');
      });
    });
    ['dragleave', 'drop'].forEach(evt => {
      fileDropZone.addEventListener(evt, (e) => {
        e.preventDefault();
        fileDropZone.classList.remove('dragover');
      });
    });
    fileDropZone.addEventListener('drop', (e) => {
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) {
        if (!file.name.toLowerCase().endsWith('.txt')) {
          showToast('Only .txt files are allowed.', 'error');
          return;
        }
        setFile(file);
        // Also sync the input's files where possible
        try {
          const dt = new DataTransfer();
          dt.items.add(file);
          fileInput.files = dt.files;
        } catch (err) { /* ignore */ }
        showToast(`Selected file: ${file.name}`, 'info');
      }
    });

    // Actions
    analyzeBtn.addEventListener('click', analyzeText);
    clearBtn.addEventListener('click', clearAll);
    loadSampleBtn.addEventListener('click', () => {
      textInput.value = `Python is easy. Python is powerful. Python is useful.
Python helps students learn programming and build real projects.
File handling, loops, and dictionaries make Python great for text analysis.`;
      updateLiveCounts();
      showToast('Sample text loaded.', 'info');
    });
    copyResultsBtn.addEventListener('click', copyResults);
    downloadReportBtn.addEventListener('click', downloadReport);
    textInput.addEventListener('input', updateLiveCounts);

    // Initial state
    updateLiveCounts();
  }
  // -----------------------------
  // History pages
  // -----------------------------
  function initHistoryPages() {
    const clearGameBtn = $('clearGameHistoryBtn');
    const clearWordBtn = $('clearWordHistoryBtn');

    if (clearGameBtn) {
      clearGameBtn.addEventListener('click', async () => {
        const confirmed = window.confirm('Are you sure you want to clear all game history? This cannot be undone.');
        if (!confirmed) return;
        try {
          clearGameBtn.disabled = true;
          const data = await apiRequest('/api/game-history/clear', { method: 'POST' });
          showToast(data.message || 'Game history cleared.', 'success');
          setTimeout(() => window.location.reload(), 500);
        } catch (err) {
          showToast(err.message || 'Could not clear game history.', 'error');
          clearGameBtn.disabled = false;
        }
      });
    }

    if (clearWordBtn) {
      clearWordBtn.addEventListener('click', async () => {
        const confirmed = window.confirm('Are you sure you want to clear all word analysis history? This cannot be undone.');
        if (!confirmed) return;
        try {
          clearWordBtn.disabled = true;
          const data = await apiRequest('/api/word-history/clear', { method: 'POST' });
          showToast(data.message || 'Word analysis history cleared.', 'success');
          setTimeout(() => window.location.reload(), 500);
        } catch (err) {
          showToast(err.message || 'Could not clear word history.', 'error');
          clearWordBtn.disabled = false;
        }
      });
    }
  }

  // -----------------------------
  // Init
  // -----------------------------
  document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initMobileSidebar();
    initReveal();
    initCounters();
    initGamePage();
    initWordCounterPage();
    initHistoryPages();
  });
})();
