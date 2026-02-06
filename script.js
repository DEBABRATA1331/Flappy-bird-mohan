const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Game State
let currentState = 'START'; // START, PLAYING, GAMEOVER
let frames = 0;
let score = 0;
let bestScore = localStorage.getItem('funnyFlappyBest') || 0;

// Update best score display
document.getElementById('best-score').innerText = bestScore;

// Resize handling
function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

// --- ASSETS & CONSTANTS ---
const GRAVITY = 0.25;
const FLAP_FORCE = -4.5; // Lower is stronger jump (negative Y)
const PIPE_SPEED_BASE = 2;
const SPAWN_RATE = 180; // Frames between pipes

// Load Images (Placeholder for now)
const faceImg = new Image();
faceImg.src = 'assets/face.png';
// If image fails to load, we'll draw a circle in the bird class

// Sounds (File-based)
const soundController = {
    sounds: {
        jump: new Audio('assets/jump.mp3'),
        crash: new Audio('assets/crash.mp3'),
        score: new Audio('assets/score.mp3')
    },
    init: function () {
        // Preload sounds (optional, browsers handle this)
        // This method is kept to match previous interface
    },
    playSound: function (name) {
        const sound = this.sounds[name];
        if (sound) {
            sound.currentTime = 0;
            sound.play().catch(e => console.warn(`Sound '${name}' failed to play (file missing?):`, e));
        }
    },
    jump: function () {
        this.playSound('jump');
    },
    crash: function () {
        this.playSound('crash');
    },
    score: function () {
        this.playSound('score');
    }
};

// --- CLASSES ---

class Bird {
    constructor() {
        this.x = canvas.width * 0.3; // Start 30% across screen
        this.y = canvas.height / 2;
        this.radius = 25;
        this.velocity = 0;
        this.rotation = 0;
    }

    draw() {
        ctx.save();
        ctx.translate(this.x, this.y);
        // Rotate based on velocity
        // Max rotation clamped between -0.5 (up) and 1.5 (down) radians roughly
        this.rotation = Math.min(Math.PI / 2, Math.max(-Math.PI / 4, (this.velocity * 0.1)));
        ctx.rotate(this.rotation);

        if (faceImg.complete && faceImg.naturalWidth !== 0) {
            // Draw image cropped in circle
            ctx.beginPath();
            ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
            ctx.clip();
            ctx.drawImage(faceImg, -this.radius, -this.radius, this.radius * 2, this.radius * 2);
        } else {
            // Placeholder visuals
            ctx.beginPath();
            ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
            ctx.fillStyle = '#ffcc00';
            ctx.fill();
            ctx.lineWidth = 2;
            ctx.stroke();

            // Funny face placeholder
            ctx.fillStyle = '#000';
            ctx.beginPath(); // Eye L
            ctx.arc(-8, -5, 3, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath(); // Eye R
            ctx.arc(8, -5, 3, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath(); // Mouth
            ctx.arc(0, 5, 10, 0, Math.PI, false);
            ctx.stroke();
        }

        ctx.restore();
    }

    update() {
        this.velocity += GRAVITY;
        this.y += this.velocity;

        // Floor collision
        if (this.y + this.radius >= canvas.height) {
            this.y = canvas.height - this.radius;
            gameOver();
        }
    }

    flap() {
        this.velocity = FLAP_FORCE;
        soundController.jump();
    }
}

class Pipe {
    constructor() {
        this.x = canvas.width;
        this.w = 70; // Pipe width
        this.botY = canvas.height - (Math.random() * (canvas.height * 0.6) + 50); // Random height based on bottom
        this.gap = 180; // Space between pipes
        this.topY = this.botY - this.gap;
        this.color = `hsl(${Math.random() * 360}, 100%, 50%)`; // Goofy random neon color
        this.passed = false;
        this.highlight = false; // For debugging or hit effect
    }

    draw() {
        ctx.fillStyle = this.color;
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 3;

        // Top Pipe
        ctx.fillRect(this.x, 0, this.w, this.topY);
        ctx.strokeRect(this.x, 0, this.w, this.topY);

        // Bottom Pipe
        ctx.fillRect(this.x, this.botY, this.w, canvas.height - this.botY);
        ctx.strokeRect(this.x, this.botY, this.w, canvas.height - this.botY);
    }

    update() {
        this.x -= PIPE_SPEED_BASE;
    }
}

// --- GAME LOGIC ---

let bird = new Bird();
let pipes = [];

function initGame() {
    bird = new Bird();
    pipes = [];
    score = 0;
    frames = 0;
    updateScoreUI();
    currentState = 'START';
}

function startGame() {
    soundController.init(); // Initialize audio context on user interaction
    initGame();
    currentState = 'PLAYING';
    document.getElementById('start-screen').classList.add('hidden');
    document.getElementById('start-screen').classList.remove('active');
    document.getElementById('game-over-screen').classList.add('hidden');
    bird.flap(); // Initial jump
}

function gameOver() {
    if (currentState === 'GAMEOVER') return; // Prevent double trigger
    currentState = 'GAMEOVER';
    document.getElementById('ui-layer').classList.add('shake');
    setTimeout(() => document.getElementById('ui-layer').classList.remove('shake'), 500);

    soundController.crash();

    // Funny messages
    const messages = ["BRO WHY 😭", "Skill issue", "Almost legendary", "My grandma plays better", "Gravity is hard", "OOF"];
    const msg = messages[Math.floor(Math.random() * messages.length)];

    document.getElementById('game-over-message').innerText = msg;
    document.getElementById('final-score').innerText = score;

    if (score > bestScore) {
        bestScore = score;
        localStorage.setItem('funnyFlappyBest', bestScore);
    }
    document.getElementById('best-score').innerText = bestScore;

    document.getElementById('game-over-screen').classList.remove('hidden');
    document.getElementById('game-over-screen').classList.add('active');
    document.getElementById('score-display').classList.add('hidden');
}

function updateScoreUI() {
    document.getElementById('score-display').innerText = score;
}

// --- LOOP ---

function loop() {
    // Clear screen
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (currentState === 'START') {
        // Just draw bird hovering
        bird.y = canvas.height / 2 + Math.sin(frames * 0.05) * 10;
        bird.draw();
        bird.rotation = 0;
        frames++;
    }
    else if (currentState === 'PLAYING') {
        // Update physics
        bird.update();
        bird.draw();

        // Manage Pipes
        if (frames % SPAWN_RATE === 0) {
            pipes.push(new Pipe());
        }

        for (let i = 0; i < pipes.length; i++) {
            let p = pipes[i];
            p.update();
            p.draw();

            // Collision Logic
            // Simple AABB (Axis-Aligned Bounding Box) vs Circle check generally
            // But for simplicity, we'll treat Bird as a smaller square or check circle properly
            // Circle vs Rect:

            // Check Collision for Top Pipe
            if (checkCollision(bird, p.x, 0, p.w, p.topY)) gameOver();
            // Check Collision for Bottom Pipe
            if (checkCollision(bird, p.x, p.botY, p.w, canvas.height - p.botY)) gameOver();

            // Remove off-screen pipes
            if (p.x + p.w < 0) {
                pipes.shift();
                i--;
                continue;
            }

            // Score
            if (p.x + p.w < bird.x - bird.radius && !p.passed) {
                score++;
                p.passed = true;
                soundController.score();
                updateScoreUI();
            }
        }
        frames++;
    }
    else if (currentState === 'GAMEOVER') {
        // Draw everything static
        for (let p of pipes) p.draw();
        bird.draw();
    }

    requestAnimationFrame(loop);
}

// Helper: Circle vs Rectangle Collision
function checkCollision(circle, rx, ry, rw, rh) {
    // Find limits of rectangle
    let testX = circle.x;
    let testY = circle.y;

    if (circle.x < rx) testX = rx;
    else if (circle.x > rx + rw) testX = rx + rw;

    if (circle.y < ry) testY = ry;
    else if (circle.y > ry + rh) testY = ry + rh;

    let distX = circle.x - testX;
    let distY = circle.y - testY;
    let distance = Math.sqrt((distX * distX) + (distY * distY));

    return distance <= circle.radius;
}

// --- INPUTS ---

window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
        if (currentState === 'START') startGame();
        else if (currentState === 'PLAYING') bird.flap();
        else if (currentState === 'GAMEOVER' && document.getElementById('game-over-screen').classList.contains('active')) {
            // Optional: Space to restart
        }
    }
});

window.addEventListener('click', (e) => {
    // Ignore clicks on buttons (let them handle themselves)
    if (e.target.tagName === 'BUTTON') return;

    if (currentState === 'START') startGame();
    else if (currentState === 'PLAYING') bird.flap();
});

// Restart Button
document.getElementById('restart-btn').addEventListener('click', () => {
    initGame();
    // Reset UI
    document.getElementById('game-over-screen').classList.add('hidden');
    document.getElementById('game-over-screen').classList.remove('active');
    document.getElementById('score-display').classList.remove('hidden');
    document.getElementById('start-screen').classList.remove('hidden');
    document.getElementById('start-screen').classList.add('active');
});

// Start loop
loop();
