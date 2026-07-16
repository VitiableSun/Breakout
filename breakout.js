const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const scoreEl1 = document.getElementById('score1');
const scoreEl2 = document.getElementById('score2');
const ballsEl  = document.getElementById('balls');
const msgEl    = document.getElementById('message');

const W = canvas.width;
const H = canvas.height;

// Layout
const BRICK_ROWS = 8;
const BRICK_COLS = 14;
const BRICK_W    = 32;
const BRICK_H    = 12;
const BRICK_PAD  = 2;
const BRICK_TOP  = 60;
const PADDLE_Y   = H - 30;
const PADDLE_H   = 10;
const BALL_R     = 5;

// Colors per row — bottom up: yellow(x2), green(x2), orange(x2), red(x2)
const ROW_COLORS = ['#e00', '#e00', '#e80', '#e80', '#0c0', '#0c0', '#ee0', '#ee0'];
const ROW_POINTS = [7, 7, 5, 5, 3, 3, 1, 1];

// Ball speed stages
const SPEED_BASE   = 4;
const SPEED_ORANGE = 5;
const SPEED_RED    = 6;

// Game state
let state         = 'idle';
let players       = 1;
let currentPlayer = 1;
let scores        = [0, 0];
let ballsLeft     = [3, 3];
let screens       = [1, 1];
let transferScreen = false;

// Round state
let bricks      = [];
let paddle      = { x: W / 2 - 40, w: 80, y: PADDLE_Y, h: PADDLE_H };
let ball        = {};
let hitCount    = 0;
let redHit      = false;
let paddleShrunk = false;
let launched    = false;

function makeBricks() {
  const grid = [];
  for (let r = 0; r < BRICK_ROWS; r++) {
    grid[r] = [];
    for (let c = 0; c < BRICK_COLS; c++) {
      grid[r][c] = {
        alive: true,
        x: c * (BRICK_W + BRICK_PAD) + 8,
        y: BRICK_TOP + r * (BRICK_H + BRICK_PAD),
        color: ROW_COLORS[r],
        pts:   ROW_POINTS[r],
        row:   r,
      };
    }
  }
  return grid;
}

function resetBall() {
  ball = {
    x: paddle.x + paddle.w / 2,
    y: PADDLE_Y - BALL_R - 1,
    dx: 0,
    dy: 0,
    speed: SPEED_BASE,
  };
  hitCount     = 0;
  redHit       = false;
  paddleShrunk = false;
  paddle.w     = 80;
  launched     = false;
}

function resetRound() {
  bricks = makeBricks();
  paddle.x = W / 2 - 40;
  resetBall();
}

function startGame(numPlayers) {
  players        = numPlayers;
  scores         = [0, 0];
  ballsLeft      = [3, 3];
  screens        = [1, 1];
  currentPlayer  = 1;
  transferScreen = false;
  resetRound();
  state = 'playing';
  msgEl.textContent = '';
  updateHUD();
}

function updateHUD() {
  scoreEl1.textContent = scores[0];
  scoreEl2.textContent = players === 2 ? scores[1] : '-';
  ballsEl.textContent  = ballsLeft[currentPlayer - 1];
}

// Input
const PADDLE_SPEED = 6;
const keys = { ArrowLeft: false, ArrowRight: false };
let mouseX     = null;
let usingMouse = false;

// Audio — created lazily on first user gesture
let audioCtx = null;
function getAudioCtx() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function playSound(freq, type = 'sine', duration = 0.1, vol = 0.1) {
  if (!window.soundEnabled) return;
  const ctx2 = getAudioCtx();
  const osc  = ctx2.createOscillator();
  const gain = ctx2.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx2.currentTime);
  gain.gain.setValueAtTime(vol, ctx2.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx2.currentTime + duration);
  osc.connect(gain);
  gain.connect(ctx2.destination);
  osc.start();
  osc.stop(ctx2.currentTime + duration);
}

const SOUNDS = {
  PADDLE: () => playSound(150, 'square', 0.1, 0.05),
  WALL:   () => playSound(200, 'sine', 0.05, 0.05),
  BRICK:  () => playSound(400, 'triangle', 0.1, 0.08),
  LOSE:   () => playSound(100, 'sine', 0.5, 0.1),
  WIN:    () => {
    playSound(440, 'sine', 0.2);
    setTimeout(() => playSound(880, 'sine', 0.4), 150);
  },
};

canvas.addEventListener('mousemove', e => {
  const rect = canvas.getBoundingClientRect();
  mouseX = e.clientX - rect.left;
  usingMouse = true;
});

canvas.addEventListener('click', () => {
  if (state === 'idle' || state === 'gameover' || state === 'win') {
    startGame(players);
    return;
  }
  if (state === 'playing' && !launched) launchBall();
});

document.addEventListener('keydown', e => {
  if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
    e.preventDefault();
    keys[e.code] = true;
    usingMouse = false;
  }
  if (e.code === 'ArrowUp') {
    e.preventDefault();
    if (state === 'playing' && !launched) launchBall();
  }
  if (e.code === 'Space') {
    e.preventDefault();
    if (state === 'idle' || state === 'gameover' || state === 'win') {
      startGame(players);
      return;
    }
    if (state === 'playing' && !launched) launchBall();
    if (state === 'dead') nextBallOrPlayer();
  }
  if (e.key === '1') startGame(1);
  if (e.key === '2') startGame(2);
});

document.addEventListener('keyup', e => {
  if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
    keys[e.code] = false;
  }
});

function launchBall() {
  launched = true;
  const angle = (Math.random() - 0.5) * (Math.PI / 3);
  ball.dx = Math.sin(angle) * ball.speed;
  ball.dy = -Math.cos(angle) * ball.speed;
  if (Math.abs(ball.dx) < 0.5) ball.dx = ball.dx < 0 ? -0.5 : 0.5;
}

function bricksRemaining() {
  return bricks.flat().filter(b => b.alive).length;
}

function setSpeed(s) {
  const mag = Math.sqrt(ball.dx * ball.dx + ball.dy * ball.dy);
  if (mag === 0) return;
  ball.dx = (ball.dx / mag) * s;
  ball.dy = (ball.dy / mag) * s;
  ball.speed = s;
}

function checkSpeedUp() {
  if (hitCount >= 4  && ball.speed < SPEED_ORANGE && !redHit) setSpeed(SPEED_ORANGE - 0.5);
  if (hitCount >= 12 && ball.speed < SPEED_ORANGE)            setSpeed(SPEED_ORANGE);
}

function update() {
  if (state !== 'playing') return;

  // Move paddle
  if (usingMouse && mouseX !== null) {
    paddle.x = Math.min(W - paddle.w, Math.max(0, mouseX - paddle.w / 2));
  } else {
    if (keys.ArrowLeft)  paddle.x = Math.max(0, paddle.x - PADDLE_SPEED);
    if (keys.ArrowRight) paddle.x = Math.min(W - paddle.w, paddle.x + PADDLE_SPEED);
  }

  if (!launched) {
    ball.x = paddle.x + paddle.w / 2;
    ball.y = PADDLE_Y - BALL_R - 1;
    return;
  }

  ball.x += ball.dx;
  ball.y += ball.dy;

  // Wall collisions
  if (ball.x - BALL_R < 0) {
    ball.x = BALL_R;
    ball.dx = Math.abs(ball.dx);
    SOUNDS.WALL();
  }
  if (ball.x + BALL_R > W) {
    ball.x = W - BALL_R;
    ball.dx = -Math.abs(ball.dx);
    SOUNDS.WALL();
  }
  if (ball.y - BALL_R < 0) {
    ball.y = BALL_R;
    ball.dy = Math.abs(ball.dy);
    SOUNDS.WALL();
    if (redHit && !paddleShrunk) {
      paddle.w = 40;
      paddleShrunk = true;
    }
  }

  // Paddle collision
  if (
    ball.dy > 0 &&
    ball.y + BALL_R >= paddle.y &&
    ball.y + BALL_R <= paddle.y + paddle.h + Math.abs(ball.dy) &&
    ball.x >= paddle.x &&
    ball.x <= paddle.x + paddle.w
  ) {
    ball.dy = -Math.abs(ball.dy);
    ball.y  = paddle.y - BALL_R;
    const rel = (ball.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2);
    ball.dx = rel * ball.speed * 1.2;
    if (Math.abs(ball.dx) < 0.5) ball.dx = ball.dx < 0 ? -0.5 : 0.5;
    SOUNDS.PADDLE();
  }

  // Brick collisions — one brick per frame, push ball out to prevent multi-hits
  for (let r = 0; r < BRICK_ROWS; r++) {
    for (let c = 0; c < BRICK_COLS; c++) {
      const b = bricks[r][c];
      if (!b.alive) continue;
      if (
        ball.x + BALL_R > b.x &&
        ball.x - BALL_R < b.x + BRICK_W &&
        ball.y + BALL_R > b.y &&
        ball.y - BALL_R < b.y + BRICK_H
      ) {
        const overlapLeft   = (ball.x + BALL_R) - b.x;
        const overlapRight  = (b.x + BRICK_W)  - (ball.x - BALL_R);
        const overlapTop    = (ball.y + BALL_R) - b.y;
        const overlapBottom = (b.y + BRICK_H)  - (ball.y - BALL_R);
        const minOverlapX   = Math.min(overlapLeft, overlapRight);
        const minOverlapY   = Math.min(overlapTop, overlapBottom);

        if (minOverlapX < minOverlapY) {
          ball.dx = -ball.dx;
          ball.x += (overlapLeft < overlapRight) ? -overlapLeft : overlapRight;
        } else {
          ball.dy = -ball.dy;
          ball.y += (overlapTop < overlapBottom) ? -overlapTop : overlapBottom;
        }

        b.alive = false;
        scores[currentPlayer - 1] += b.pts;
        hitCount++;
        SOUNDS.BRICK();

        if (b.row <= 3 && b.row >= 2 && ball.speed < SPEED_ORANGE) setSpeed(SPEED_ORANGE);
        if (b.row <= 1) {
          redHit = true;
          if (ball.speed < SPEED_RED) setSpeed(SPEED_RED);
        }

        checkSpeedUp();
        updateHUD();

        if (bricksRemaining() === 0) {
          handleScreenClear();
          return;
        }
        return;
      }
    }
  }

  // Ball lost
  if (ball.y - BALL_R > H) {
    handleBallLost();
  }
}

function handleScreenClear() {
  const pi = currentPlayer - 1;
  screens[pi]++;
  SOUNDS.WIN();

  if (screens[pi] > 2) {
    state = 'win';
    msgEl.textContent = `Player ${currentPlayer} wins with ${scores[pi]} pts! SPACE or click to restart.`;
    return;
  }

  // Two-player transfer: P1 on last ball clears screen 1 → P2 gets a bonus 3rd screen
  if (players === 2 && currentPlayer === 1 && ballsLeft[0] === 1 && screens[0] === 2) {
    transferScreen = true;
  }

  resetRound();
  msgEl.textContent = `Screen ${screens[pi]}! Press SPACE or click to launch.`;
}

function handleBallLost() {
  const pi = currentPlayer - 1;
  SOUNDS.LOSE();

  // Two-player transfer: P1 drains last ball after clearing screen 1 → give P2 a 3rd screen
  if (players === 2 && currentPlayer === 1 && ballsLeft[0] === 1 && transferScreen) {
    screens[1] = Math.max(screens[1], 2);
    transferScreen = false;
  }

  ballsLeft[pi]--;
  updateHUD();

  if (ballsLeft[pi] <= 0) {
    if (players === 2 && currentPlayer === 1) {
      currentPlayer = 2;
      resetRound();
      state = 'playing';
      msgEl.textContent = `Player 2's turn! Press SPACE or click to launch.`;
      updateHUD();
      return;
    }
    state = 'gameover';
    msgEl.textContent = `Game Over! Score: ${scores[pi]}. SPACE or click to restart.`;
    return;
  }

  state = 'dead';
  msgEl.textContent = `Ball lost! ${ballsLeft[pi]} ball(s) left. Press SPACE to continue.`;
}

function nextBallOrPlayer() {
  if (state !== 'dead') return;
  resetBall();
  state = 'playing';
  msgEl.textContent = '';
}

function draw() {
  ctx.clearRect(0, 0, W, H);

  // Bricks
  for (let r = 0; r < BRICK_ROWS; r++) {
    for (let c = 0; c < BRICK_COLS; c++) {
      const b = bricks[r][c];
      if (!b.alive) continue;
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.roundRect(b.x, b.y, BRICK_W, BRICK_H, 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      ctx.fillRect(b.x, b.y, BRICK_W, 3);
    }
  }

  // Paddle
  ctx.fillStyle = '#4a90e2';
  ctx.beginPath();
  ctx.roundRect(paddle.x, paddle.y, paddle.w, paddle.h, 3);
  ctx.fill();

  // Ball
  ctx.fillStyle = '#e94560';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2);
  ctx.fill();

  // Idle overlay
  if (state === 'idle') {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 42px Courier New';
    ctx.textAlign = 'center';
    ctx.fillText('BREAKOUT', W / 2, H / 2 - 40);
    ctx.font = '16px Courier New';
    ctx.fillText('Press 1 for 1 Player', W / 2, H / 2 + 10);
    ctx.fillText('Press 2 for 2 Players', W / 2, H / 2 + 35);
    ctx.fillText('SPACE or click to start', W / 2, H / 2 + 65);
    ctx.textAlign = 'left';
  }
}

function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}

resetRound();
loop();
