
        // ================ GAME CONFIGURATION ================
        const CONFIG = {
            gridSize: 20,
            initialSpeed: 8,
            speedIncrease: 2,
            foodPerLevel: 10,
            scorePerFood: 10,
            maxLevels: 5
        };

        // ================ GAME STATE ================
        const state = {
            running: false,
            paused: false,
            score: 0,
            highScore: localStorage.getItem('snakeHighScore') || 0,
            level: 1,
            speed: CONFIG.initialSpeed,
            foodCollected: 0,
            direction: 'right',
            nextDirection: 'right',
            gameLoop: null,
            snake: [],
            food: {x: 0, y: 0},
            particles: [],
            gridCount: 0
        };

        // ================ LEVEL DATA ================
        const LEVELS = [
            {
                name: "Industrial",
                snakeColor: "#00adb5",
                foodColor: "#ff9f43",
                bgColor: "#111122",
                description: "Basic industrial level. Collect energy cells to advance."
            },
            {
                name: "Factory",
                snakeColor: "#00b894",
                foodColor: "#e17055",
                bgColor: "#112211",
                description: "Increased speed. Navigate through factory machinery."
            },
            {
                name: "Warehouse",
                snakeColor: "#6c5ce7",
                foodColor: "#00cec9",
                bgColor: "#221122",
                description: "Warehouse level. Even faster speed. Avoid obstacles."
            },
            {
                name: "Nuclear",
                snakeColor: "#fdcb6e",
                foodColor: "#00b894",
                bgColor: "#222211",
                description: "Nuclear plant. Maximum caution required. High speed."
            },
            {
                name: "Cyber",
                snakeColor: "#00cec9",
                foodColor: "#fd79a8",
                bgColor: "#112222",
                description: "Cyber level. Extreme speed. Digital industrial network."
            }
        ];

        // ================ DOM ELEMENTS ================
        const elements = {
            canvas: document.getElementById('game-canvas'),
            ctx: document.getElementById('game-canvas').getContext('2d'),
            score: document.getElementById('score'),
            highScore: document.getElementById('high-score'),
            level: document.getElementById('level'),
            speed: document.getElementById('speed'),
            levelColor: document.getElementById('level-color'),
            levelName: document.getElementById('level-name'),
            levelNumber: document.getElementById('level-number'),
            levelDescription: document.getElementById('level-description'),
            levelProgress: document.getElementById('level-progress'),
            startBtn: document.getElementById('start-btn'),
            pauseBtn: document.getElementById('pause-btn'),
            resetBtn: document.getElementById('reset-btn'),
            restartBtn: document.getElementById('restart-btn'),
            gameOverlay: document.getElementById('game-overlay'),
            overlayTitle: document.getElementById('overlay-title'),
            overlayMessage: document.getElementById('overlay-message'),
            finalScore: document.getElementById('final-score'),
            scoreStat: document.getElementById('score-stat'),
            highScoreStat: document.getElementById('high-score-stat'),
            levelStat: document.getElementById('level-stat'),
            speedStat: document.getElementById('speed-stat')
        };

        // ================ PARTICLE SYSTEM ================
        class Particle {
            constructor(x, y, color, velocity, size = 3, life = 1) {
                this.x = x;
                this.y = y;
                this.color = color;
                this.velocity = velocity;
                this.size = size;
                this.life = life;
                this.maxLife = life;
                this.gravity = 0.1;
                this.decay = 0.02;
            }

            update() {
                this.x += this.velocity.x;
                this.y += this.velocity.y;
                this.velocity.y += this.gravity;
                this.life -= this.decay;
                this.size *= 0.99;
            }

            draw(ctx) {
                ctx.save();
                ctx.globalAlpha = this.life / this.maxLife;
                ctx.fillStyle = this.color;
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }

            isDead() {
                return this.life <= 0;
            }
        }

        function createParticles(x, y, color, count = 15) {
            for (let i = 0; i < count; i++) {
                const angle = Math.random() * Math.PI * 2;
                const speed = 2 + Math.random() * 4;
                const velocity = {
                    x: Math.cos(angle) * speed,
                    y: Math.sin(angle) * speed
                };
                const size = 2 + Math.random() * 4;
                const life = 0.5 + Math.random() * 0.5;
                
                state.particles.push(new Particle(x, y, color, velocity, size, life));
            }
        }

        function createEatingParticles(x, y, color) {
            for (let i = 0; i < 8; i++) {
                const angle = (i / 8) * Math.PI * 2;
                const speed = 3;
                const velocity = {
                    x: Math.cos(angle) * speed,
                    y: Math.sin(angle) * speed
                };
                const size = 4;
                const life = 0.7;
                
                state.particles.push(new Particle(x, y, color, velocity, size, life));
            }
        }

        function updateParticles() {
            for (let i = state.particles.length - 1; i >= 0; i--) {
                state.particles[i].update();
                if (state.particles[i].isDead()) {
                    state.particles.splice(i, 1);
                }
            }
        }

        function drawParticles() {
            state.particles.forEach(particle => {
                particle.draw(elements.ctx);
            });
        }

        // ================ GAME INITIALIZATION ================
        function initGame() {
            // Set canvas dimensions
            const size = Math.min(600, window.innerWidth - 100);
            elements.canvas.width = size;
            elements.canvas.height = size;
            
            // Calculate grid count
            state.gridCount = size / CONFIG.gridSize;
            
            // Initialize snake
            state.snake = [
                {x: 5, y: 10},
                {x: 4, y: 10},
                {x: 3, y: 10}
            ];
            
            // Generate food
            generateFood();
            
            // Update UI
            updateHighScore();
            updateLevelInfo();
            updateUI();
            
            // Clear particles
            state.particles = [];
            
            // Draw initial state
            drawGame();
            
            // Setup event listeners
            setupEventListeners();
        }

        // ================ EVENT LISTENERS ================
        function setupEventListeners() {
            // Keyboard controls
            document.addEventListener('keydown', handleKeyPress);
            
            // Button controls
            elements.startBtn.addEventListener('click', startGame);
            elements.pauseBtn.addEventListener('click', togglePause);
            elements.resetBtn.addEventListener('click', resetGame);
            elements.restartBtn.addEventListener('click', restartGame);
            
            // Mobile controls
            elements.upBtn.addEventListener('click', () => changeDirection('up'));
            elements.downBtn.addEventListener('click', () => changeDirection('down'));
            elements.leftBtn.addEventListener('click', () => changeDirection('left'));
            elements.rightBtn.addEventListener('click', () => changeDirection('right'));
            
            // Touch controls
            setupTouchControls();
            
            // Window resize
            window.addEventListener('resize', handleResize);
        }

        function handleKeyPress(e) {
            if ([37, 38, 39, 40].includes(e.keyCode)) e.preventDefault();
            
            switch(e.key.toLowerCase()) {
                case 'arrowup':
                case 'w': changeDirection('up'); break;
                case 'arrowdown':
                case 's': changeDirection('down'); break;
                case 'arrowleft':
                case 'a': changeDirection('left'); break;
                case 'arrowright':
                case 'd': changeDirection('right'); break;
                case ' ': togglePause(); break;
                case 'r': resetGame(); break;
            }
        }

        function setupTouchControls() {
            let startX, startY;
            
            elements.canvas.addEventListener('touchstart', e => {
                startX = e.touches[0].clientX;
                startY = e.touches[0].clientY;
                e.preventDefault();
            });
            
            elements.canvas.addEventListener('touchmove', e => e.preventDefault());
            
            elements.canvas.addEventListener('touchend', e => {
                const endX = e.changedTouches[0].clientX;
                const endY = e.changedTouches[0].clientY;
                
                const dx = endX - startX;
                const dy = endY - startY;
                
                if (Math.abs(dx) > Math.abs(dy)) {
                    dx > 0 ? changeDirection('right') : changeDirection('left');
                } else {
                    dy > 0 ? changeDirection('down') : changeDirection('up');
                }
                
                e.preventDefault();
            });
        }

        function handleResize() {
            const size = Math.min(600, window.innerWidth - 100);
            elements.canvas.width = size;
            elements.canvas.height = size;
            state.gridCount = size / CONFIG.gridSize;
            drawGame();
        }

        // ================ GAME LOGIC ================
        function changeDirection(newDir) {
            if (
                (newDir === 'up' && state.direction !== 'down') ||
                (newDir === 'down' && state.direction !== 'up') ||
                (newDir === 'left' && state.direction !== 'right') ||
                (newDir === 'right' && state.direction !== 'left')
            ) {
                state.nextDirection = newDir;
                
                // Add particles on direction change
                const head = state.snake[0];
                const cellSize = elements.canvas.width / state.gridCount;
                const x = head.x * cellSize + cellSize / 2;
                const y = head.y * cellSize + cellSize / 2;
                const levelData = LEVELS[Math.min(state.level - 1, LEVELS.length - 1)];
                createParticles(x, y, levelData.snakeColor, 5);
            }
        }

        function startGame() {
            if (!state.running) {
                state.running = true;
                state.paused = false;
                elements.startBtn.disabled = true;
                elements.pauseBtn.innerHTML = '<i class="fas fa-pause"></i> PAUSE';
                
                state.gameLoop = setInterval(gameUpdate, 1000 / state.speed);
            }
        }

        function togglePause() {
            if (state.running) {
                state.paused = !state.paused;
                
                if (state.paused) {
                    clearInterval(state.gameLoop);
                    elements.pauseBtn.innerHTML = '<i class="fas fa-play"></i> RESUME';
                } else {
                    state.gameLoop = setInterval(gameUpdate, 1000 / state.speed);
                    elements.pauseBtn.innerHTML = '<i class="fas fa-pause"></i> PAUSE';
                }
            }
        }

        function resetGame() {
            clearInterval(state.gameLoop);
            state.running = false;
            state.paused = false;
            state.score = 0;
            state.level = 1;
            state.speed = CONFIG.initialSpeed;
            state.foodCollected = 0;
            state.direction = 'right';
            state.nextDirection = 'right';
            
            elements.startBtn.disabled = false;
            elements.pauseBtn.innerHTML = '<i class="fas fa-pause"></i> PAUSE';
            hideOverlay();
            
            initGame();
        }

        function restartGame() {
            resetGame();
            startGame();
        }

        function gameUpdate() {
            // Update direction
            state.direction = state.nextDirection;
            
            // Calculate new head position
            const head = {...state.snake[0]};
            
            switch(state.direction) {
                case 'up': head.y--; break;
                case 'down': head.y++; break;
                case 'left': head.x--; break;
                case 'right': head.x++; break;
            }
            
            // Check wall collision
            if (head.x < 0 || head.x >= state.gridCount || head.y < 0 || head.y >= state.gridCount) {
                gameOver();
                return;
            }
            
            // Check self collision
            if (state.snake.some(segment => segment.x === head.x && segment.y === head.y)) {
                gameOver();
                return;
            }
            
            // Add new head
            state.snake.unshift(head);
            
            // Check food collision
            if (head.x === state.food.x && head.y === state.food.y) {
                // Eating effect
                const cellSize = elements.canvas.width / state.gridCount;
                const foodX = state.food.x * cellSize + cellSize / 2;
                const foodY = state.food.y * cellSize + cellSize / 2;
                const levelData = LEVELS[Math.min(state.level - 1, LEVELS.length - 1)];
                createEatingParticles(foodX, foodY, levelData.foodColor);
                
                // Update score
                state.score += CONFIG.scorePerFood * state.level;
                state.foodCollected++;
                
                // Animate score update
                animateStat(elements.scoreStat);
                
                // Update high score
                if (state.score > state.highScore) {
                    state.highScore = state.score;
                    localStorage.setItem('snakeHighScore', state.highScore);
                    animateStat(elements.highScoreStat);
                }
                
                // Check level up
                if (state.foodCollected >= CONFIG.foodPerLevel) {
                    levelUp();
                }
                
                // Update UI
                updateUI();
                updateLevelProgress();
                
                // Generate new food with animation
                generateFood();
                createParticles(foodX, foodY, levelData.foodColor, 10);
            } else {
                // Remove tail if no food eaten
                state.snake.pop();
            }
            
            // Update particles
            updateParticles();
            
            // Draw updated game
            drawGame();
        }

        function generateFood() {
            do {
                state.food = {
                    x: Math.floor(Math.random() * state.gridCount),
                    y: Math.floor(Math.random() * state.gridCount)
                };
            } while (state.snake.some(segment => segment.x === state.food.x && segment.y === state.food.y));
        }

        function levelUp() {
            if (state.level < CONFIG.maxLevels) {
                state.level++;
                state.speed += CONFIG.speedIncrease;
                state.foodCollected = 0;
                
                // Clear and restart game loop with new speed
                clearInterval(state.gameLoop);
                state.gameLoop = setInterval(gameUpdate, 1000 / state.speed);
                
                // Update UI with animations
                animateStat(elements.levelStat);
                animateStat(elements.speedStat);
                updateLevelInfo();
                updateUI();
                
                // Show level up message
                showOverlay('LEVEL UP!', `Welcome to Level ${state.level}`, false);
                setTimeout(hideOverlay, 1500);
                
                // Create celebration particles
                const cellSize = elements.canvas.width / state.gridCount;
                for (let i = 0; i < 50; i++) {
                    const x = Math.random() * elements.canvas.width;
                    const y = Math.random() * elements.canvas.height;
                    const levelData = LEVELS[Math.min(state.level - 1, LEVELS.length - 1)];
                    createParticles(x, y, levelData.snakeColor, 1);
                }
            }
        }

        function gameOver() {
            clearInterval(state.gameLoop);
            state.running = false;
            
            // Create explosion particles
            const head = state.snake[0];
            const cellSize = elements.canvas.width / state.gridCount;
            const x = head.x * cellSize + cellSize / 2;
            const y = head.y * cellSize + cellSize / 2;
            const levelData = LEVELS[Math.min(state.level - 1, LEVELS.length - 1)];
            createParticles(x, y, levelData.snakeColor, 30);
            
            showOverlay('GAME OVER', `Score: ${state.score}`, true);
        }

        // ================ UI UPDATES & ANIMATIONS ================
        function animateStat(element) {
            element.classList.add('pulse');
            setTimeout(() => {
                element.classList.remove('pulse');
            }, 500);
        }

        function updateUI() {
            elements.score.textContent = state.score;
            elements.highScore.textContent = state.highScore;
            elements.level.textContent = state.level;
            elements.speed.textContent = state.speed;
        }

        function updateHighScore() {
            elements.highScore.textContent = state.highScore;
        }

        function updateLevelInfo() {
            const levelIndex = Math.min(state.level - 1, LEVELS.length - 1);
            const levelData = LEVELS[levelIndex];
            
            elements.levelColor.style.backgroundColor = levelData.snakeColor;
            elements.levelColor.style.boxShadow = `0 0 10px ${levelData.snakeColor}`;
            elements.levelName.textContent = levelData.name;
            elements.levelNumber.textContent = `${state.level}/${CONFIG.maxLevels}`;
            elements.levelDescription.textContent = levelData.description;
        }

        function updateLevelProgress() {
            const progress = (state.foodCollected / CONFIG.foodPerLevel) * 100;
            const levelData = LEVELS[Math.min(state.level - 1, LEVELS.length - 1)];
            
            elements.levelProgress.style.width = `${progress}%`;
            elements.levelProgress.style.background = levelData.foodColor;
        }

        function showOverlay(title, message, showButton) {
            elements.overlayTitle.textContent = title;
            elements.overlayMessage.textContent = message;
            elements.finalScore.textContent = state.score;
            elements.gameOverlay.style.display = 'flex';
            elements.restartBtn.style.display = showButton ? 'flex' : 'none';
        }

        function hideOverlay() {
            elements.gameOverlay.style.display = 'none';
        }

        // ================ DRAWING FUNCTIONS ================
        function drawGame() {
            const ctx = elements.ctx;
            const canvas = elements.canvas;
            const cellSize = canvas.width / state.gridCount;
            const levelData = LEVELS[Math.min(state.level - 1, LEVELS.length - 1)];
            
            // Clear canvas with gradient
            const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
            gradient.addColorStop(0, levelData.bgColor);
            gradient.addColorStop(1, darkenColor(levelData.bgColor, 30));
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            
            // Draw grid with animation
            drawGrid(cellSize);
            
            // Draw food with pulsing animation
            drawFood(cellSize, levelData.foodColor);
            
            // Draw snake with effects
            drawSnake(cellSize, levelData.snakeColor);
            
            // Draw particles
            drawParticles();
            
            // Draw food glow effect
            if (state.running && !state.paused) {
                drawFoodGlow(cellSize, levelData.foodColor);
            }
        }

        function drawGrid(cellSize) {
            const ctx = elements.ctx;
            const time = Date.now() * 0.001;
            
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
            ctx.lineWidth = 0.5;
            
            for (let x = 0; x <= state.gridCount; x++) {
                for (let y = 0; y <= state.gridCount; y++) {
                    // Subtle animation on some grid lines
                    if ((x + y) % 5 === Math.floor(time) % 5) {
                        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
                    } else {
                        ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
                    }
                    
                    ctx.strokeRect(x * cellSize, y * cellSize, cellSize, cellSize);
                }
            }
        }

        function drawSnake(cellSize, snakeColor) {
            const ctx = elements.ctx;
            
            state.snake.forEach((segment, index) => {
                const isHead = index === 0;
                const isTail = index === state.snake.length - 1;
                
                // Calculate color intensity
                const intensity = 1 - (index / state.snake.length) * 0.3;
                const segmentColor = adjustColor(snakeColor, -20 * (state.snake.length - index) / state.snake.length);
                
                // Draw snake segment with gradient
                const gradient = ctx.createRadialGradient(
                    segment.x * cellSize + cellSize / 2,
                    segment.y * cellSize + cellSize / 2,
                    0,
                    segment.x * cellSize + cellSize / 2,
                    segment.y * cellSize + cellSize / 2,
                    cellSize / 2
                );
                
                gradient.addColorStop(0, lightenColor(segmentColor, 30));
                gradient.addColorStop(1, segmentColor);
                
                ctx.fillStyle = gradient;
                ctx.fillRect(
                    segment.x * cellSize + 1,
                    segment.y * cellSize + 1,
                    cellSize - 2,
                    cellSize - 2
                );
                
                // Add inner highlight
                ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
                ctx.fillRect(
                    segment.x * cellSize + 3,
                    segment.y * cellSize + 3,
                    cellSize - 6,
                    cellSize - 6
                );
                
                // Draw eyes on head
                if (isHead) {
                    drawSnakeEyes(segment, cellSize);
                }
                
                // Add subtle tail effect
                if (isTail) {
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
                    ctx.beginPath();
                    ctx.arc(
                        segment.x * cellSize + cellSize / 2,
                        segment.y * cellSize + cellSize / 2,
                        cellSize / 4,
                        0,
                        Math.PI * 2
                    );
                    ctx.fill();
                }
            });
        }

        function drawSnakeEyes(head, cellSize) {
            const ctx = elements.ctx;
            const eyeSize = cellSize / 6;
            const time = Date.now() * 0.005;
            
            ctx.fillStyle = '#000';
            
            let leftEyeX, leftEyeY, rightEyeX, rightEyeY;
            const offset = cellSize / 3;
            
            switch(state.direction) {
                case 'right':
                    leftEyeX = head.x * cellSize + cellSize - offset + Math.sin(time) * 1;
                    leftEyeY = head.y * cellSize + offset;
                    rightEyeX = head.x * cellSize + cellSize - offset + Math.sin(time) * 1;
                    rightEyeY = head.y * cellSize + cellSize - offset;
                    break;
                case 'left':
                    leftEyeX = head.x * cellSize + offset + Math.sin(time) * 1;
                    leftEyeY = head.y * cellSize + offset;
                    rightEyeX = head.x * cellSize + offset + Math.sin(time) * 1;
                    rightEyeY = head.y * cellSize + cellSize - offset;
                    break;
                case 'up':
                    leftEyeX = head.x * cellSize + offset;
                    leftEyeY = head.y * cellSize + offset + Math.sin(time) * 1;
                    rightEyeX = head.x * cellSize + cellSize - offset;
                    rightEyeY = head.y * cellSize + offset + Math.sin(time) * 1;
                    break;
                case 'down':
                    leftEyeX = head.x * cellSize + offset;
                    leftEyeY = head.y * cellSize + cellSize - offset + Math.sin(time) * 1;
                    rightEyeX = head.x * cellSize + cellSize - offset;
                    rightEyeY = head.y * cellSize + cellSize - offset + Math.sin(time) * 1;
                    break;
            }
            
            // Draw eyes with glow
            ctx.save();
            ctx.shadowColor = '#fff';
            ctx.shadowBlur = 5;
            ctx.beginPath();
            ctx.arc(leftEyeX, leftEyeY, eyeSize, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.beginPath();
            ctx.arc(rightEyeX, rightEyeY, eyeSize, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        function drawFood(cellSize, foodColor) {
            const ctx = elements.ctx;
            const centerX = state.food.x * cellSize + cellSize / 2;
            const centerY = state.food.y * cellSize + cellSize / 2;
            const radius = cellSize / 2 - 2;
            const time = Date.now() * 0.003;
            
            // Draw food with pulsing animation
            const pulseRadius = radius + Math.sin(time * 3) * 2;
            
            // Outer glow
            ctx.save();
            ctx.shadowColor = foodColor;
            ctx.shadowBlur = 15;
            ctx.fillStyle = foodColor;
            ctx.beginPath();
            ctx.arc(centerX, centerY, pulseRadius, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            
            // Inner circle
            ctx.fillStyle = lightenColor(foodColor, 20);
            ctx.beginPath();
            ctx.arc(centerX, centerY, radius * 0.7, 0, Math.PI * 2);
            ctx.fill();
            
            // Shine effect
            ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
            ctx.beginPath();
            ctx.arc(
                centerX - radius * 0.3,
                centerY - radius * 0.3,
                radius * 0.3,
                0,
                Math.PI * 2
            );
            ctx.fill();
        }

        function drawFoodGlow(cellSize, foodColor) {
            const ctx = elements.ctx;
            const centerX = state.food.x * cellSize + cellSize / 2;
            const centerY = state.food.y * cellSize + cellSize / 2;
            const time = Date.now() * 0.001;
            
            // Animated glow rings
            for (let i = 0; i < 3; i++) {
                const ringRadius = (cellSize / 2) + Math.sin(time * 2 + i) * 5;
                const alpha = 0.3 - (i * 0.1);
                
                ctx.save();
                ctx.strokeStyle = foodColor;
                ctx.globalAlpha = alpha;
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.arc(centerX, centerY, ringRadius, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
            }
        }

        // ================ COLOR UTILITIES ================
        function adjustColor(color, amount) {
            let usePound = false;
            
            if (color[0] === "#") {
                color = color.slice(1);
                usePound = true;
            }
            
            const num = parseInt(color, 16);
            let r = (num >> 16) + amount;
            let g = ((num >> 8) & 0x00FF) + amount;
            let b = (num & 0x0000FF) + amount;
            
            r = Math.min(Math.max(0, r), 255);
            g = Math.min(Math.max(0, g), 255);
            b = Math.min(Math.max(0, b), 255);
            
            return (usePound ? "#" : "") + (b | (g << 8) | (r << 16)).toString(16).padStart(6, '0');
        }

        function lightenColor(color, percent) {
            return adjustColor(color, percent);
        }

        function darkenColor(color, percent) {
            return adjustColor(color, -percent);
        }

        // ================ START GAME ================
        window.onload = initGame;
    