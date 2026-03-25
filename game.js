const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// ─── Constants ────────────────────────────────────────────────────────────────
const W = canvas.width;
const H = canvas.height;
const GRAVITY = 0.4;
const JUMP_FORCE = -8;
const PIPE_SPEED = 2.5;
const PIPE_WIDTH = 60;
const PIPE_GAP = 160;
const PIPE_INTERVAL = 1600; // ms
const GROUND_H = 80;
const SKY_H = H - GROUND_H;

// ─── Colors ───────────────────────────────────────────────────────────────────
const COLORS = {
  skyTop:    '#1a1a2e',
  skyBot:    '#16213e',
  ground:    '#0f3460',
  groundTop: '#e94560',
  pipe:      '#0f3460',
  pipeBorder:'#e94560',
  bird:      '#ffd700',
  birdEye:   '#1a1a2e',
  birdBeak:  '#ff6b35',
  birdWing:  '#ffa500',
  scoreText: '#ffffff',
  overlay:   'rgba(0,0,0,0.55)',
};

// ─── State ────────────────────────────────────────────────────────────────────
let bird, pipes, score, highScore, gameState, lastPipeTime, animFrame;

// gameState: 'idle' | 'playing' | 'dead'

function init() {
  bird = {
    x: 80,
    y: H / 2,
    vy: 0,
    width: 36,
    height: 26,
    rotation: 0,
    wingAngle: 0,
    wingDir: 1,
  };
  pipes = [];
  score = 0;
  lastPipeTime = 0;
  gameState = 'idle';
}

// ─── Pipe helpers ─────────────────────────────────────────────────────────────
function spawnPipe(now) {
  const minTop = 60;
  const maxTop = SKY_H - PIPE_GAP - 60;
  const topH = Math.random() * (maxTop - minTop) + minTop;
  pipes.push({
    x: W,
    topH,
    botY: topH + PIPE_GAP,
    botH: SKY_H - topH - PIPE_GAP,
    scored: false,
  });
  lastPipeTime = now;
}

// ─── Collision ────────────────────────────────────────────────────────────────
function checkCollision() {
  const bx = bird.x - bird.width / 2 + 4;
  const by = bird.y - bird.height / 2 + 4;
  const bw = bird.width - 8;
  const bh = bird.height - 8;

  // Ground / ceiling
  if (bird.y + bird.height / 2 >= SKY_H || bird.y - bird.height / 2 <= 0) return true;

  for (const p of pipes) {
    const px = p.x;
    const pw = PIPE_WIDTH;
    if (bx + bw > px && bx < px + pw) {
      if (by < p.topH || by + bh > p.botY) return true;
    }
  }
  return false;
}

// ─── Update ───────────────────────────────────────────────────────────────────
function update(now) {
  if (gameState !== 'playing') return;

  // Bird physics
  bird.vy += GRAVITY;
  bird.y += bird.vy;
  bird.rotation = Math.min(Math.max(bird.vy * 3, -25), 90);

  // Wing flap
  bird.wingAngle += 0.25 * bird.wingDir;
  if (Math.abs(bird.wingAngle) > 0.5) bird.wingDir *= -1;

  // Pipes
  if (now - lastPipeTime > PIPE_INTERVAL) spawnPipe(now);

  for (const p of pipes) {
    p.x -= PIPE_SPEED;
    if (!p.scored && p.x + PIPE_WIDTH < bird.x - bird.width / 2) {
      p.scored = true;
      score++;
    }
  }

  // Remove off-screen pipes
  pipes = pipes.filter(p => p.x + PIPE_WIDTH > -10);

  // Collision
  if (checkCollision()) {
    gameState = 'dead';
    if (score > highScore) highScore = score;
  }
}

// ─── Draw helpers ─────────────────────────────────────────────────────────────
function drawBackground() {
  const grad = ctx.createLinearGradient(0, 0, 0, SKY_H);
  grad.addColorStop(0, COLORS.skyTop);
  grad.addColorStop(1, COLORS.skyBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, SKY_H);
}

function drawGround() {
  ctx.fillStyle = COLORS.ground;
  ctx.fillRect(0, SKY_H, W, GROUND_H);
  ctx.fillStyle = COLORS.groundTop;
  ctx.fillRect(0, SKY_H, W, 4);

  // Dashes
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  for (let i = 0; i < W; i += 40) {
    ctx.fillRect(i, SKY_H + 20, 24, 4);
  }
}

function drawPipe(p) {
  const r = 6;

  // Top pipe
  ctx.fillStyle = COLORS.pipe;
  ctx.beginPath();
  ctx.roundRect(p.x, 0, PIPE_WIDTH, p.topH - 12, [0, 0, r, r]);
  ctx.fill();
  ctx.fillRect(p.x - 6, p.topH - 28, PIPE_WIDTH + 12, 28);
  ctx.strokeStyle = COLORS.pipeBorder;
  ctx.lineWidth = 2;
  ctx.strokeRect(p.x - 6, p.topH - 28, PIPE_WIDTH + 12, 28);

  // Bottom pipe
  ctx.fillStyle = COLORS.pipe;
  ctx.beginPath();
  ctx.roundRect(p.x, p.botY + 12, PIPE_WIDTH, p.botH - 12, [r, r, 0, 0]);
  ctx.fill();
  ctx.fillRect(p.x - 6, p.botY, PIPE_WIDTH + 12, 28);
  ctx.strokeStyle = COLORS.pipeBorder;
  ctx.lineWidth = 2;
  ctx.strokeRect(p.x - 6, p.botY, PIPE_WIDTH + 12, 28);
}

function drawBird() {
  ctx.save();
  ctx.translate(bird.x, bird.y);
  ctx.rotate((bird.rotation * Math.PI) / 180);

  // Body
  ctx.fillStyle = COLORS.bird;
  ctx.beginPath();
  ctx.ellipse(0, 0, bird.width / 2, bird.height / 2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wing
  ctx.fillStyle = COLORS.birdWing;
  ctx.save();
  ctx.rotate(bird.wingAngle);
  ctx.beginPath();
  ctx.ellipse(-4, 2, 12, 6, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Eye
  ctx.fillStyle = COLORS.birdEye;
  ctx.beginPath();
  ctx.arc(8, -4, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(9, -5, 2, 0, Math.PI * 2);
  ctx.fill();

  // Beak
  ctx.fillStyle = COLORS.birdBeak;
  ctx.beginPath();
  ctx.moveTo(14, -2);
  ctx.lineTo(22, 2);
  ctx.lineTo(14, 6);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawScore() {
  ctx.fillStyle = COLORS.scoreText;
  ctx.font = 'bold 40px Arial';
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 6;
  ctx.fillText(score, W / 2, 60);
  ctx.shadowBlur = 0;
}

function drawOverlay(title, subtitle) {
  ctx.fillStyle = COLORS.overlay;
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = 'center';

  // Panel
  ctx.fillStyle = 'rgba(15, 52, 96, 0.9)';
  ctx.beginPath();
  ctx.roundRect(W / 2 - 140, H / 2 - 100, 280, 200, 16);
  ctx.fill();
  ctx.strokeStyle = '#e94560';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#e94560';
  ctx.font = 'bold 36px Arial';
  ctx.fillText(title, W / 2, H / 2 - 50);

  if (gameState === 'dead') {
    ctx.fillStyle = '#ffffff';
    ctx.font = '20px Arial';
    ctx.fillText(`Score: ${score}`, W / 2, H / 2);
    ctx.fillStyle = '#ffd700';
    ctx.font = '18px Arial';
    ctx.fillText(`Best: ${highScore}`, W / 2, H / 2 + 30);
  }

  ctx.fillStyle = '#aaaacc';
  ctx.font = '16px Arial';
  ctx.fillText(subtitle, W / 2, H / 2 + 70);
}

// ─── Stars (decorative background) ───────────────────────────────────────────
const stars = Array.from({ length: 60 }, () => ({
  x: Math.random() * W,
  y: Math.random() * SKY_H,
  r: Math.random() * 1.5 + 0.5,
  a: Math.random(),
}));

function drawStars() {
  for (const s of stars) {
    ctx.fillStyle = `rgba(255,255,255,${s.a})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ─── Main loop ────────────────────────────────────────────────────────────────
function loop(now) {
  update(now);

  drawBackground();
  drawStars();
  pipes.forEach(drawPipe);
  drawGround();
  drawBird();

  if (gameState === 'playing') {
    drawScore();
  } else if (gameState === 'idle') {
    drawOverlay('FLAPPY BIRD', 'Press Space / Tap to start');
  } else if (gameState === 'dead') {
    drawScore();
    drawOverlay('GAME OVER', 'Press Space / Tap to restart');
  }

  animFrame = requestAnimationFrame(loop);
}

// ─── Input ────────────────────────────────────────────────────────────────────
function handleInput() {
  if (gameState === 'idle') {
    gameState = 'playing';
    lastPipeTime = performance.now();
  } else if (gameState === 'playing') {
    bird.vy = JUMP_FORCE;
  } else if (gameState === 'dead') {
    init();
    gameState = 'playing';
    lastPipeTime = performance.now();
  }
}

document.addEventListener('keydown', e => {
  if (e.code === 'Space' || e.code === 'ArrowUp') {
    e.preventDefault();
    handleInput();
  }
});
canvas.addEventListener('click', handleInput);
canvas.addEventListener('touchstart', e => { e.preventDefault(); handleInput(); }, { passive: false });

// ─── Boot ─────────────────────────────────────────────────────────────────────
highScore = 0;
init();
requestAnimationFrame(loop);
