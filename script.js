(() => {
  "use strict";

  const boardEl = document.getElementById("board");
  const movesEl = document.getElementById("moves");
  const timeEl = document.getElementById("time");
  const sizeSelect = document.getElementById("size");
  const shuffleBtn = document.getElementById("shuffle");
  const winOverlay = document.getElementById("win");
  const winStats = document.getElementById("win-stats");
  const playAgainBtn = document.getElementById("play-again");

  const GAP_RATIO = 10; // matches --gap in px, used for layout math

  let size = 4;
  let tiles = []; // value at each board index; 0 = empty
  let tileEls = new Map(); // value -> element
  let moves = 0;
  let timerId = null;
  let seconds = 0;
  let started = false;
  let solved = false;

  // ---- layout helpers ---------------------------------------------------

  function tileMetrics() {
    const inner = boardEl.clientWidth - GAP_RATIO * 2;
    const cell = (inner - GAP_RATIO * (size - 1)) / size;
    return { cell, step: cell + GAP_RATIO };
  }

  function positionTile(el, index) {
    const { cell, step } = tileMetrics();
    const row = Math.floor(index / size);
    const col = index % size;
    el.style.width = cell + "px";
    el.style.height = cell + "px";
    el.style.left = GAP_RATIO + col * step + "px";
    el.style.top = GAP_RATIO + row * step + "px";
    el.style.fontSize = Math.max(16, cell * 0.38) + "px";
  }

  // ---- board setup ------------------------------------------------------

  function solvedBoard() {
    const arr = [];
    for (let i = 1; i < size * size; i++) arr.push(i);
    arr.push(0);
    return arr;
  }

  function buildTiles() {
    boardEl.innerHTML = "";
    tileEls.clear();
    for (let value = 1; value < size * size; value++) {
      const el = document.createElement("div");
      el.className = "tile";
      el.textContent = value;
      el.addEventListener("click", () => tryMoveValue(value));
      boardEl.appendChild(el);
      tileEls.set(value, el);
    }
  }

  function render() {
    tiles.forEach((value, index) => {
      if (value === 0) return;
      const el = tileEls.get(value);
      positionTile(el, index);
      el.classList.toggle("correct", value === index + 1);
    });
  }

  // ---- shuffling (guaranteed solvable) ----------------------------------

  function neighbors(index) {
    const row = Math.floor(index / size);
    const col = index % size;
    const result = [];
    if (row > 0) result.push(index - size);
    if (row < size - 1) result.push(index + size);
    if (col > 0) result.push(index - 1);
    if (col < size - 1) result.push(index + 1);
    return result;
  }

  function shuffle() {
    tiles = solvedBoard();
    let empty = tiles.indexOf(0);
    const count = size * size * size * 12;
    let last = -1;
    for (let i = 0; i < count; i++) {
      const options = neighbors(empty).filter((n) => n !== last);
      const pick = options[Math.floor(Math.random() * options.length)];
      [tiles[empty], tiles[pick]] = [tiles[pick], tiles[empty]];
      last = empty;
      empty = pick;
    }
    // Avoid handing back an already-solved board.
    if (isSolved()) shuffle();
  }

  // ---- moves ------------------------------------------------------------

  function tryMoveValue(value) {
    if (solved) return;
    const index = tiles.indexOf(value);
    const empty = tiles.indexOf(0);
    if (!neighbors(index).includes(empty)) return;
    [tiles[index], tiles[empty]] = [tiles[empty], tiles[index]];
    onMoveMade();
    render();
    if (isSolved()) handleWin();
  }

  // Slide the tile at offset (dRow, dCol) from the empty cell into it.
  // ArrowUp moves the tile below the gap up, etc.
  function moveByDirection(dRow, dCol) {
    const empty = tiles.indexOf(0);
    const row = Math.floor(empty / size);
    const col = empty % size;
    const targetRow = row + dRow;
    const targetCol = col + dCol;
    if (targetRow < 0 || targetRow >= size || targetCol < 0 || targetCol >= size)
      return;
    const target = targetRow * size + targetCol;
    tryMoveValue(tiles[target]);
  }

  function onMoveMade() {
    if (!started) startTimer();
    moves++;
    movesEl.textContent = moves;
  }

  function isSolved() {
    for (let i = 0; i < size * size - 1; i++) {
      if (tiles[i] !== i + 1) return false;
    }
    return true;
  }

  // ---- timer ------------------------------------------------------------

  function startTimer() {
    started = true;
    timerId = setInterval(() => {
      seconds++;
      timeEl.textContent = formatTime(seconds);
    }, 1000);
  }

  function stopTimer() {
    clearInterval(timerId);
    timerId = null;
  }

  function formatTime(total) {
    const m = String(Math.floor(total / 60)).padStart(2, "0");
    const s = String(total % 60).padStart(2, "0");
    return `${m}:${s}`;
  }

  // ---- win --------------------------------------------------------------

  function handleWin() {
    solved = true;
    stopTimer();
    winStats.textContent = `${moves} 手 / ${formatTime(seconds)} でクリア！`;
    winOverlay.classList.remove("hidden");
  }

  // ---- game lifecycle ---------------------------------------------------

  function newGame() {
    stopTimer();
    size = parseInt(sizeSelect.value, 10);
    moves = 0;
    seconds = 0;
    started = false;
    solved = false;
    movesEl.textContent = "0";
    timeEl.textContent = "00:00";
    winOverlay.classList.add("hidden");
    buildTiles();
    shuffle();
    render();
  }

  // ---- events -----------------------------------------------------------

  shuffleBtn.addEventListener("click", newGame);
  sizeSelect.addEventListener("change", newGame);
  playAgainBtn.addEventListener("click", newGame);

  document.addEventListener("keydown", (e) => {
    const map = {
      ArrowUp: [1, 0],
      ArrowDown: [-1, 0],
      ArrowLeft: [0, 1],
      ArrowRight: [0, -1],
    };
    if (map[e.key]) {
      e.preventDefault();
      moveByDirection(map[e.key][0], map[e.key][1]);
    }
  });

  window.addEventListener("resize", render);

  newGame();
})();
