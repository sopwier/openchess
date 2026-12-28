const boardEl = document.getElementById("chessboard");
const statusBar = document.getElementById("status-bar");
const inviteFeedback = document.getElementById("invite-feedback");
const coachTipEl = document.getElementById("coach-tip");
const themeSelect = document.getElementById("theme-select");

const pieceSymbols = {
    r: "\u265C", n: "\u265E", b: "\u265D", q: "\u265B", k: "\u265A", p: "\u265F",
    R: "\u2656", N: "\u2658", B: "\u2657", Q: "\u2655", K: "\u2654", P: "\u2659"
};

const initialBoard = [
    ["r", "n", "b", "q", "k", "b", "n", "r"],
["p", "p", "p", "p", "p", "p", "p", "p"],
["", "", "", "", "", "", "", ""],
["", "", "", "", "", "", "", ""],
["", "", "", "", "", "", "", ""],
["", "", "", "", "", "", "", ""],
["P", "P", "P", "P", "P", "P", "P", "P"],
["R", "N", "B", "Q", "K", "B", "N", "R"]
];

const coachTips = [
    "Control the center squares (e4, d4, e5, d5) early in the game to give your pieces more space.",
    "Develop your knights and bishops before moving the queen out too early.",
"Castle early to keep your king safe and connect your rooks.",
"Avoid moving the same piece multiple times in the opening unless there is a clear threat.",
"Always check if your opponent's last move created a threat before making your own move."
];

let board = [];
let selectedSquare = null;
let turn = "white";
let mode = "local";
let tipIndex = 0;

function cloneInitialBoard() {
    return initialBoard.map(row => [...row]);
}

function isWhitePiece(piece) {
    return piece !== "" && piece === piece.toUpperCase();
}

function renderBoard() {
    boardEl.innerHTML = "";
    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            const square = document.createElement("div");
            const isLight = (row + col) % 2 === 0;
            square.className = `square ${isLight ? "light" : "dark"}`;

            if (selectedSquare && selectedSquare.row === row && selectedSquare.col === col) {
                square.classList.add("selected");
            }

            const piece = board[row][col];
            square.textContent = pieceSymbols[piece] || "";
            square.addEventListener("click", () => handleSquareClick(row, col));
            boardEl.appendChild(square);
        }
    }
}

function handleSquareClick(row, col) {
    const clickedPiece = board[row][col];

    if (selectedSquare) {
        if (selectedSquare.row === row && selectedSquare.col === col) {
            selectedSquare = null;
            renderBoard();
            return;
        }

        const movingPiece = board[selectedSquare.row][selectedSquare.col];
        const targetSameColor =
        clickedPiece !== "" && isWhitePiece(movingPiece) === isWhitePiece(clickedPiece);

        if (targetSameColor) {
            selectedSquare = { row, col };
            renderBoard();
            return;
        }

        // Move piece
        board[row][col] = movingPiece;
        board[selectedSquare.row][selectedSquare.col] = "";
        selectedSquare = null;
        turn = turn === "white" ? "black" : "white";
        statusBar.textContent = `${turn === "white" ? "White" : "Black"} to move`;
        renderBoard();

        if (mode === "bot" && turn === "black") {
            setTimeout(makeRandomBotMove, 450);
        }
        return;
    }

    if (clickedPiece === "") return;
    const pieceIsWhite = isWhitePiece(clickedPiece);
    if ((turn === "white" && !pieceIsWhite) || (turn === "black" && pieceIsWhite)) return;

    selectedSquare = { row, col };
    renderBoard();
}

function makeRandomBotMove() {
    const blackPieces = [];
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            if (board[r][c] !== "" && !isWhitePiece(board[r][c])) {
                blackPieces.push({ r, c });
            }
        }
    }
    if (blackPieces.length === 0) return;

    const pick = blackPieces[Math.floor(Math.random() * blackPieces.length)];
    const targetRow = Math.min(7, pick.r + 1);
    if (board[targetRow][pick.c] === "" || isWhitePiece(board[targetRow][pick.c])) {
        board[targetRow][pick.c] = board[pick.r][pick.c];
        board[pick.r][pick.c] = "";
        turn = "white";
        statusBar.textContent = "White to move (Bot moved)";
        renderBoard();
    } else {
        turn = "white";
        statusBar.textContent = "White to move";
    }
}

function resetGame(newMode = mode) {
    board = cloneInitialBoard();
    selectedSquare = null;
    turn = "white";
    mode = newMode;
    statusBar.textContent = mode === "bot" ? "White to move vs Bot" : "White to move";
    renderBoard();
}

// Button handlers
document.getElementById("btn-play").addEventListener("click", () => {
    resetGame("online");
    statusBar.textContent = "Searching for an opponent (connect Firebase/Supabase to match online)";
});

document.getElementById("btn-bot").addEventListener("click", () => {
    resetGame("bot");
    inviteFeedback.textContent = "Bot mode active. Make your move as White.";
});

document.getElementById("btn-challenge").addEventListener("click", () => {
    const gameId = Math.random().toString(36).slice(2, 10);
    const inviteUrl = `${window.location.origin}${window.location.pathname}?game=${gameId}`;
    navigator.clipboard?.writeText(inviteUrl).catch(() => {});
    inviteFeedback.textContent = `Invite link created: ${inviteUrl}`;
    statusBar.textContent = "Waiting for friend to join via invite link";
});

document.getElementById("btn-reset").addEventListener("click", () => {
    resetGame("local");
    inviteFeedback.textContent = "";
});

document.getElementById("btn-next-tip").addEventListener("click", () => {
    tipIndex = (tipIndex + 1) % coachTips.length;
    coachTipEl.textContent = coachTips[tipIndex];
});

themeSelect.addEventListener("change", (e) => {
    document.body.setAttribute("data-theme", e.target.value);
});

// Check for URL invite parameter on load
const params = new URLSearchParams(window.location.search);
if (params.has("game")) {
    statusBar.textContent = "Joined friend's game link";
    inviteFeedback.textContent = `Game ID: ${params.get("game")}`;
}

resetGame("local");
