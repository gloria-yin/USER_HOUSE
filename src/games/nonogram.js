const DIFFICULTY = {
  easy: { title:'简单', size:5, base:500, limit:150, multiplier:1 },
  medium: { title:'中等', size:8, base:1000, limit:300, multiplier:1.35 },
  hard: { title:'困难', size:10, base:1800, limit:480, multiplier:1.8 },
};

const MAX_HINTS = 5;
const FALLBACK_PUZZLES = {
  5: ['11000', '00100', '00111', '00011', '00001'],
  8: ['01000011', '00110000', '01110110', '11110110', '11011110', '01100011', '00110110', '00010110'],
  10: ['0110111010', '0100111000', '1001111101', '0001111010', '1011110011', '1101000010', '0111011001', '1110111111', '0000000011', '0101111010'],
};
const linePatternsBySize = new Map();

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function normaliseSolution(solution, size) {
  if (!Array.isArray(solution) || solution.length !== size) return null;
  const rows = solution.map(row => typeof row === 'string' ? row.split('') : row);
  const validValues = [0, 1, '0', '1', false, true];
  if (rows.some(row => !Array.isArray(row) || row.length !== size
      || !Array.from(row).every(value => validValues.includes(value)))) return null;
  return rows.map(row => row.map(Number));
}

function runs(line) {
  const out = [];
  let count = 0;
  line.forEach(value => {
    if (value) count++;
    else if (count) { out.push(count); count = 0; }
  });
  if (count) out.push(count);
  return out.length ? out : [0];
}

function puzzleClues(solution) {
  return {
    rowClues: solution.map(runs),
    colClues: solution[0].map((_, column) => runs(solution.map(row => row[column]))),
  };
}

function clueText(values) {
  return values.map(value => '<span class="wb-nono-clue-number">' + value + '</span>').join(' ');
}

function lineFromMask(mask, size) {
  return Array.from({ length:size }, (_, index) => (mask >> index) & 1);
}

function getLinePatterns(size) {
  if (!linePatternsBySize.has(size)) {
    const patterns = new Map();
    for (let mask = 0; mask < 2 ** size; mask++) {
      const key = runs(lineFromMask(mask, size)).join(',');
      if (!patterns.has(key)) patterns.set(key, []);
      patterns.get(key).push(mask);
    }
    linePatternsBySize.set(size, patterns);
  }
  return linePatternsBySize.get(size);
}

function solvesByLineClues({ rowClues, colClues }, size, patterns) {
  const full = (1 << size) - 1;
  const black = Array(size).fill(0);
  const white = Array(size).fill(0);
  const lines = [
    ...rowClues.map((clue, row) => ({
      patterns:patterns.get(clue.join(',')),
      cells:Array.from({ length:size }, (_, column) => [row, column]),
    })),
    ...colClues.map((clue, column) => ({
      patterns:patterns.get(clue.join(',')),
      cells:Array.from({ length:size }, (_, row) => [row, column]),
    })),
  ];

  // Decide a cell only when all line patterns compatible with crossing
  // lines agree on its color. This proves uniqueness without guessing.
  let changed;
  do {
    changed = false;
    for (const line of lines) {
      let required = 0;
      let excluded = 0;
      line.cells.forEach(([row, column], offset) => {
        if (black[row] & (1 << column)) required |= 1 << offset;
        if (white[row] & (1 << column)) excluded |= 1 << offset;
      });
      let alwaysBlack = full;
      let possiblyBlack = 0;
      line.patterns = line.patterns.filter(mask => {
        if ((mask & required) !== required || (mask & excluded)) return false;
        alwaysBlack &= mask;
        possiblyBlack |= mask;
        return true;
      });
      if (!line.patterns.length) return false;
      const newBlack = alwaysBlack & ~required;
      const newWhite = full & ~(possiblyBlack | excluded);
      if (!newBlack && !newWhite) continue;
      changed = true;
      line.cells.forEach(([row, column], offset) => {
        if (newBlack & (1 << offset)) black[row] |= 1 << column;
        if (newWhite & (1 << offset)) white[row] |= 1 << column;
      });
    }
  } while (changed);
  return black.every((mask, row) => (mask | white[row]) === full);
}

function randomSolution(size) {
  const maxRuns = size <= 5 ? 1 : size <= 8 ? 2 : 3;
  const patterns = getLinePatterns(size);
  const rowPatterns = Array.from(patterns)
    .filter(([clue]) => clue !== '0' && clue.split(',').length <= maxRuns)
    .flatMap(([, masks]) => masks);
  for (let attempt = 0; attempt < 500; attempt++) {
    const rows = new Set();
    for (let i = 0; i < size; i++) rows.add(rowPatterns[Math.floor(Math.random() * rowPatterns.length)]);
    if (rows.size !== size) continue;
    const grid = Array.from(rows, mask => lineFromMask(mask, size));
    const clues = puzzleClues(grid);
    if (clues.colClues.some(clue => clue[0] === 0 || clue.length > maxRuns)) continue;
    const filled = grid.flat().reduce((sum, value) => sum + value, 0);
    if (filled < size * size * .28 || filled > size * size * .72) continue;
    const symmetric = [grid.map(row => row.slice().reverse()), grid.slice().reverse(),
      grid[0].map((_, x) => grid.map(row => row[x]).reverse())]
      .some(other => grid.every((row, y) => row.every((value, x) => value === other[y][x])));
    if (!symmetric && solvesByLineClues(clues, size, patterns)) return grid;
  }

  // These boards also pass the line-deduction check, including after
  // mirroring or transposition.
  let grid = normaliseSolution(FALLBACK_PUZZLES[size], size);
  if (Math.random() < .5) grid.reverse();
  if (Math.random() < .5) grid.forEach(row => row.reverse());
  if (Math.random() < .5) grid = grid[0].map((_, column) => grid.map(row => row[column]));
  return grid;
}

function ensureStyles(doc) {
  if (doc.getElementById('wb-nonogram-module-css')) return;
  const style = doc.createElement('style');
  style.id = 'wb-nonogram-module-css';
  style.textContent = `
    .wb-nono-shell{width:min(900px,100%);height:100%;min-height:0;display:grid;grid-template-rows:auto minmax(0,1fr) auto auto;gap:6px;overflow:hidden;align-content:stretch;padding:2px;color:var(--wb-text);container-type:size}
    .wb-nono-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
    .wb-nono-stat{min-width:0;display:grid;place-items:center;gap:2px;min-height:42px;padding:4px 6px;border:1px solid var(--wb-border);background:var(--wb-panel);border-radius:10px}
    .wb-nono-stat span{font-size:10px;color:var(--wb-muted);font-weight:800}
    .wb-nono-stat b{font-size:14px;line-height:1.1;white-space:nowrap}
    .wb-nono-board{min-width:0;min-height:0;display:grid;place-items:center;container-type:size}
    .wb-nono-puzzle{--clue-space:calc(16px * var(--runs) + 10px);width:min(780px,100cqw,100cqh);aspect-ratio:1;display:grid;grid-template-columns:var(--clue-space) minmax(0,1fr);grid-template-rows:var(--clue-space) minmax(0,1fr);font-family:system-ui,sans-serif;font-size:clamp(10px,3cqw,14px);font-variant-numeric:tabular-nums}
    .wb-nono-corner,.wb-nono-row-clues{box-shadow:inset -2px 0 var(--wb-border)}
    .wb-nono-corner,.wb-nono-col-clues{border-bottom:2px solid var(--wb-border)}
    .wb-nono-col-clues,.wb-nono-cells{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr))}
    .wb-nono-row-clues,.wb-nono-cells{display:grid;grid-template-rows:repeat(var(--n),minmax(0,1fr))}
    .wb-nono-col-clue,.wb-nono-row-clue{min-width:0;min-height:0;display:flex;align-items:center;gap:2px;color:var(--wb-text);font-weight:800;line-height:1;white-space:nowrap}
    .wb-nono-row-clue{justify-content:flex-end;padding-inline:2px 5px;box-shadow:inset 0 -1px var(--wb-border)}
    .wb-nono-col-clue{flex-direction:column;justify-content:flex-end;padding-bottom:3px;box-shadow:inset -1px 0 var(--wb-border)}
    .wb-nono-clue-number{display:block;flex:none;text-align:center}
    .wb-nono-actions{display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap;font-size:10px;color:var(--wb-muted)}
    .wb-nono-actions .wb-btn{min-height:30px;padding:4px 10px;touch-action:manipulation}
    .wb-nono-actions .wb-btn[aria-pressed="true"]{outline:2px solid var(--wb-accent);outline-offset:2px}
    .wb-nono-row-clue.satisfied,.wb-nono-col-clue.satisfied{color:var(--wb-accent);background:color-mix(in srgb,var(--wb-gold) 22%,transparent);text-shadow:0 0 8px color-mix(in srgb,var(--wb-gold) 55%,transparent)}
    .wb-nono-cells{min-width:0;min-height:0;background:var(--wb-panel)}
    .wb-nono-cell{position:relative;min-width:0;min-height:0;border:0;border-right:1px solid color-mix(in srgb,var(--wb-border) 72%,transparent);border-bottom:1px solid color-mix(in srgb,var(--wb-border) 72%,transparent);border-radius:0;background:color-mix(in srgb,var(--wb-panel) 84%,#fff 16%);cursor:pointer;padding:0;touch-action:manipulation;transition:background .12s,transform .12s,box-shadow .12s}
    .wb-nono-cell.group-end-x{border-right:2px solid var(--wb-border)}
    .wb-nono-cell.group-end-y{border-bottom:2px solid var(--wb-border)}
    .wb-nono-cell.filled{background:var(--wb-accent);box-shadow:inset 0 0 0 2px color-mix(in srgb,var(--wb-accent) 72%,#000 28%)}
    .wb-nono-cell.filled::before{content:'';position:absolute;inset:20%;border-radius:3px;background:color-mix(in srgb,var(--wb-accent) 68%,#fff 32%);opacity:.48}
    .wb-nono-cell.locked{background:color-mix(in srgb,var(--wb-gold) 68%,var(--wb-accent) 32%)!important;box-shadow:inset 0 0 0 3px var(--wb-gold),0 0 10px color-mix(in srgb,var(--wb-gold) 72%,transparent);cursor:not-allowed;opacity:1}
    .wb-nono-cell.locked::after{content:'🔒';position:absolute;right:2px;bottom:1px;font-size:9px;line-height:1}
    .wb-nono-cell.marked{display:grid;place-items:center;background:color-mix(in srgb,var(--wb-panel) 78%,var(--wb-text) 22%);color:var(--wb-text);font:900 clamp(14px,6cqw,32px)/1 system-ui,sans-serif}
    .wb-nono-cell:active{transform:scale(.92)}
    .wb-nono-cell:focus-visible{z-index:1;outline:3px solid var(--wb-gold);outline-offset:-3px}
    .wb-nono-cell.line-hot{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--wb-gold) 70%,transparent)}
    .wb-nono-legend{display:flex;justify-content:center;gap:10px;flex-wrap:wrap;font-size:11px;color:var(--wb-muted)}
    .wb-nono-legend b{display:inline-flex;align-items:center;gap:4px;font-weight:700}.wb-nono-legend i{display:inline-block;width:13px;height:13px;border:1px solid var(--wb-border);background:var(--wb-accent)}.wb-nono-legend i.x{position:relative;background:var(--wb-panel)}.wb-nono-legend i.x::before,.wb-nono-legend i.x::after{content:'';position:absolute;left:2px;right:2px;top:5px;height:1px;background:var(--wb-muted);transform:rotate(45deg)}.wb-nono-legend i.x::after{transform:rotate(-45deg)}
    @media (hover:none){.wb-nono-legend b.wb-nono-mouse-only{display:none}}
    @media(max-width:560px){
      .wb-nono-shell{gap:4px;padding:1px 0}.wb-nono-stats{gap:4px}.wb-nono-stat{min-height:34px;padding:2px}.wb-nono-stat span{font-size:9px}.wb-nono-stat b{font-size:12px}.wb-nono-legend{gap:7px}
    }
  `;
  doc.head.appendChild(style);
}

export function createNonogramGame(state, env) {
  const doc = env.document;
  const win = env.window;
  const root = env.root;
  ensureStyles(doc);

  const difficultyId = ['easy', 'medium', 'hard'].includes(state?.difficulty || state?.choice)
    ? (state.difficulty || state.choice) : 'easy';
  const difficulty = DIFFICULTY[difficultyId];
  const size = difficulty.size;
  const savedSolution = normaliseSolution(state?.solution, size);
  const saved = savedSolution ? state : null;
  const solution = savedSolution || randomSolution(size);
  const answer = solution.flat();
  const { rowClues, colClues } = puzzleClues(solution);
  const clueDepth = Math.max(...[...rowClues, ...colClues].map(clue => clue.length));
  const totalFilled = answer.reduce((sum, value) => sum + value, 0);
  const puzzleIndex = Number.isFinite(saved?.puzzleIndex) ? saved.puzzleIndex : Date.now();
  const cells = Array.isArray(saved?.cells) && saved.cells.length === answer.length
    ? Array.from(saved.cells, value => clamp(Math.floor(Number(value) || 0), 0, 2))
    : Array(answer.length).fill(0);
  const lockedCells = new Set();
  for (const value of Array.isArray(saved?.lockedCells) ? saved.lockedCells : []) {
    if (typeof value !== 'number' && (typeof value !== 'string' || !value.trim())) continue;
    const index = Number(value);
    if (!Number.isInteger(index) || index < 0 || index >= answer.length || lockedCells.has(index)) continue;
    if (answer[index] === 1 && lockedCells.size < MAX_HINTS) {
      lockedCells.add(index);
      cells[index] = 1;
    } else if (answer[index] === 0 && cells[index] === 1) {
      cells[index] = 0;
    }
  }
  let score = Math.max(0, Number(saved?.score) || 0);
  let marks = Math.max(0, Number(saved?.marks) || 0);
  let elapsedMs = Math.max(0, Number(saved?.elapsedMs) || 0);
  let over = !!saved?.over;
  let markMode = false;
  let destroyed = false;
  let timer = null;
  let lastTick = 0;
  root.innerHTML = '<div class="wb-nono-shell">'
    + '<div class="wb-nono-stats"><div class="wb-nono-stat"><span>分数</span><b id="wb-nono-score">0</b></div><div class="wb-nono-stat"><span>填黑</span><b id="wb-nono-filled">0/' + totalFilled + '</b></div><div class="wb-nono-stat"><span>用时</span><b id="wb-nono-time">0:00</b></div></div>'
    + '<div class="wb-nono-board"><div class="wb-nono-puzzle" style="--n:' + size + ';--runs:' + clueDepth + '"><div class="wb-nono-corner"></div><div class="wb-nono-col-clues" id="wb-nono-col-clues"></div><div class="wb-nono-row-clues" id="wb-nono-row-clues"></div><div class="wb-nono-cells" id="wb-nono-cells"></div></div></div>'
    + '<div class="wb-nono-legend"><b id="wb-nono-mode" role="status">点格子填黑</b><b class="wb-nono-mouse-only"><i class="x"></i>右键标 ×</b></div>'
    + '<div class="wb-nono-actions"><button type="button" class="wb-btn" id="wb-nono-mark" aria-label="× 标记" aria-pressed="false">× 标记</button><button type="button" class="wb-btn" id="wb-nono-hint"></button></div>'
    + '</div>';

  const q = selector => root.querySelector(selector);
  const hintButton = q('#wb-nono-hint');
  const markButton = q('#wb-nono-mark');
  const modeStatus = q('#wb-nono-mode');
  const cellGrid = q('#wb-nono-cells');
  q('#wb-nono-row-clues').innerHTML = rowClues.map(clue => '<div class="wb-nono-row-clue">' + clueText(clue) + '</div>').join('');
  q('#wb-nono-col-clues').innerHTML = colClues.map(clue => '<div class="wb-nono-col-clue">' + clueText(clue) + '</div>').join('');
  cellGrid.innerHTML = cells.map((_, index) => {
    const row = Math.floor(index / size) + 1;
    const column = index % size + 1;
    const groupX = column % 5 === 0 || column === size ? ' group-end-x' : '';
    const groupY = row % 5 === 0 || row === size ? ' group-end-y' : '';
    return '<button type="button" class="wb-nono-cell' + groupX + groupY + '" data-index="' + index
      + '" aria-label="第' + row + '行第' + column + '列"></button>';
  }).join('');
  const cellButtons = Array.from(cellGrid.children);
  const rowLabels = Array.from(q('#wb-nono-row-clues').children);
  const colLabels = Array.from(q('#wb-nono-col-clues').children);

  function formatTime(ms) {
    const seconds = Math.floor(Math.max(0, ms) / 1000);
    return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  }

  function currentElapsed() {
    return elapsedMs + (lastTick && !env.isPaused() && !over ? Date.now() - lastTick : 0);
  }

  function filledCount() {
    return cells.reduce((sum, value) => sum + (value === 1 ? 1 : 0), 0);
  }

  function lineMatchesClue(line, clue) {
    const actual = runs(line.map(value => value === 1 ? 1 : 0));
    return actual.length === clue.length && actual.every((value, index) => value === clue[index]);
  }

  function rowSatisfied(row) {
    return lineMatchesClue(cells.slice(row * size, row * size + size), rowClues[row]);
  }

  function colSatisfied(column) {
    return lineMatchesClue(Array.from({length:size}, (_, row) => cells[row * size + column]), colClues[column]);
  }

  function isSolved() {
    // The new generator proves uniqueness. Older saves can have multiple
    // solutions, so accept any matching board that respects its locked hints.
    return rowClues.every((clue, row) => rowSatisfied(row)) && colClues.every((clue, column) => colSatisfied(column));
  }

  function updateScoreDisplay() {
    const elapsedSeconds = Math.floor(currentElapsed() / 1000);
    const progress = totalFilled ? Math.min(1, filledCount() / totalFilled) : 0;
    const liveScore = over ? score : Math.max(0, Math.round(difficulty.base * progress * difficulty.multiplier) - lockedCells.size);
    q('#wb-nono-score').textContent = String(liveScore);
    const toolbarScore = doc.querySelector('#wb-score');
    if (toolbarScore) toolbarScore.textContent = '本局：' + liveScore;
    q('#wb-nono-filled').textContent = filledCount() + '/' + totalFilled;
    q('#wb-nono-time').textContent = formatTime(elapsedSeconds * 1000);
  }

  function stateData() {
    return {
      choice:difficultyId,
      difficulty:difficultyId,
      size,
      puzzleIndex,
      solution,
      cells:cells.slice(),
      score,
      marks,
      hintsUsed:lockedCells.size,
      lockedCells:Array.from(lockedCells),
      elapsedMs:Math.round(currentElapsed()),
      over,
    };
  }

  function save(force) {
    if (!destroyed && !over) env.save(stateData(), force);
  }

  function renderCells() {
    rowLabels.forEach((clue, row) => clue.classList.toggle('satisfied', rowSatisfied(row)));
    colLabels.forEach((clue, column) => clue.classList.toggle('satisfied', colSatisfied(column)));
    cellButtons.forEach((button, index) => {
      const value = cells[index];
      const locked = lockedCells.has(index);
      button.classList.toggle('filled', value === 1);
      button.classList.toggle('marked', value === 2);
      const label = value === 2 ? '×' : '';
      if (button.textContent !== label) button.textContent = label;
      button.classList.toggle('locked', locked);
      button.setAttribute('aria-pressed', String(value !== 0));
      button.setAttribute('aria-label', '第' + (Math.floor(index / size) + 1) + '行第' + (index % size + 1) + '列，' + (value === 2 ? '已标记' : value === 1 ? '已填黑' : '空白'));
      button.disabled = locked;
    });
    hintButton.textContent = '提示（剩余' + (MAX_HINTS - lockedCells.size) + '次）';
    hintButton.disabled = over || lockedCells.size >= MAX_HINTS;
    markButton.disabled = over || env.isPaused();
    updateScoreDisplay();
  }

  function finish(completed) {
    if (over || destroyed) return;
    elapsedMs = Math.round(currentElapsed());
    over = true;
    lastTick = 0;
    if (timer) { win.clearInterval(timer); timer = null; }
    const elapsedSeconds = elapsedMs / 1000;
    const timeBonus = Math.max(0, Math.round((difficulty.limit - elapsedSeconds) * (difficultyId === 'easy' ? 2 : difficultyId === 'medium' ? 3 : 4)));
    score = completed ? Math.max(0, Math.round((difficulty.base + timeBonus) * difficulty.multiplier) - lockedCells.size) : 0;
    const details = { difficulty:difficulty.title, size, elapsedMs, filled:filledCount(), totalFilled, marks, hintsUsed:lockedCells.size, lockedCells:Array.from(lockedCells), score, completed };
    updateScoreDisplay();
    hintButton.disabled = true;
    markButton.disabled = true;
    env.setScore(score);
    env.speak('complete');
    env.finish('数织完成', '本局分数：' + score + '分（' + difficulty.title + '），填黑' + filledCount() + '/' + totalFilled + '，用时' + formatTime(elapsedMs), null, { score, difficulty:difficulty.title, details, completed });
  }

  function handleCell(index, mode) {
    if (destroyed || over || env.isPaused()) return;
    if (lockedCells.has(index)) return;
    const previous = cells[index];
    if (mode === 'mark') {
      cells[index] = previous === 2 ? 0 : 2;
      if (cells[index] === 2) marks++;
      if (cells[index] === 2 && marks % 3 === 0) env.speak('mark');
    } else {
      cells[index] = previous === 1 ? 0 : 1;
      if (cells[index] === 1 && filledCount() % 3 === 0) env.speak('fill');
    }
    renderCells();
    if (isSolved()) finish(true);
    else save();
  }

  function useHint() {
    if (destroyed || over || env.isPaused()) return;
    if (lockedCells.size >= MAX_HINTS) return;
    const index = answer.findIndex((value, candidate) => value === 1 && cells[candidate] !== 1);
    if (index < 0) { env.toast?.('答案中的黑格都已填上，请检查多涂的格子'); return; }
    lockedCells.add(index);
    cells[index] = 1;
    renderCells();
    if (isSolved()) finish(true);
    else save(true);
  }

  function tick() {
    if (destroyed || over || env.isPaused()) return;
    const now = Date.now();
    if (!lastTick) lastTick = now;
    updateScoreDisplay();
  }

  cellGrid.addEventListener('click', event => {
    const button = event.target.closest('.wb-nono-cell');
    if (button) handleCell(Number(button.dataset.index), markMode ? 'mark' : 'fill');
  });
  cellGrid.addEventListener('contextmenu', event => {
    const button = event.target.closest('.wb-nono-cell');
    if (!button) return;
    event.preventDefault();
    handleCell(Number(button.dataset.index), 'mark');
  });
  cellGrid.addEventListener('pointerover', event => {
    const button = event.target.closest('.wb-nono-cell');
    if (event.pointerType !== 'mouse' || !button) return;
    const index = Number(button.dataset.index);
    cellButtons.forEach((cell, candidate) => cell.classList.toggle('line-hot',
      Math.floor(candidate / size) === Math.floor(index / size) || candidate % size === index % size));
  });
  cellGrid.addEventListener('pointerleave', () => {
    cellButtons.forEach(cell => cell.classList.remove('line-hot'));
  });
  markButton.addEventListener('click', () => {
    if (destroyed || over || env.isPaused()) return;
    markMode = !markMode;
    markButton.setAttribute('aria-pressed', String(markMode));
    markButton.classList.toggle('primary', markMode);
    markButton.textContent = markMode ? '× 标记中' : '× 标记';
    modeStatus.textContent = markMode ? '点格子标 ×，再点取消' : '点格子填黑';
  });
  hintButton.addEventListener('click', useHint);

  function startTimer() {
    if (!timer && !over && !destroyed && !env.isPaused()) {
      lastTick = Date.now();
      timer = win.setInterval(tick, 500);
    }
  }
  function pause() {
    if (timer) { elapsedMs = Math.round(currentElapsed()); win.clearInterval(timer); timer = null; }
    lastTick = 0;
    markButton.disabled = true;
    save(true);
  }
  function resume() {
    markButton.disabled = over || env.isPaused();
    startTimer();
  }
  function destroy() {
    if (destroyed) return;
    pause();
    destroyed = true;
    if (timer) win.clearInterval(timer);
  }

  renderCells();
  if (!over && isSolved()) {
    queueMicrotask(() => finish(true));
  } else if (!over) {
    startTimer();
    save(true);
  }
  return { destroy, pause, resume, save:() => save(true), getState:stateData };
}
