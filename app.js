// --- Web Audio Sound Synthesizer ---
let audioCtx = null;
let isMuted = false;

function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

// 8-bit Flap jump sound
function playFlapSound() {
  if (isMuted) return;
  initAudio();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  
  osc.type = 'triangle';
  const now = audioCtx.currentTime;
  
  osc.frequency.setValueAtTime(220, now);
  osc.frequency.exponentialRampToValueAtTime(660, now + 0.08);
  
  gain.gain.setValueAtTime(0.08, now);
  gain.gain.linearRampToValueAtTime(0.001, now + 0.08);
  
  osc.start(now);
  osc.stop(now + 0.08);
}

// 8-bit Score increment chime
function playScoreSound() {
  if (isMuted) return;
  initAudio();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  
  osc.type = 'square';
  const now = audioCtx.currentTime;
  
  osc.frequency.setValueAtTime(1046.50, now); // C6
  osc.frequency.setValueAtTime(1318.51, now + 0.07); // E6
  
  gain.gain.setValueAtTime(0.05, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
  
  osc.start(now);
  osc.stop(now + 0.25);
}

// 8-bit Crash/Fail explosion
function playCrashSound() {
  if (isMuted) return;
  initAudio();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  
  osc.type = 'sawtooth';
  const now = audioCtx.currentTime;
  
  osc.frequency.setValueAtTime(280, now);
  osc.frequency.linearRampToValueAtTime(40, now + 0.35);
  
  gain.gain.setValueAtTime(0.12, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
  
  osc.start(now);
  osc.stop(now + 0.35);
}

// 8-bit Victory triumphant melody
function playVictorySound() {
  if (isMuted) return;
  initAudio();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  
  osc.type = 'square';
  const now = audioCtx.currentTime;
  
  const melody = [
    523.25, 659.25, 783.99, 1046.50, // C5, E5, G5, C6 (quarter-beat each)
    783.99, 1046.50, 1318.51, 2093.00 // G5, C6, E6, C7
  ];
  
  melody.forEach((freq, idx) => {
    osc.frequency.setValueAtTime(freq, now + idx * 0.12);
  });
  
  gain.gain.setValueAtTime(0.08, now);
  gain.gain.setValueAtTime(0.08, now + 0.75);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 1.15);
  
  osc.start(now);
  osc.stop(now + 1.15);
}

// --- Canvas Game Implementation ---
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const startScreen = document.getElementById('start-screen');
const gameOverScreen = document.getElementById('game-over-screen');
const birthdayScreen = document.getElementById('birthday-screen');
const finalAgeDisplay = document.getElementById('final-age-display');
const muteToggle = document.getElementById('mute-toggle');

// Game States
const STATE_START = 'START';
const STATE_PLAYING = 'PLAYING';
const STATE_GAMEOVER = 'GAMEOVER';
const STATE_VICTORY = 'VICTORY';
let gameState = STATE_START;

// Physics parameters
const GRAVITY = 0.36;
const JUMP = -6.5;
const PIPE_SPEED = 2.0;
const PIPE_SPAWN_INTERVAL = 130; // Spawn pipe every 130 frames (~2.1s)
const PIPE_GAP = 145; // Generous height gap for playable difficulty

// Game variables
let bird = {
  x: 80,
  y: 240,
  radius: 14,
  velocity: 0,
  rotation: 0
};

let pipes = [];
let frameCount = 0;
let age = 0; // Represents score
let backgroundScroll = 0;
let confetti = []; // Victory screen particles

// Mute sound toggle handler
muteToggle.addEventListener('click', () => {
  isMuted = !isMuted;
  muteToggle.innerText = `SOUND: ${isMuted ? 'OFF' : 'ON'}`;
  muteToggle.blur();
});

// Jump triggering handler
function flap() {
  if (gameState === STATE_PLAYING) {
    bird.velocity = JUMP;
    playFlapSound();
  }
}

// Input listeners (Space, Click/Touch)
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' || e.code === 'ArrowUp') {
    e.preventDefault();
    if (gameState === STATE_START) {
      startGame();
    } else if (gameState === STATE_GAMEOVER) {
      startGame();
    } else if (gameState === STATE_VICTORY) {
      startGame();
    } else {
      flap();
    }
  }
});

canvas.addEventListener('mousedown', (e) => {
  e.preventDefault();
  if (gameState === STATE_PLAYING) {
    flap();
  }
});

// Start game on tap/click of start screen overlay
startScreen.addEventListener('click', (e) => {
  e.stopPropagation();
  if (gameState === STATE_START) {
    startGame();
  }
});
document.getElementById('restart-btn').addEventListener('click', (e) => {
  e.stopPropagation();
  startGame();
});
document.getElementById('victory-restart-btn').addEventListener('click', (e) => {
  e.stopPropagation();
  startGame();
});

function startGame() {
  initAudio();
  gameState = STATE_PLAYING;
  
  // Reset objects
  bird.y = 240;
  bird.velocity = 0;
  bird.rotation = 0;
  pipes = [];
  age = 0;
  frameCount = 0;
  confetti = [];

  // Display configurations
  startScreen.style.display = 'none';
  gameOverScreen.style.display = 'none';
  birthdayScreen.style.display = 'none';
  
  playScoreSound();
}

function triggerGameOver() {
  gameState = STATE_GAMEOVER;
  playCrashSound();
  finalAgeDisplay.innerText = age;
  gameOverScreen.style.display = 'flex';
}

function triggerVictory() {
  gameState = STATE_VICTORY;
  playVictorySound();
  birthdayScreen.style.display = 'flex';
  
  // Initialize pixel confetti
  const colors = ['#ff007f', '#00f0ff', '#ffff00', '#00ff00', '#9400d3', '#ffffff'];
  for (let i = 0; i < 80; i++) {
    confetti.push({
      x: Math.random() * canvas.width,
      y: Math.random() * -canvas.height, // Spawn above screen
      size: Math.floor(Math.random() * 6) + 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      speedY: Math.random() * 2 + 1.5,
      speedX: Math.random() * 2 - 1,
      wobble: Math.random() * Math.PI
    });
  }
}

// Collisions detection helper
function checkCollisions() {
  // Top/bottom boundaries (canvas boundary - floor boundary)
  const floorY = canvas.height - 40;
  if (bird.y - bird.radius < 0 || bird.y + bird.radius > floorY) {
    return true;
  }

  // Pipe boundaries
  for (let i = 0; i < pipes.length; i++) {
    const p = pipes[i];
    
    // Check if bird has entered pipe x-range
    if (bird.x + bird.radius > p.x && bird.x - bird.radius < p.x + p.width) {
      // Top pipe collision
      if (bird.y - bird.radius < p.topHeight) {
        return true;
      }
      // Bottom pipe collision
      if (bird.y + bird.radius > canvas.height - 40 - p.bottomHeight) {
        return true;
      }
    }
  }
  return false;
}

// --- Frame Updates & Drawing Loops ---
function update() {
  if (gameState === STATE_PLAYING) {
    frameCount++;
    backgroundScroll = (backgroundScroll + 0.5) % canvas.width;

    // Bird physics
    bird.velocity += GRAVITY;
    bird.y += bird.velocity;
    
    // Rotate bird depending on velocity direction
    bird.rotation = Math.min(Math.PI / 4, Math.max(-Math.PI / 8, bird.velocity * 0.08));

    // Spawn pipes
    if (frameCount % PIPE_SPAWN_INTERVAL === 0) {
      // Calculate randomized heights keeping a constant gap
      const playableHeight = canvas.height - 40 - PIPE_GAP;
      const topHeight = Math.floor(Math.random() * (playableHeight - 120)) + 60;
      const bottomHeight = playableHeight - topHeight;
      
      pipes.push({
        x: canvas.width,
        width: 56,
        topHeight: topHeight,
        bottomHeight: bottomHeight,
        passed: false
      });
    }

    // Move pipes
    for (let i = pipes.length - 1; i >= 0; i--) {
      const p = pipes[i];
      p.x -= PIPE_SPEED;

      // Pass check
      if (!p.passed && p.x + p.width < bird.x) {
        p.passed = true;
        age++;
        playScoreSound();
        
        // WIN TRIGGER CONDITION
        if (age === 19) {
          triggerVictory();
          return;
        }
      }

      // Remove offscreen pipes
      if (p.x + p.width < 0) {
        pipes.splice(i, 1);
      }
    }

    // Check hit collisions
    if (checkCollisions()) {
      triggerGameOver();
    }
  } else if (gameState === STATE_VICTORY) {
    // Update confetti particles
    confetti.forEach(p => {
      p.y += p.speedY;
      p.wobble += 0.05;
      p.x += p.speedX + Math.sin(p.wobble) * 0.5;
      
      // Reset if it goes off bottom
      if (p.y > canvas.height) {
        p.y = -10;
        p.x = Math.random() * canvas.width;
      }
    });
  }
}

function draw() {
  // Clear canvas
  ctx.fillStyle = '#0a0211'; // Deep neon purple bg
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // 1. Draw Vaporwave Cyberpunk Grid Floor
  ctx.fillStyle = '#1c0a2e';
  ctx.fillRect(0, canvas.height - 40, canvas.width, 40);
  
  // Floor neon green top line
  ctx.strokeStyle = '#00ff00';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, canvas.height - 40);
  ctx.lineTo(canvas.width, canvas.height - 40);
  ctx.stroke();

  // Floor grid stripes
  ctx.strokeStyle = 'rgba(0, 255, 0, 0.2)';
  ctx.lineWidth = 1;
  const gridOffset = (backgroundScroll * 2) % 30;
  for (let x = -gridOffset; x < canvas.width; x += 30) {
    ctx.beginPath();
    ctx.moveTo(x, canvas.height - 40);
    ctx.lineTo(x - 10, canvas.height);
    ctx.stroke();
  }

  // 2. Draw Sun and Vaporwave Background
  const centerX = canvas.width / 2;
  const centerY = 260;
  const sunRadius = 90;
  
  // Sun Glow
  const sunGlow = ctx.createRadialGradient(centerX, centerY, 10, centerX, centerY, sunRadius + 20);
  sunGlow.addColorStop(0, 'rgba(255, 0, 127, 0.45)');
  sunGlow.addColorStop(1, 'rgba(255, 0, 127, 0)');
  ctx.fillStyle = sunGlow;
  ctx.beginPath();
  ctx.arc(centerX, centerY, sunRadius + 20, 0, Math.PI * 2);
  ctx.fill();

  // Neon Sun
  ctx.fillStyle = '#ff007f';
  ctx.beginPath();
  ctx.arc(centerX, centerY, sunRadius, 0, Math.PI, true);
  ctx.fill();
  
  // Sun stripes (vaporwave sunset look)
  ctx.fillStyle = '#0a0211';
  for (let y = centerY; y < centerY + sunRadius; y += 14) {
    const sliceHeight = (y - centerY) / 8 + 2;
    ctx.fillRect(centerX - sunRadius, y, sunRadius * 2, sliceHeight);
  }

  // 3. Draw Pipes
  pipes.forEach(p => {
    // Top Pipe
    const topGrad = ctx.createLinearGradient(p.x, 0, p.x + p.width, 0);
    topGrad.addColorStop(0, '#00f0ff');
    topGrad.addColorStop(0.5, '#ffffff');
    topGrad.addColorStop(1, '#008ba3');
    ctx.fillStyle = topGrad;
    
    // Top pipe body
    ctx.fillRect(p.x, 0, p.width, p.topHeight);
    
    // Top pipe lip
    ctx.fillStyle = '#00f0ff';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.fillRect(p.x - 4, p.topHeight - 20, p.width + 8, 20);
    ctx.strokeRect(p.x - 4, p.topHeight - 20, p.width + 8, 20);

    // Bottom Pipe
    const bottomGrad = ctx.createLinearGradient(p.x, 0, p.x + p.width, 0);
    bottomGrad.addColorStop(0, '#00f0ff');
    bottomGrad.addColorStop(0.5, '#ffffff');
    bottomGrad.addColorStop(1, '#008ba3');
    ctx.fillStyle = bottomGrad;
    
    // Bottom pipe body
    const bottomY = canvas.height - 40 - p.bottomHeight;
    ctx.fillRect(p.x, bottomY, p.width, p.bottomHeight);
    
    // Bottom pipe lip
    ctx.fillStyle = '#00f0ff';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.fillRect(p.x - 4, bottomY, p.width + 8, 20);
    ctx.strokeRect(p.x - 4, bottomY, p.width + 8, 20);
  });

  // 4. Draw Flappy Bird (Pixelated Style)
  ctx.save();
  ctx.translate(bird.x, bird.y);
  ctx.rotate(bird.rotation);

  // Outer Neon Cyan Glow for the Bird
  ctx.shadowColor = '#00f0ff';
  ctx.shadowBlur = 8;

  // Yellow Body
  ctx.fillStyle = '#ffff00';
  ctx.beginPath();
  ctx.arc(0, 0, bird.radius, 0, Math.PI * 2);
  ctx.fill();
  
  // Stop shadows for eyes/beak details
  ctx.shadowBlur = 0;

  // Orange Beak
  ctx.fillStyle = '#ff6600';
  ctx.beginPath();
  ctx.moveTo(8, -4);
  ctx.lineTo(18, 0);
  ctx.lineTo(8, 4);
  ctx.closePath();
  ctx.fill();

  // White Wing
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(-6, 2, 8, 5, Math.PI / 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Black Eye (facing right)
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.arc(4, -4, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Add a cute Party Hat if Victory!
  if (gameState === STATE_VICTORY) {
    ctx.save();
    ctx.translate(-2, -12); // Position hat on head
    ctx.rotate(-Math.PI / 12);
    
    // Red triangle hat
    ctx.fillStyle = '#ff007f';
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(0, -22);
    ctx.lineTo(10, 0);
    ctx.closePath();
    ctx.fill();
    
    // Hat neon-cyan decorations
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-5, -11);
    ctx.lineTo(5, -11);
    ctx.stroke();

    // Yellow fluffy ball on top
    ctx.fillStyle = '#ffff00';
    ctx.beginPath();
    ctx.arc(0, -23, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();

  // 5. Draw Victory Confetti (Renders on Canvas)
  if (gameState === STATE_VICTORY) {
    confetti.forEach(p => {
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size);
    });
  }

  // 6. Draw Score Indicator (Age) during PLAYING
  if (gameState === STATE_PLAYING) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '32px "Press Start 2P"';
    ctx.textAlign = 'center';
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 10;
    ctx.fillText(age, canvas.width / 2, 60);
    ctx.shadowBlur = 0;
  }
}

// --- Main Engine Loop ---
function gameLoop() {
  update();
  draw();
  requestAnimationFrame(gameLoop);
}

// Start game engine loop
gameLoop();
