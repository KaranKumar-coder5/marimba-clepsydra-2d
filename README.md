# G1003: Marimba Clepsydra

A polished, deterministic 2D HTML5 Canvas arcade puzzle game built with pure Vanilla JavaScript, CSS3, and the Web Audio API.

Control mallet-pitch clepsydra networks inside ancient percussion amphitheaters—timing musical gate openings to balance interconnected water vessels as **EBB** and **FLOOD** tide currents reverse, while avoiding off-beat **acoustic dampeners**.

---

## Game Overview

In **G1003: Marimba Clepsydra**, water-clock vessels are linked by gated stone aqueducts and controlled by tuned marimba bars (`C4`, `E4`, `G4`). Each mallet strike opens its matching gate for a controlled interval, letting water flow in the current tide direction.

To clear a stage, match every vessel's water level to its golden **Target Band** simultaneously and hold harmonic equilibrium before the countdown timer reaches zero.

---

## Features & Mechanics

- **Dynamic Water Clock Simulation**: Real-time water transfer between interconnected vessels, plus tide-driven aqueduct inlet (`FLOOD`) and outflow drain (`EBB`), animated wave surfaces, directional pipe currents, and surface splash particles.
- **Periodic Tide Reversals (`EBB` & `FLOOD`)**:
  - **EBB (`→`)**: Drives water outward along forward gate channels and drains through the outlet.
  - **FLOOD (`←`)**: Reverses all gate flow directions inward and feeds water from the aqueduct inlet.
  - Visual and audio reversal warnings alert you before every shift.
- **Musical Marimba Gate Control**: Each gate corresponds to a distinct rosewood bar and synthesized Web Audio API pitch (`1: C4`, `2: E4`, `3: G4`), with swinging mallet collision animation, open-interval timers, and cooldown protection against accidental double-triggers.
- **Rhythm Beat Indicator**: A live 4-beat metronome and visual beat rail reward accurate on-beat strikes with bonus points and harmonic shimmer.
- **Moving Off-Beat Acoustic Dampeners (Level 2)**: Patrolling overhead resonator drones telegraph an amber **WARNING** before clamping **ACTIVE** on off-beats—jamming and penalizing any gate struck while under interference.
- **Anti-Farming Progression & Full State Machine**: Main Menu, Instructions, Sound Settings, Pause/Resume, Level 1 Complete, Final Victory, and Game Over screens.

---

## Playable Levels

### Level 1 (`01`) — The First Rhythm *(Introductory)*
- **Time Limit**: `75s` | **Tide Cycle**: `10.0s` | **Tempo**: `75 BPM` | **Tolerance**: `±5.0%`
- **Arena**: Two connected vessels (**ALPHA**: `75% → 48%`, **OMEGA**: `25% → 50%`), one controllable gate (**Gate I / C4**), an aqueduct inlet, and an outflow drain.
- **Focus**: Learn mallet selection, timed gate openings, `EBB`/`FLOOD` flow reversal, and on-beat rhythm timing with no active dampeners.

### Level 2 (`02`) — The High-Pressure Finale *(Hard)*
- **Time Limit**: `90s` | **Tide Cycle**: `7.5s` | **Tempo**: `~83.3 BPM` | **Tolerance**: `±4.5%`
- **Arena**: Three interconnected vessels (**SOLIS**: `82% → 34%`, **LYRA**: `18% → 52%`, **NOCTIS**: `50% → 64%`) linked by **Gate I (C4)**, **Gate II (E4)**, and the grand bypass arch **Gate III (G4)**, plus **2 patrolling off-beat acoustic dampeners**.
- **Focus**: Coordinate multi-vessel routing across rapid tide reversals while dodging active off-beat dampeners.

---

## Controls

### Keyboard
| Key | Action |
| --- | --- |
| `1`, `2`, `3` | Select corresponding mallet / gate (`I`, `II`, `III`) |
| `Space` | Strike selected mallet |
| `P` or `Esc` | Pause / Resume gameplay |
| `R` | Restart current level |
| `M` | Toggle audio mute |

### Mouse
- Click any mallet bar or gate on the Canvas (or a mallet button in the bottom bar) to select it.
- Click the selected mallet/gate again—or click **STRIKE MALLET**—to activate it.

### Touch / Mobile
- Large touch-friendly **GATE I / II / III** selector buttons and a dedicated **STRIKE MALLET** button.
- On-screen **Pause**, **Restart**, and **Mute** buttons in the top HUD.

---

## Scoring System

| Action | Points |
| --- | --- |
| Helpful gate activation | `+50` |
| Accurate on-beat strike bonus | `+50` (`+100` total) |
| Matching a vessel's target level *(awarded once per vessel per level)* | `+250` |
| Level completion speed bonus | `15 × remaining seconds` |
| Counter-flow or empty/full gate activation | `-25` |
| Striking a gate during active dampener interference | `-75` |

---

## Technology Stack

- **HTML5 Canvas** (2D rendering context)
- **Vanilla JavaScript** (zero external dependencies or build steps)
- **CSS3** (responsive desktop & mobile HUD and menu overlays)
- **`requestAnimationFrame`** (clamped delta-time simulation & render loop)
- **Web Audio API** (procedural marimba synthesis, water-flow ambience, beat & hazard cues)

---

## Running Locally

1. **Direct Browser Open**:
   - Open `index.html` directly in any modern browser (Chrome, Firefox, Edge, or Safari).
2. **Local Static Server** *(optional)*:
   ```bash
   python -m http.server 8093
   ```
   Then open `http://localhost:8093/` in your browser.

---

## Project Folder Structure

```text
Marimba Clepsydra-2D/
├── index.html          # Main HTML entry point, HUD, overlays, and touch controls
├── style.css           # Responsive styling, theme variables, and mobile layout
├── README.md           # Project documentation
├── .gitignore          # Git exclusion rules
└── src/
    ├── audio.js        # Web Audio API marimba & ambient water/SFX synthesizer
    ├── levels.js       # Level 1 & Level 2 configurations, vessels, gates, dampeners
    ├── renderer.js     # HTML5 2D Canvas amphitheater, water, and mallet renderer
    └── game.js         # Core game loop, physics, collisions, scoring, and input
```

---

## GitHub Pages Deployment

Because the project uses static HTML, CSS, and dependency-free Vanilla JavaScript, it deploys directly to **GitHub Pages** with no build step:

1. Push the repository files to GitHub (e.g., on the `main` branch).
2. Open your repository on GitHub and go to **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
4. Select branch **`main`** and folder **`/ (root)`**, then click **Save**.
5. GitHub Pages will publish your live game at `https://<your-username>.github.io/<repo-name>/`.
