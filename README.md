# Breakout

## Background

This is a browser-based clone of the classic Atari Breakout arcade game (1976). The original game was designed by Nolan Bushnell and Steve Bristow and famously prototyped by Steve Wozniak. The premise is simple: use a paddle to bounce a ball upward and destroy all the bricks on the screen without letting the ball fall past the paddle.

This implementation recreates the core Atari experience faithfully — including the color-coded brick rows, progressive ball speed increases, paddle shrinking mechanics, and a two-screen progression system. It also adds a two-player alternating mode and modern conveniences like mouse control, sound effects, and fullscreen support.

---

## How It Works

The game is built with vanilla HTML5 Canvas and JavaScript — no frameworks or dependencies required.

### File Structure

| File | Purpose |
|---|---|
| `index.html` | Game shell: canvas, HUD, buttons, and UI scripts |
| `breakout.js` | All game logic: physics, collision, state machine, rendering |
| `server.js` | Minimal Node.js HTTP server to serve the files locally |

### Game Loop

The game runs on `requestAnimationFrame`, calling `update()` then `draw()` every frame. `update()` handles all physics and state transitions; `draw()` renders the current state to the canvas.

### Brick Grid

8 rows × 14 columns of bricks are laid out at the top of the canvas. Each row has a color and point value:

| Rows | Color | Points |
|---|---|---|
| 1–2 | Red | 7 |
| 3–4 | Orange | 5 |
| 5–6 | Green | 3 |
| 7–8 | Yellow | 1 |

### Ball Physics

- The ball launches at a random angle within a ±60° cone upward.
- Paddle collisions use the relative hit position to control the rebound angle.
- Brick collisions use overlap detection to determine whether to flip `dx` or `dy`.

### Speed System

Ball speed increases at several trigger points, mimicking the original arcade behavior:

- **Base speed** (`4`) on launch
- Speeds up after **4 paddle hits** (if orange/red bricks haven't been hit yet)
- Speeds up to **orange speed** (`5`) when hitting orange or red rows
- Speeds up to **red speed** (`6`) when hitting red rows
- After **12 paddle hits**, locks to orange speed if not already faster

### Paddle Shrink

Once the ball reaches the top wall **after** hitting a red brick, the paddle width is cut in half (80px → 40px) for the rest of that ball life.

### Screens

Each player progresses through **2 screens** (brick layouts). Clearing both screens wins the game. In two-player mode, if Player 1 clears Screen 1 on their last ball, Player 2 is awarded a bonus third screen opportunity.

### Controls

| Input | Action |
|---|---|
| Mouse | Move paddle |
| Arrow Left / Right | Move paddle |
| Arrow Up / Space / Click | Launch ball |
| Space | Continue after ball lost |
| `1` / `2` | Start 1 or 2 player game |
| `F` | Toggle fullscreen |
| `M` | Toggle sound |

### Sound

Sound effects are generated procedurally using the Web Audio API — no audio files needed. Tones are played for paddle hits, wall bounces, brick breaks, ball loss, and screen clears. Sound can be toggled via the button or the `M` key.

### Running Locally

```bash
node server.js
```

Then open `http://localhost:3000` in a browser.

---

## Next Steps & Possible Tweaks

### Gameplay Changes
- **Lives system** — give players more or fewer starting balls (currently hardcoded to 3)
- **Power-ups** — drop items from destroyed bricks (wider paddle, multi-ball, slow ball, etc.)
- **Indestructible bricks** — add silver/gold bricks that require multiple hits or can't be broken
- **Difficulty levels** — adjust starting speed, brick count, or paddle size based on a selected difficulty
- **High score persistence** — save the top score to `localStorage` so it persists between sessions

### Visual Changes
- **Animations** — flash or explode bricks on hit instead of instantly removing them
- **Particle effects** — spawn small particles when a brick is destroyed
- **Background themes** — swap the black background for a starfield or gradient per screen
- **Ball trail** — render a fading trail behind the ball for a retro glow effect

### Structural Changes
- **Mobile / touch support** — map touch drag events to paddle movement for phone/tablet play
- **Configurable grid** — make `BRICK_ROWS`, `BRICK_COLS`, and `ROW_POINTS` editable from a settings menu
- **Level editor** — let players design custom brick layouts and save them as JSON
- **Online multiplayer** — replace the alternating two-player mode with real-time competition using WebSockets
