const STORAGE_KEY = "openchess_state_v1";

const boardEl = document.getElementById("board");
const statusEl = document.getElementById("status");
const linkInfoEl = document.getElementById("link-info");
const coachTextEl = document.getElementById("coach-text");
const themeSelect = document.getElementById("theme-select");

const pieces = {
    r: "\u265C",
    n: "\u265E",
    b: "\u265D",
    q: "\u265B",
    k: "\u265A",
    p: "\u265F",
    R: "\u2656",
    N: "\u2658",
    B: "\u2657",
    Q: "\u2655",
    K: "\u2654",
    P: "\u2659"
};

const startBoard = [
    ["r", "n", "b", "q", "k", "b", "n", "r"],
["p", "p", "p", "p", "p", "p", "p", "p"],
["", "", "", "", "", "", "", ""],
["", "", "", "", "", "", "", ""],
["", "", "", "", "", "", "", ""],
["", "", "", "", "", "", "", ""],
["P", "P", "P", "P", "P", "P", "P", "P"],
["R", "N", "B", "Q", "K", "B", "N", "R"]
];

const tips = [
    "Control the center squares early to give your pieces more mobility.",
"Bring out knights and bishops before moving your queen into danger.",
"Castle early to protect your king and connect your rooks.",
"Avoid moving the same piece repeatedly in the opening without a clear plan."
];

let board = [];
let selected = null;
let turn = "white";
let mode = "local";
let tipIndex = 0;

function copyStartBoard() {
    return startBoard.map(row => [...row]);
}

function isWhite(piece) {
    return piece !== "" && piece === piece.toUpperCase();
}

function saveState() {
    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({
                board,
                turn,
                mode,
                statusText: statusEl.textContent,
                linkInfoText: linkInfoEl.textContent
            })
        );
    } catch (_) {}
}

function loadState() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return false;
        const saved = JSON.parse(raw);
        if (!Array.isArray(saved.board) || saved.board.length !== 8) return false;
        board = saved.board;
        turn = saved.turn === "black" ? "black" : "white";
        mode = saved.mode || "local";
        if (saved.statusText) statusEl.textContent = saved.statusText;
        if (saved.linkInfoText) linkInfoEl.textContent = saved.linkInfoText;
        return true;
    } catch (_) {
        return false;
    }
}

function drawBoard() {
    boardEl.innerHTML = "";
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const sq = document.createElement("div");
            const light = (r + c) % 2 === 0;
            const piece = board[r][c];
            sq.className = `square ${light ? "light" : "dark"}`;
            if (piece) {
                sq.classList.add(isWhite(piece) ? "piece-white" : "piece-black");
            }
            if (selected && selected.r === r && selected.c === c) {
                sq.classList.add("selected");
            }
            sq.textContent = pieces[piece] || "";
            sq.addEventListener("click", () => onSquareClick(r, c));
            boardEl.appendChild(sq);
        }
    }
}

function onSquareClick(r, c) {
    const clicked = board[r][c];

    if (selected) {
        if (selected.r === r && selected.c === c) {
            selected = null;
            drawBoard();
            return;
        }

        const moving = board[selected.r][selected.c];
        if (clicked !== "" && isWhite(moving) === isWhite(clicked)) {
            selected = { r, c };
            drawBoard();
            return;
        }

        board[r][c] = moving;
        board[selected.r][selected.c] = "";
        selected = null;
        turn = turn === "white" ? "black" : "white";
        statusEl.textContent = `${turn === "white" ? "White" : "Black"} to move`;
        drawBoard();
        saveState();

        if (mode === "bot" && turn === "black") {
            setTimeout(botMove, 400);
        }
        return;
    }

    if (!clicked) return;
    if ((turn === "white" && !isWhite(clicked)) || (turn === "black" && isWhite(clicked))) {
        return;
    }

    selected = { r, c };
    drawBoard();
}

function botMove() {
    const blackSquares = [];
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            if (board[r][c] && !isWhite(board[r][c])) {
                blackSquares.push({ r, c });
            }
        }
    }

    for (const sq of blackSquares) {
        const nextR = sq.r + 1;
        if (nextR < 8 && (!board[nextR][sq.c] || isWhite(board[nextR][sq.c]))) {
            board[nextR][sq.c] = board[sq.r][sq.c];
            board[sq.r][sq.c] = "";
            break;
        }
    }

    turn = "white";
    statusEl.textContent = "White to move";
    drawBoard();
    saveState();
}

function resetBoard(newMode = mode) {
    board = copyStartBoard();
    selected = null;
    turn = "white";
    mode = newMode;
    statusEl.textContent = mode === "bot" ? "White to move vs Bot" : "White to move";
    drawBoard();
    saveState();
}

document.getElementById("play-btn").addEventListener("click", () => {
    resetBoard("online");
    statusEl.textContent = "Online mode ready (connect database for live matches)";
    saveState();
});

document.getElementById("challenge-btn").addEventListener("click", () => {
    const code = Math.random().toString(36).slice(2, 9);
    const url = `${window.location.origin}${window.location.pathname}?game=${code}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    linkInfoEl.textContent = `Invite link: ${url}`;
    statusEl.textContent = "Share invite link with a friend";
    saveState();
});

document.getElementById("bot-btn").addEventListener("click", () => {
    resetBoard("bot");
    linkInfoEl.textContent = "Playing against Bot";
    saveState();
});

document.getElementById("reset-btn").addEventListener("click", () => {
    resetBoard("local");
    linkInfoEl.textContent = "";
    saveState();
});

document.getElementById("tip-btn").addEventListener("click", () => {
    tipIndex = (tipIndex + 1) % tips.length;
    coachTextEl.textContent = tips[tipIndex];
});

themeSelect.addEventListener("change", (e) => {
    document.body.setAttribute("data-theme", e.target.value);
});

const restored = loadState();
if (!restored) {
    resetBoard("local");
} else {
    drawBoard();
}

const params = new URLSearchParams(window.location.search);
if (params.has("game")) {
    linkInfoEl.textContent = `Joined game: ${params.get("game")}`;
    saveState();
}
