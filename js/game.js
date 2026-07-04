(function () {
    "use strict";

    var SIZE = 4;
    var grid = [];
    var score = 0;
    var bestScore = parseInt(localStorage.getItem("best2048") || "0", 10);
    var won = false;
    var over = false;
    var keepPlaying = false;

    var scoreEl = document.getElementById("score");
    var bestEl = document.getElementById("best-score");
    var tileContainer = document.getElementById("tile-container");
    var messageEl = document.getElementById("game-message");
    var messageText = document.getElementById("message-text");
    var retryBtn = document.getElementById("retry-btn");
    var continueBtn = document.getElementById("continue-btn");
    var newGameBtn = document.getElementById("new-game-btn");

    function init() {
        grid = [];
        score = 0;
        won = false;
        over = false;
        keepPlaying = false;
        for (var r = 0; r < SIZE; r++) {
            grid[r] = [];
            for (var c = 0; c < SIZE; c++) {
                grid[r][c] = 0;
            }
        }
        addRandomTile();
        addRandomTile();
        hideMessage();
        render();
    }

    function emptyCells() {
        var cells = [];
        for (var r = 0; r < SIZE; r++) {
            for (var c = 0; c < SIZE; c++) {
                if (grid[r][c] === 0) cells.push({ r: r, c: c });
            }
        }
        return cells;
    }

    function addRandomTile() {
        var available = emptyCells();
        if (available.length === 0) return;
        var cell = available[Math.floor(Math.random() * available.length)];
        grid[cell.r][cell.c] = Math.random() < 0.9 ? 2 : 4;
    }

    function slide(row) {
        var filtered = row.filter(function (v) { return v !== 0; });
        var merged = [];
        var scoreGain = 0;
        for (var i = 0; i < filtered.length; i++) {
            if (i + 1 < filtered.length && filtered[i] === filtered[i + 1]) {
                var val = filtered[i] * 2;
                merged.push(val);
                scoreGain += val;
                i++;
            } else {
                merged.push(filtered[i]);
            }
        }
        while (merged.length < SIZE) merged.push(0);
        return { row: merged, score: scoreGain };
    }

    function move(direction) {
        if (over && !keepPlaying) return false;

        var moved = false;
        var totalGain = 0;

        for (var i = 0; i < SIZE; i++) {
            var line = [];
            for (var j = 0; j < SIZE; j++) {
                switch (direction) {
                    case "left": line.push(grid[i][j]); break;
                    case "right": line.push(grid[i][SIZE - 1 - j]); break;
                    case "up": line.push(grid[j][i]); break;
                    case "down": line.push(grid[SIZE - 1 - j][i]); break;
                }
            }
            var result = slide(line);
            totalGain += result.score;
            for (var j = 0; j < SIZE; j++) {
                var val = result.row[j];
                var prev;
                switch (direction) {
                    case "left": prev = grid[i][j]; grid[i][j] = val; break;
                    case "right": prev = grid[i][SIZE - 1 - j]; grid[i][SIZE - 1 - j] = val; break;
                    case "up": prev = grid[j][i]; grid[j][i] = val; break;
                    case "down": prev = grid[SIZE - 1 - j][i]; grid[SIZE - 1 - j][i] = val; break;
                }
                if (prev !== val) moved = true;
            }
        }

        if (moved) {
            score += totalGain;
            if (score > bestScore) {
                bestScore = score;
                localStorage.setItem("best2048", String(bestScore));
            }
            addRandomTile();
            render();
            checkState();
        }

        return moved;
    }

    function canMove() {
        for (var r = 0; r < SIZE; r++) {
            for (var c = 0; c < SIZE; c++) {
                if (grid[r][c] === 0) return true;
                if (c + 1 < SIZE && grid[r][c] === grid[r][c + 1]) return true;
                if (r + 1 < SIZE && grid[r][c] === grid[r + 1][c]) return true;
            }
        }
        return false;
    }

    function checkState() {
        if (!keepPlaying) {
            for (var r = 0; r < SIZE; r++) {
                for (var c = 0; c < SIZE; c++) {
                    if (grid[r][c] === 2048) {
                        won = true;
                        showMessage("你赢了！", true);
                        return;
                    }
                }
            }
        }
        if (!canMove()) {
            over = true;
            showMessage("游戏结束", false);
        }
    }

    function showMessage(text, canContinue) {
        messageText.textContent = text;
        continueBtn.style.display = canContinue ? "inline-block" : "none";
        messageEl.classList.add("active");
    }

    function hideMessage() {
        messageEl.classList.remove("active");
    }

    function render() {
        scoreEl.textContent = score;
        bestEl.textContent = bestScore;
        tileContainer.innerHTML = "";

        var containerWidth = tileContainer.clientWidth;
        var padding = containerWidth * 0.02;
        var gap = containerWidth * 0.02;
        var cellSize = (containerWidth - padding * 2 - gap * (SIZE - 1)) / SIZE;

        for (var r = 0; r < SIZE; r++) {
            for (var c = 0; c < SIZE; c++) {
                var val = grid[r][c];
                if (val === 0) continue;
                var tile = document.createElement("div");
                var cls = val <= 2048 ? "tile-" + val : "tile-super";
                tile.className = "tile " + cls;
                tile.textContent = val;

                var left = padding + c * (cellSize + gap);
                var top = padding + r * (cellSize + gap);
                tile.style.left = left + "px";
                tile.style.top = top + "px";
                tile.style.width = cellSize + "px";
                tile.style.height = cellSize + "px";

                var fontSize = cellSize * 0.45;
                if (val >= 1000) fontSize = cellSize * 0.35;
                if (val >= 10000) fontSize = cellSize * 0.28;
                tile.style.fontSize = fontSize + "px";

                tileContainer.appendChild(tile);
            }
        }
    }

    // Keyboard input
    document.addEventListener("keydown", function (e) {
        var map = {
            ArrowLeft: "left", ArrowRight: "right",
            ArrowUp: "up", ArrowDown: "down"
        };
        if (map[e.key]) {
            e.preventDefault();
            move(map[e.key]);
        }
    });

    // Touch/swipe input
    var touchStartX = 0;
    var touchStartY = 0;
    var touchActive = false;

    document.addEventListener("touchstart", function (e) {
        if (e.touches.length === 1) {
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
            touchActive = true;
        }
    }, { passive: true });

    document.addEventListener("touchmove", function (e) {
        if (touchActive) e.preventDefault();
    }, { passive: false });

    document.addEventListener("touchend", function (e) {
        if (!touchActive) return;
        touchActive = false;
        var dx = e.changedTouches[0].clientX - touchStartX;
        var dy = e.changedTouches[0].clientY - touchStartY;
        var absDx = Math.abs(dx);
        var absDy = Math.abs(dy);
        var threshold = 30;

        if (Math.max(absDx, absDy) < threshold) return;

        if (absDx > absDy) {
            move(dx > 0 ? "right" : "left");
        } else {
            move(dy > 0 ? "down" : "up");
        }
    });

    // Buttons
    newGameBtn.addEventListener("click", init);
    retryBtn.addEventListener("click", init);
    continueBtn.addEventListener("click", function () {
        keepPlaying = true;
        hideMessage();
    });

    // Handle resize
    window.addEventListener("resize", render);

    // Start
    bestEl.textContent = bestScore;
    init();
})();
