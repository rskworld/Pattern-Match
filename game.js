/* Pattern Match - Game Logic */
(function() {
	const difficultySelect = document.getElementById('difficulty');
	const modeSelect = document.getElementById('mode');
	const targetGridEl = document.getElementById('targetGrid');
	const playGridEl = document.getElementById('playGrid');
	const timerEl = document.getElementById('timer');
	const movesEl = document.getElementById('moves');
	const scoreEl = document.getElementById('score');
	const newGameBtn = document.getElementById('newGame');
	const hintBtn = document.getElementById('hint');
	const fxSelect = document.getElementById('fx');

	/**
	 * State
	 */
	let gridSize = 3; // n x n
	let targetPattern = [];
	let playPattern = [];
	let firstSelectedIndex = null;
	let numMoves = 0;
	let timerSeconds = 0;
	let timerInterval = null;
	let gameActive = false;

	function getGridSizeFromDifficulty(value) {
		switch (value) {
			case 'easy': return 3;
			case 'medium': return 4;
			case 'hard': return 5;
			case 'expert': return 6;
			case 'master': return 7;
			default: return 3;
		}
	}

	function formatTime(totalSeconds) {
		const m = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
		const s = (totalSeconds % 60).toString().padStart(2, '0');
		return `${m}:${s}`;
	}

	function startTimer() {
		stopTimer();
		timerSeconds = 0;
		timerEl.textContent = formatTime(timerSeconds);
		if (modeSelect.value === 'timed') {
			timerInterval = setInterval(() => {
				timerSeconds += 1;
				timerEl.textContent = formatTime(timerSeconds);
			}, 1000);
		}
	}

	function stopTimer() {
		if (timerInterval) {
			clearInterval(timerInterval);
			timerInterval = null;
		}
	}

	function calculateScore() {
		const base = 1000;
		const timePenalty = timerSeconds * 2;
		const movePenalty = numMoves * 5;
		let difficultyMultiplier = 1;
		if (gridSize === 4) difficultyMultiplier = 1.5;
		else if (gridSize === 5) difficultyMultiplier = 2.2;
		else if (gridSize === 6) difficultyMultiplier = 3.0;
		else if (gridSize === 7) difficultyMultiplier = 4.0;
		const raw = Math.max(0, Math.round((base - timePenalty - movePenalty) * difficultyMultiplier));
		scoreEl.textContent = String(raw);
	}

	function buildColorPalette(n) {
		// Generate n*n distinct hues with fixed saturation/lightness
		const total = n * n;
		const colors = [];
		for (let i = 0; i < total; i++) {
			const hue = Math.round((360 / total) * i);
			colors.push(`hsl(${hue} 75% 55%)`);
		}
		return colors;
	}

	function shuffle(array) {
		const a = array.slice();
		for (let i = a.length - 1; i > 0; i--) {
			const j = Math.floor(Math.random() * (i + 1));
			[a[i], a[j]] = [a[j], a[i]];
		}
		return a;
	}

	function generatePatterns() {
		const palette = buildColorPalette(gridSize);
		targetPattern = shuffle(palette);
		// Ensure play pattern is a shuffled version different from target (if possible)
		let shuffled = shuffle(targetPattern);
		let safety = 20;
		while (safety-- > 0 && arraysEqual(shuffled, targetPattern)) {
			shuffled = shuffle(targetPattern);
		}
		playPattern = shuffled;
	}

	function arraysEqual(a, b) {
		if (a.length !== b.length) return false;
		for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
		return true;
	}

	function renderGrids() {
		setGridClass(targetGridEl, gridSize);
		setGridClass(playGridEl, gridSize);
		renderGrid(targetGridEl, targetPattern, false);
		renderGrid(playGridEl, playPattern, true);
	}

	function setGridClass(el, size) {
		['size-3','size-4','size-5','size-6','size-7'].forEach(c => el.classList.remove(c));
		el.classList.add(`size-${size}`);
		if (fxSelect && (fxSelect.value === 'animated-3d')) {
			el.classList.add('is-3d');
		} else {
			el.classList.remove('is-3d');
		}
	}

	function renderGrid(container, pattern, isInteractive) {
		container.innerHTML = '';
		pattern.forEach((color, index) => {
			const tile = document.createElement('button');
			tile.className = 'tile';
			tile.style.background = `linear-gradient(180deg, ${color}, hsl(210 20% 12%))`;
			tile.style.borderColor = 'rgba(255,255,255,0.08)';
			tile.setAttribute('data-index', String(index));
			tile.setAttribute('aria-label', `Tile ${index + 1}`);
			if (fxSelect && (fxSelect.value === 'animated' || fxSelect.value === 'animated-3d')) {
				tile.classList.add('enter');
			}
			if (isInteractive) {
				tile.addEventListener('click', onTileClick);
			}
			container.appendChild(tile);
		});
	}

	function onTileClick(e) {
		if (!gameActive) return;
		const tile = e.currentTarget;
		const index = Number(tile.getAttribute('data-index'));
		if (firstSelectedIndex === null) {
			firstSelectedIndex = index;
			markSelected(index, true);
			return;
		}
		if (firstSelectedIndex === index) {
			markSelected(index, false);
			firstSelectedIndex = null;
			return;
		}
		swapTiles(firstSelectedIndex, index);
		firstSelectedIndex = null;
		checkForWin();
	}

	function markSelected(index, selected) {
		const tile = playGridEl.querySelector(`[data-index="${index}"]`);
		if (tile) tile.classList.toggle('selected', selected);
	}

	function swapTiles(i, j) {
		markSelected(i, false);
		markSelected(j, false);
		[playPattern[i], playPattern[j]] = [playPattern[j], playPattern[i]];
		numMoves += 1;
		movesEl.textContent = String(numMoves);
		calculateScore();
		renderGrid(playGridEl, playPattern, true);
		if (fxSelect && (fxSelect.value === 'animated' || fxSelect.value === 'animated-3d')) {
			const a = playGridEl.querySelector(`[data-index="${i}"]`);
			const b = playGridEl.querySelector(`[data-index="${j}"]`);
			a && a.classList.add('bump');
			b && b.classList.add('bump');
			setTimeout(() => { a && a.classList.remove('bump'); b && b.classList.remove('bump'); }, 280);
		}
	}

	function checkForWin() {
		if (arraysEqual(playPattern, targetPattern)) {
			gameActive = false;
			stopTimer();
			calculateScore();
			// Win animation
			if (fxSelect && (fxSelect.value === 'animated' || fxSelect.value === 'animated-3d')) {
				playGridEl.classList.add('win');
				playGridEl.querySelectorAll('.tile').forEach((t, idx) => {
					setTimeout(() => t.classList.add('bump'), idx * 18);
					setTimeout(() => t.classList.remove('bump'), 600 + idx * 18);
				});
				setTimeout(() => playGridEl.classList.remove('win'), 1200);
			}
			setTimeout(() => {
				alert(`Great job! You matched the pattern in ${formatTime(timerSeconds)} with ${numMoves} moves.\nScore: ${scoreEl.textContent}`);
			}, 620);
		}
	}

	function showHint() {
		if (!gameActive) return;
		// Find first mismatch index and highlight target color tile in play grid
		for (let i = 0; i < targetPattern.length; i++) {
			if (targetPattern[i] !== playPattern[i]) {
				const targetColor = targetPattern[i];
				const idx = playPattern.findIndex(c => c === targetColor);
				const tile = playGridEl.querySelector(`[data-index="${idx}"]`);
				if (tile) tile.classList.add('hint');
				setTimeout(() => tile && tile.classList.remove('hint'), 1600);
				break;
			}
		}
	}

	function newGame() {
		gridSize = getGridSizeFromDifficulty(difficultySelect.value);
		numMoves = 0;
		movesEl.textContent = '0';
		scoreEl.textContent = '0';
		firstSelectedIndex = null;
		generatePatterns();
		renderGrids();
		gameActive = true;
		startTimer();
	}

	newGameBtn.addEventListener('click', newGame);
	hintBtn.addEventListener('click', showHint);
	difficultySelect.addEventListener('change', newGame);
	modeSelect.addEventListener('change', () => {
		if (gameActive) startTimer();
	});
	fxSelect && fxSelect.addEventListener('change', () => {
		// Re-apply classes and re-render to apply effect
		renderGrids();
	});

	// Bootstrap
	newGame();
})();


