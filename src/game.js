(function (global) {
  "use strict";

  const { CANVAS_W, CANVAS_H, MALLETS, LEVELS } = global.ClepsydraData;

  const STATES = {
    MENU: "MENU",
    INSTRUCTIONS: "INSTRUCTIONS",
    SOUND: "SOUND",
    PLAYING: "PLAYING",
    PAUSED: "PAUSED",
    LEVEL_COMPLETE: "LEVEL_COMPLETE",
    VICTORY: "VICTORY",
    GAME_OVER: "GAME_OVER"
  };

  class MarimbaClepsydraGame {
    constructor() {
      this.canvas = document.getElementById("game-canvas");
      this.audio = new global.ClepsydraAudio();
      this.renderer = new global.ClepsydraRenderer(this.canvas);

      this.rafId = null;
      this.lastTimestamp = 0;

      this.state = {
        gameState: STATES.MENU,
        levelIndex: 0,
        levelConfig: null,
        score: 0,
        levelScore: 0,
        scoreBeforeLevel: 0,
        campaignScore: 0,
        timeRemaining: 0,
        elapsed: 0,
        tide: "EBB",
        tideTimer: 0,
        tideWarned: false,
        beatTimer: 0,
        beatPhase: 0,
        beatIndex: 0,
        lastBeatTriggered: -1,
        offBeatWarnedThisBeat: -1,
        offBeatWarning: false,
        offBeatActive: false,
        selectedMallet: 0,
        combo: 0,
        strikesTotal: 0,
        strikesOnBeat: 0,
        dampenerHits: 0,
        lockProgress: 0,
        vessels: [],
        gates: [],
        dampeners: [],
        malletAnims: [
          { swing: 0, hitFlash: 0 },
          { swing: 0, hitFlash: 0 },
          { swing: 0, hitFlash: 0 }
        ],
        particles: [],
        floatingTexts: []
      };

      this._cacheDom();
      this._bindEvents();
      this._showScreen(STATES.MENU);
      this._startLoop();
    }

    _cacheDom() {
      this.dom = {
        hud: document.getElementById("hud"),
        vesselStrip: document.getElementById("vessel-strip"),
        controlsBar: document.getElementById("controls-bar"),

        hudLevel: document.getElementById("hud-level"),
        hudScore: document.getElementById("hud-score"),
        hudTime: document.getElementById("hud-time"),
        hudTidePill: document.getElementById("hud-tide-pill"),
        hudTide: document.getElementById("hud-tide"),
        hudTideTimer: document.getElementById("hud-tide-timer"),
        hudMatched: document.getElementById("hud-matched"),
        hudHazardPill: document.getElementById("hud-hazard-pill"),
        hudHazard: document.getElementById("hud-hazard"),
        beatDots: Array.from(document.querySelectorAll(".beat-dot")),
        beatPhaseLabel: document.getElementById("beat-phase-label"),
        muteIconHud: document.getElementById("mute-icon-hud"),

        screens: {
          MENU: document.getElementById("screen-menu"),
          INSTRUCTIONS: document.getElementById("screen-instructions"),
          SOUND: document.getElementById("screen-sound"),
          PAUSED: document.getElementById("screen-pause"),
          LEVEL_COMPLETE: document.getElementById("screen-level-complete"),
          VICTORY: document.getElementById("screen-victory"),
          GAME_OVER: document.getElementById("screen-gameover")
        },

        malletBtns: [
          document.getElementById("btn-mallet-0"),
          document.getElementById("btn-mallet-1"),
          document.getElementById("btn-mallet-2")
        ],
        malletStates: [
          document.getElementById("mallet-state-0"),
          document.getElementById("mallet-state-1"),
          document.getElementById("mallet-state-2")
        ],
        btnStrike: document.getElementById("btn-strike"),

        btnToggleMuteMenu: document.getElementById("btn-toggle-mute-menu"),
        sliderVolume: document.getElementById("slider-volume"),
        btnToggleMetro: document.getElementById("btn-toggle-metro"),
        btnPauseSound: document.getElementById("btn-pause-sound"),

        l1Summary: document.getElementById("l1-summary"),
        l1Stats: document.getElementById("l1-stats"),
        victorySummary: document.getElementById("victory-summary"),
        victoryStats: document.getElementById("victory-stats"),
        gameoverReason: document.getElementById("gameover-reason"),
        gameoverStats: document.getElementById("gameover-stats")
      };
    }

    _bindEvents() {
      // Main menu buttons
      document.getElementById("btn-play-l1").addEventListener("click", () => {
        this.audio.ensureContext();
        this.startCampaign();
      });
      document.getElementById("btn-play-l2").addEventListener("click", () => {
        this.audio.ensureContext();
        this.state.campaignScore = 0;
        this.startLevel(1);
      });
      document.getElementById("btn-instructions").addEventListener("click", () => {
        this._showScreen(STATES.INSTRUCTIONS);
      });
      document.getElementById("btn-instr-back").addEventListener("click", () => {
        this._showScreen(STATES.MENU);
      });
      document.getElementById("btn-sound-settings").addEventListener("click", () => {
        this.audio.ensureContext();
        this._showScreen(STATES.SOUND);
      });
      document.getElementById("btn-sound-back").addEventListener("click", () => {
        this._showScreen(STATES.MENU);
      });

      // Sound settings
      this.dom.btnToggleMuteMenu.addEventListener("click", () => this.toggleMute());
      this.dom.sliderVolume.addEventListener("input", (e) => {
        this.audio.ensureContext();
        this.audio.setVolume(Number(e.target.value) / 100);
      });
      this.dom.btnToggleMetro.addEventListener("click", () => {
        this.audio.setMetronomeEnabled(!this.audio.metronomeEnabled);
        this._syncSoundUI();
      });
      document.getElementById("btn-test-chime").addEventListener("click", () => {
        this.audio.ensureContext();
        this.audio.playChord();
      });

      // HUD buttons
      document.getElementById("btn-mute-hud").addEventListener("click", () => this.toggleMute());
      document.getElementById("btn-restart-hud").addEventListener("click", () => this.restartLevel());
      document.getElementById("btn-pause-hud").addEventListener("click", () => this.togglePause());

      // Pause screen buttons
      document.getElementById("btn-resume").addEventListener("click", () => this.togglePause());
      document.getElementById("btn-pause-restart").addEventListener("click", () => this.restartLevel());
      this.dom.btnPauseSound.addEventListener("click", () => this.toggleMute());
      document.getElementById("btn-pause-menu").addEventListener("click", () => this.returnToMenu());

      // Result screen buttons
      document.getElementById("btn-next-level").addEventListener("click", () => this.startLevel(1));
      document.getElementById("btn-l1-retry").addEventListener("click", () => this.startCampaign());
      document.getElementById("btn-l1-menu").addEventListener("click", () => this.returnToMenu());

      document.getElementById("btn-victory-replay").addEventListener("click", () => this.startCampaign());
      document.getElementById("btn-victory-retry-l2").addEventListener("click", () => {
        this.state.campaignScore = this.state.scoreBeforeLevel;
        this.startLevel(1);
      });
      document.getElementById("btn-victory-menu").addEventListener("click", () => this.returnToMenu());

      document.getElementById("btn-gameover-retry").addEventListener("click", () => this.restartLevel());
      document.getElementById("btn-gameover-menu").addEventListener("click", () => this.returnToMenu());

      // Touch / bottom mallet buttons
      this.dom.malletBtns.forEach((btn, idx) => {
        btn.addEventListener("click", () => {
          this.audio.ensureContext();
          if (this.state.gameState !== STATES.PLAYING) return;
          const gate = this.state.gates[idx];
          if (!gate || !gate.unlocked) {
            this._spawnFloatingText(MALLETS[idx].x + 64, MALLETS[idx].y - 16, "SEALED IN LEVEL 1", "#b8a799");
            return;
          }
          if (this.state.selectedMallet === idx) {
            this.strikeSelectedMallet();
          } else {
            this.selectMallet(idx);
          }
        });
      });

      this.dom.btnStrike.addEventListener("click", () => {
        this.audio.ensureContext();
        this.strikeSelectedMallet();
      });

      // Canvas click / pointer support (click mallet/bar or gate directly)
      this.canvas.addEventListener("pointerdown", (e) => {
        this.audio.ensureContext();
        if (this.state.gameState !== STATES.PLAYING) return;
        const pos = this._clientToCanvas(e.clientX, e.clientY);
        this._handleCanvasClick(pos.x, pos.y);
      });

      // Keyboard controls
      window.addEventListener("keydown", (e) => {
        if (e.repeat) return; // Prevent accidental multiple activations from held key
        const key = e.key.toLowerCase();

        if (key === "m") {
          this.toggleMute();
          return;
        }

        if (key === "p" || key === "escape") {
          if (this.state.gameState === STATES.PLAYING || this.state.gameState === STATES.PAUSED) {
            e.preventDefault();
            this.togglePause();
          }
          return;
        }

        if (key === "r") {
          if (
            this.state.gameState === STATES.PLAYING ||
            this.state.gameState === STATES.PAUSED ||
            this.state.gameState === STATES.GAME_OVER
          ) {
            e.preventDefault();
            this.restartLevel();
          }
          return;
        }

        if (this.state.gameState !== STATES.PLAYING) return;

        if (key === "1" || key === "2" || key === "3") {
          this.audio.ensureContext();
          this.selectMallet(Number(key) - 1);
        } else if (e.code === "Space") {
          e.preventDefault();
          this.audio.ensureContext();
          this.strikeSelectedMallet();
        }
      });

      // Auto-pause if tab hidden while playing
      document.addEventListener("visibilitychange", () => {
        if (document.hidden && this.state.gameState === STATES.PLAYING) {
          this.togglePause();
        }
      });
    }

    _clientToCanvas(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const scale = Math.min(rect.width / CANVAS_W, rect.height / CANVAS_H);
      const drawW = CANVAS_W * scale;
      const drawH = CANVAS_H * scale;
      const offsetX = rect.left + (rect.width - drawW) / 2;
      const offsetY = rect.top + (rect.height - drawH) / 2;
      return {
        x: (clientX - offsetX) / scale,
        y: (clientY - offsetY) / scale
      };
    }

    _handleCanvasClick(cx, cy) {
      // Check marimba bars (select on first click, strike if already selected)
      for (let i = 0; i < MALLETS.length; i++) {
        const m = MALLETS[i];
        if (cx >= m.x - 10 && cx <= m.x + m.w + 26 && cy >= m.y - 45 && cy <= m.y + m.h + 16) {
          const gate = this.state.gates[i];
          if (!gate || !gate.unlocked) {
            this._spawnFloatingText(m.x + m.w / 2, m.y - 20, "SEALED IN LEVEL 1", "#b8a799");
            return;
          }
          if (this.state.selectedMallet === i) {
            this.strikeSelectedMallet();
          } else {
            this.selectMallet(i);
          }
          return;
        }
      }

      // Check direct click on a Gate circle
      for (let i = 0; i < this.state.gates.length; i++) {
        const g = this.state.gates[i];
        if (!g.unlocked) continue;
        const dist = Math.hypot(cx - g.x, cy - g.y);
        if (dist <= 38) {
          if (this.state.selectedMallet === g.malletIndex) {
            this.strikeSelectedMallet();
          } else {
            this.selectMallet(g.malletIndex);
          }
          return;
        }
      }
    }

    startCampaign() {
      this.state.campaignScore = 0;
      this.startLevel(0);
    }

    startLevel(levelIdx) {
      const cfg = LEVELS[levelIdx];
      if (!cfg) return;

      const s = this.state;
      s.levelIndex = levelIdx;
      s.levelConfig = cfg;
      s.levelScore = 0;
      s.scoreBeforeLevel = s.campaignScore;
      s.score = s.scoreBeforeLevel;
      s.timeRemaining = cfg.timeLimit;
      s.elapsed = 0;
      s.tide = "EBB";
      s.tideTimer = cfg.tideInterval;
      s.tideWarned = false;
      s.beatTimer = 0;
      s.beatPhase = 0;
      s.beatIndex = 0;
      s.lastBeatTriggered = -1;
      s.offBeatWarnedThisBeat = -1;
      s.offBeatWarning = false;
      s.offBeatActive = false;
      s.selectedMallet = 0;
      s.combo = 0;
      s.strikesTotal = 0;
      s.strikesOnBeat = 0;
      s.dampenerHits = 0;
      s.lockProgress = 0;
      s.particles = [];
      s.floatingTexts = [];
      s.malletAnims.forEach((m) => {
        m.swing = 0;
        m.hitFlash = 0;
      });

      s.vessels = cfg.vessels.map((v) => ({
        ...v,
        level: v.startLevel,
        matched: Math.abs(v.startLevel - v.target) <= cfg.tolerance,
        scoredOnce: false
      }));

      s.gates = cfg.gates.map((g) => ({
        ...g,
        isOpen: false,
        openTimer: 0,
        cooldownTimer: 0,
        openAnim: 0,
        lastFlowActive: false,
        dampenerStatus: "NONE"
      }));

      s.dampeners = cfg.dampeners.map((d) => ({
        ...d,
        x: (d.minX + d.maxX) / 2
      }));

      this._buildVesselStrip();
      this._showScreen(STATES.PLAYING);
      this._updateHud();
    }

    restartLevel() {
      if (!this.state.levelConfig) return;
      this.audio.setWaterFlowIntensity(0);
      this.state.campaignScore = this.state.scoreBeforeLevel;
      this.startLevel(this.state.levelIndex);
    }

    returnToMenu() {
      this.audio.setWaterFlowIntensity(0);
      this.state.levelConfig = null;
      this._showScreen(STATES.MENU);
    }

    togglePause() {
      if (this.state.gameState === STATES.PLAYING) {
        this.audio.setWaterFlowIntensity(0);
        this._showScreen(STATES.PAUSED);
      } else if (this.state.gameState === STATES.PAUSED) {
        this._showScreen(STATES.PLAYING);
      }
    }

    toggleMute() {
      this.audio.ensureContext();
      this.audio.setMuted(!this.audio.muted);
      this._syncSoundUI();
    }

    _syncSoundUI() {
      const muted = this.audio.muted;
      this.dom.muteIconHud.textContent = muted ? "🔇" : "🔊";
      this.dom.btnToggleMuteMenu.textContent = muted ? "MUTED" : "ENABLED";
      this.dom.btnPauseSound.textContent = muted ? "SOUND: OFF" : "SOUND: ON";
      this.dom.btnToggleMetro.textContent = this.audio.metronomeEnabled ? "ON" : "OFF";
    }

    selectMallet(idx) {
      const gate = this.state.gates[idx];
      if (!gate || !gate.unlocked) {
        this._spawnFloatingText(MALLETS[idx].x + 64, MALLETS[idx].y - 16, "SEALED IN LEVEL 1", "#b8a799");
        return;
      }
      this.state.selectedMallet = idx;
      this.audio.playMarimba(MALLETS[idx].freq, false);
      this.state.malletAnims[idx].hitFlash = 0.14;
      this._updateControlsBar();
    }

    strikeSelectedMallet() {
      if (this.state.gameState !== STATES.PLAYING) return;
      const idx = this.state.selectedMallet;
      const gate = this.state.gates[idx];
      const mallet = MALLETS[idx];
      if (!gate || !gate.unlocked) return;

      // Prevent accidental multiple activations while gate is already open or in cooldown
      if (gate.isOpen || gate.cooldownTimer > 0) {
        this._spawnFloatingText(gate.x, gate.y - 44, gate.isOpen ? "GATE ALREADY OPEN" : "COOLDOWN", "#b8a799");
        return;
      }

      // Swing mallet animation & collision burst at marimba bar
      this.state.malletAnims[idx].swing = 1.0;
      this.state.malletAnims[idx].hitFlash = 0.28;
      this.state.strikesTotal++;

      // Check off-beat Acoustic Dampener interference
      if (gate.dampenerStatus === "ACTIVE") {
        this.state.dampenerHits++;
        this.state.combo = 0;
        this._addScore(-75);
        gate.cooldownTimer = 0.55; // Brief jam penalty
        this.audio.playDampenedThud();
        this._spawnBurst(gate.x, gate.y, "#ef5360", 14);
        this._spawnFloatingText(gate.x, gate.y - 46, "DAMPENED! -75", "#ef5360");
        this._updateHud();
        return;
      }

      // Check rhythm accuracy (on-beat window)
      const phase = this.state.beatPhase;
      const onBeat = phase <= 0.24 || phase >= 0.76;
      if (onBeat) {
        this.state.strikesOnBeat++;
        this.state.combo++;
      } else {
        this.state.combo = 0;
      }

      this.audio.playMarimba(mallet.freq, onBeat);
      this._spawnRing(mallet.x + mallet.w / 2, mallet.y + mallet.h / 2, mallet.color);

      // Evaluate whether opening this gate moves water usefully
      const srcIdx = this.state.tide === "EBB" ? gate.from : gate.to;
      const dstIdx = this.state.tide === "EBB" ? gate.to : gate.from;
      const src = this.state.vessels[srcIdx];
      const dst = this.state.vessels[dstIdx];

      const canMove = src.level > 0.5 && dst.level < 99.5;
      const srcNeedsLoss = src.level > src.target;
      const dstNeedsGain = dst.level < dst.target;
      const helpful = canMove && (srcNeedsLoss || dstNeedsGain);

      gate.isOpen = true;
      gate.openTimer = gate.openDuration;

      if (!canMove) {
        this._addScore(-25);
        this._spawnFloatingText(gate.x, gate.y - 46, "NO WATER TO FLOW -25", "#ff9e7d");
      } else if (helpful) {
        const base = 50;
        const beatBonus = onBeat ? 50 : 0;
        this._addScore(base + beatBonus);
        this._spawnBurst(gate.x, gate.y, onBeat ? "#f5c156" : "#38d9d4", 12);
        this._spawnFloatingText(
          gate.x,
          gate.y - 46,
          onBeat ? `ON-BEAT! +${base + beatBonus}` : `GATE OPEN +${base}`,
          onBeat ? "#f5c156" : "#5df2ec"
        );
      } else {
        this._addScore(-25);
        this._spawnFloatingText(gate.x, gate.y - 46, "COUNTER-FLOW -25", "#ff9e7d");
      }

      this._updateHud();
    }

    _addScore(delta) {
      this.state.levelScore = Math.max(0, this.state.levelScore + delta);
      this.state.score = Math.max(0, this.state.scoreBeforeLevel + this.state.levelScore);
    }

    _startLoop() {
      if (this.rafId !== null) return; // Prevent duplicate game loops
      const tick = (timestamp) => {
        if (!this.lastTimestamp) this.lastTimestamp = timestamp;
        const rawDt = (timestamp - this.lastTimestamp) / 1000;
        this.lastTimestamp = timestamp;
        const dt = Math.min(0.05, Math.max(0, rawDt));

        if (this.state.gameState === STATES.PLAYING) {
          this._update(dt);
        } else {
          // Gentle ambient animation on menu/overlays without advancing gameplay timers
          this.state.elapsed += dt * 0.4;
        }

        this.renderer.render(this.state);
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    _update(dt) {
      const s = this.state;
      const cfg = s.levelConfig;
      s.elapsed += dt;

      // 1. Countdown Timer
      s.timeRemaining = Math.max(0, s.timeRemaining - dt);
      if (s.timeRemaining <= 0) {
        this._triggerGameOver();
        return;
      }

      // 2. Beat Clock & Off-beat Dampener Timing
      s.beatTimer += dt;
      const totalBeats = Math.floor(s.beatTimer / cfg.beatPeriod);
      s.beatPhase = (s.beatTimer % cfg.beatPeriod) / cfg.beatPeriod;
      s.beatIndex = totalBeats % 4;

      if (totalBeats !== s.lastBeatTriggered) {
        s.lastBeatTriggered = totalBeats;
        this.audio.playBeatTick(s.beatIndex === 0);
      }

      const hasDampeners = s.dampeners.length > 0;
      s.offBeatWarning = hasDampeners && s.beatPhase >= 0.22 && s.beatPhase < 0.35;
      s.offBeatActive = hasDampeners && s.beatPhase >= 0.35 && s.beatPhase <= 0.65;

      if (s.offBeatWarning && s.offBeatWarnedThisBeat !== totalBeats) {
        s.offBeatWarnedThisBeat = totalBeats;
        this.audio.playDampenerWarn();
      }

      // 3. Tide Current Reversals
      s.tideTimer -= dt;
      if (!s.tideWarned && s.tideTimer <= cfg.tideWarningTime) {
        s.tideWarned = true;
        this.audio.playTideWarning();
      }
      if (s.tideTimer <= 0) {
        s.tide = s.tide === "EBB" ? "FLOOD" : "EBB";
        s.tideTimer += cfg.tideInterval;
        s.tideWarned = false;
        this.audio.playTideReverse(s.tide === "FLOOD");
        this._spawnFloatingText(
          CANVAS_W / 2,
          104,
          s.tide === "FLOOD" ? "TIDE REVERSED: FLOOD!" : "TIDE REVERSED: EBB!",
          s.tide === "FLOOD" ? "#5df2ec" : "#ffd06b"
        );
      }

      // 4. Move Acoustic Dampeners & Run Collision Checks Against Gates
      s.dampeners.forEach((d) => {
        const mid = (d.minX + d.maxX) / 2;
        const amp = (d.maxX - d.minX) / 2;
        d.x = mid + Math.sin(s.elapsed * d.speed * Math.PI + d.phase) * amp;
      });

      s.gates.forEach((g) => {
        if (!g.unlocked) return;
        let colliding = false;
        for (let i = 0; i < s.dampeners.length; i++) {
          const d = s.dampeners[i];
          if (Math.abs(d.x - g.x) <= d.radius + 22) {
            colliding = true;
            break;
          }
        }
        if (!colliding) {
          g.dampenerStatus = "NONE";
        } else if (s.offBeatActive) {
          g.dampenerStatus = "ACTIVE";
        } else if (s.offBeatWarning) {
          g.dampenerStatus = "WARNING";
        } else {
          g.dampenerStatus = "NONE";
        }
      });

      // 5. Update Gates, Water Flow Simulation & Splash Collisions
      let flowIntensity = 0;

      // Passive Inlet / Outlet tide flow
      if (s.tide === "FLOOD") {
        const iv = s.vessels[cfg.inletVessel];
        if (iv && iv.level < 100) {
          iv.level = Math.min(100, iv.level + cfg.inletRate * dt);
          flowIntensity = Math.max(flowIntensity, 0.35);
          if (Math.random() < 0.25) {
            this._spawnSplash(iv.x + 14, iv.y + 52, "#38d9d4");
          }
        }
      } else {
        const ov = s.vessels[cfg.outletVessel];
        if (ov && ov.level > 0) {
          ov.level = Math.max(0, ov.level - cfg.outletRate * dt);
          flowIntensity = Math.max(flowIntensity, 0.35);
        }
      }

      s.gates.forEach((g) => {
        if (!g.unlocked) return;

        if (g.isOpen) {
          g.openTimer -= dt;
          g.openAnim = Math.min(1, g.openAnim + dt * 7);

          const srcIdx = s.tide === "EBB" ? g.from : g.to;
          const dstIdx = s.tide === "EBB" ? g.to : g.from;
          const src = s.vessels[srcIdx];
          const dst = s.vessels[dstIdx];

          const maxTransfer = g.flowRate * dt;
          const available = Math.min(src.level, 100 - dst.level);
          const actual = Math.max(0, Math.min(maxTransfer, available));

          if (actual > 0.0001) {
            src.level -= actual;
            dst.level += actual;
            g.lastFlowActive = true;
            flowIntensity = 1.0;

            // Spawn water droplets colliding at destination water surface
            if (Math.random() < 0.45) {
              const waterTopY = dst.y + dst.h - (dst.level / 100) * (dst.h - 8);
              this._spawnSplash(dst.x + dst.w * (0.25 + Math.random() * 0.5), waterTopY, "#5df2ec");
            }
          } else {
            g.lastFlowActive = false;
          }

          if (g.openTimer <= 0) {
            g.isOpen = false;
            g.openTimer = 0;
            g.cooldownTimer = g.cooldownDuration;
            g.lastFlowActive = false;
          }
        } else {
          g.openAnim = Math.max(0, g.openAnim - dt * 7);
          if (g.cooldownTimer > 0) {
            g.cooldownTimer = Math.max(0, g.cooldownTimer - dt);
          }
        }
      });

      this.audio.setWaterFlowIntensity(flowIntensity);

      // 6. Vessel Target Matching & Anti-Farming Progression
      let allMatched = true;
      s.vessels.forEach((v) => {
        const inRange = Math.abs(v.level - v.target) <= cfg.tolerance;
        v.matched = inRange;
        if (!inRange) {
          allMatched = false;
        } else if (!v.scoredOnce) {
          v.scoredOnce = true;
          this._addScore(250);
          this.audio.playVesselMatched();
          this._spawnBurst(v.x + v.w / 2, v.y + v.h / 2, "#44d98a", 18);
          this._spawnFloatingText(v.x + v.w / 2, v.y + 38, "TARGET MATCHED +250!", "#44d98a");
        }
      });

      if (allMatched) {
        s.lockProgress += dt;
        if (s.lockProgress >= cfg.lockHoldRequired) {
          this._triggerLevelWin();
          return;
        }
      } else {
        s.lockProgress = Math.max(0, s.lockProgress - dt * 2.5);
      }

      // 7. Mallet Animations, Particles & Floating Text
      s.malletAnims.forEach((m) => {
        if (m.swing > 0) m.swing = Math.max(0, m.swing - dt * 5.2);
        if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - dt);
      });

      this._updateParticles(dt);
      this._updateHud();
    }

    _updateParticles(dt) {
      const s = this.state;
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const p = s.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          s.particles.splice(i, 1);
          continue;
        }
        if (p.kind === "ring") {
          p.r += dt * 110;
        } else {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += (p.gravity || 0) * dt;
        }
      }

      for (let i = s.floatingTexts.length - 1; i >= 0; i--) {
        const ft = s.floatingTexts[i];
        ft.life -= dt;
        ft.y -= 34 * dt;
        if (ft.life <= 0) {
          s.floatingTexts.splice(i, 1);
        }
      }
    }

    _spawnSplash(x, y, color) {
      this.state.particles.push({
        kind: "dot",
        x,
        y,
        vx: (Math.random() - 0.5) * 60,
        vy: -35 - Math.random() * 45,
        gravity: 220,
        r: 2 + Math.random() * 2,
        color,
        life: 0.42,
        maxLife: 0.42
      });
    }

    _spawnBurst(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.25;
        const spd = 55 + Math.random() * 110;
        this.state.particles.push({
          kind: "dot",
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          gravity: 110,
          r: 2.5 + Math.random() * 2.5,
          color,
          life: 0.65,
          maxLife: 0.65
        });
      }
    }

    _spawnRing(x, y, color) {
      this.state.particles.push({
        kind: "ring",
        x,
        y,
        r: 14,
        color,
        life: 0.45,
        maxLife: 0.45
      });
    }

    _spawnFloatingText(x, y, text, color) {
      this.state.floatingTexts.push({
        x,
        y,
        text,
        color,
        life: 1.05,
        maxLife: 1.05
      });
    }

    _triggerLevelWin() {
      const s = this.state;
      this.audio.setWaterFlowIntensity(0);
      this.audio.playVictory();

      const timeBonus = Math.round(s.timeRemaining * 15);
      this._addScore(timeBonus);
      s.campaignScore = s.score;

      const accuracy = s.strikesTotal > 0 ? Math.round((s.strikesOnBeat / s.strikesTotal) * 100) : 100;
      const statsHtml = `
        <div class="stat-item"><span class="stat-k">Level Score</span><span class="stat-v">${s.levelScore}</span></div>
        <div class="stat-item"><span class="stat-k">Time Bonus</span><span class="stat-v">+${timeBonus}</span></div>
        <div class="stat-item"><span class="stat-k">On-Beat Accuracy</span><span class="stat-v">${accuracy}%</span></div>
        <div class="stat-item"><span class="stat-k">Total Score</span><span class="stat-v">${s.score}</span></div>
      `;

      if (s.levelIndex === 0) {
        this.dom.l1Summary.textContent = `You balanced both water-clock vessels with ${s.timeRemaining.toFixed(
          1
        )}s remaining.`;
        this.dom.l1Stats.innerHTML = statsHtml;
        this._showScreen(STATES.LEVEL_COMPLETE);
      } else {
        this.dom.victorySummary.textContent = `You conquered both amphitheaters and mastered the High-Pressure Finale with ${s.timeRemaining.toFixed(
          1
        )}s left!`;
        this.dom.victoryStats.innerHTML = statsHtml;
        this._showScreen(STATES.VICTORY);
      }
    }

    _triggerGameOver() {
      const s = this.state;
      this.audio.setWaterFlowIntensity(0);
      this.audio.playGameOver();

      const matchedCount = s.vessels.filter((v) => v.matched).length;
      const totalVessels = s.vessels.length;
      this.dom.gameoverReason.textContent = `Countdown reached 0 before all vessels held harmonic equilibrium. Matched ${matchedCount}/${totalVessels} vessels in Level ${s.levelConfig.code}.`;
      this.dom.gameoverStats.innerHTML = `
        <div class="stat-item"><span class="stat-k">Level</span><span class="stat-v">${s.levelConfig.code}</span></div>
        <div class="stat-item"><span class="stat-k">Score</span><span class="stat-v">${s.score}</span></div>
        <div class="stat-item"><span class="stat-k">Vessels Matched</span><span class="stat-v">${matchedCount}/${totalVessels}</span></div>
        <div class="stat-item"><span class="stat-k">Dampener Hits</span><span class="stat-v">${s.dampenerHits}</span></div>
      `;
      this._showScreen(STATES.GAME_OVER);
    }

    _showScreen(nextState) {
      this.state.gameState = nextState;
      Object.entries(this.dom.screens).forEach(([key, el]) => {
        el.classList.toggle("active", key === nextState);
      });

      const showGameplayChrome =
        nextState === STATES.PLAYING ||
        nextState === STATES.PAUSED ||
        nextState === STATES.LEVEL_COMPLETE ||
        nextState === STATES.VICTORY ||
        nextState === STATES.GAME_OVER;

      this.dom.hud.classList.toggle("hidden", !showGameplayChrome);
      this.dom.vesselStrip.classList.toggle("hidden", !showGameplayChrome);
      this.dom.controlsBar.classList.toggle("hidden", !showGameplayChrome);
      this._syncSoundUI();
    }

    _buildVesselStrip() {
      this.dom.vesselStrip.innerHTML = this.state.vessels
        .map(
          (v, idx) => `
          <div class="vessel-chip" id="vessel-chip-${idx}">
            <span class="vessel-chip-name">${v.name}</span>
            <span class="vessel-chip-val" id="vessel-val-${idx}">${Math.round(v.level)}%</span>
            <span class="vessel-chip-target">/ TGT ${v.target}%</span>
          </div>`
        )
        .join("");
    }

    _updateHud() {
      const s = this.state;
      const cfg = s.levelConfig;
      if (!cfg) return;

      this.dom.hudLevel.textContent = cfg.code;
      this.dom.hudScore.textContent = String(s.score);

      const secs = Math.ceil(s.timeRemaining);
      this.dom.hudTime.textContent = `${secs} SECONDS`;
      this.dom.hudTime.classList.toggle("low", secs <= 15);

      const isFlood = s.tide === "FLOOD";
      this.dom.hudTide.textContent = isFlood ? "FLOOD ←" : "EBB →";
      this.dom.hudTideTimer.textContent = `${s.tideTimer.toFixed(1)}s`;
      this.dom.hudTidePill.classList.toggle("tide-flood", isFlood);
      this.dom.hudTidePill.classList.toggle("tide-ebb", !isFlood);

      const matched = s.vessels.filter((v) => v.matched).length;
      this.dom.hudMatched.textContent = `${matched}/${s.vessels.length}`;

      // Hazard pill
      const anyActive = s.gates.some((g) => g.unlocked && g.dampenerStatus === "ACTIVE");
      const anyWarn = s.gates.some((g) => g.unlocked && g.dampenerStatus === "WARNING");
      this.dom.hudHazardPill.classList.remove("hazard-clear", "hazard-warn", "hazard-active");
      if (anyActive) {
        this.dom.hudHazardPill.classList.add("hazard-active");
        this.dom.hudHazard.textContent = "ACTIVE!";
      } else if (anyWarn) {
        this.dom.hudHazardPill.classList.add("hazard-warn");
        this.dom.hudHazard.textContent = "WARNING";
      } else {
        this.dom.hudHazardPill.classList.add("hazard-clear");
        this.dom.hudHazard.textContent = s.dampeners.length ? "CLEAR" : "NONE";
      }

      // Beat indicator
      this.dom.beatDots.forEach((dot, i) => {
        dot.classList.toggle("active", i === s.beatIndex && !s.offBeatActive);
        dot.classList.toggle("offbeat", i === s.beatIndex && s.offBeatActive);
      });
      this.dom.beatPhaseLabel.textContent = s.offBeatActive ? "OFF" : "ON";
      this.dom.beatPhaseLabel.classList.toggle("off", s.offBeatActive);

      // Vessel chips
      s.vessels.forEach((v, idx) => {
        const chip = document.getElementById(`vessel-chip-${idx}`);
        const val = document.getElementById(`vessel-val-${idx}`);
        if (chip && val) {
          val.textContent = `${Math.round(v.level)}%`;
          chip.classList.toggle("matched", v.matched);
        }
      });

      this._updateControlsBar();
    }

    _updateControlsBar() {
      const s = this.state;
      this.dom.malletBtns.forEach((btn, idx) => {
        const gate = s.gates[idx];
        const unlocked = Boolean(gate && gate.unlocked);
        btn.classList.toggle("locked", !unlocked);
        btn.classList.toggle("selected", unlocked && s.selectedMallet === idx);
        btn.classList.toggle("open-gate", unlocked && gate.isOpen);
        btn.classList.toggle("dampened", unlocked && gate.dampenerStatus === "ACTIVE");

        const stEl = this.dom.malletStates[idx];
        if (!unlocked) {
          stEl.textContent = "LEVEL 2";
        } else if (gate.dampenerStatus === "ACTIVE") {
          stEl.textContent = "DAMPENED!";
        } else if (gate.dampenerStatus === "WARNING") {
          stEl.textContent = "WARN!";
        } else if (gate.isOpen) {
          stEl.textContent = `OPEN ${gate.openTimer.toFixed(1)}s`;
        } else if (gate.cooldownTimer > 0) {
          stEl.textContent = "COOLDOWN";
        } else {
          stEl.textContent = "READY";
        }
      });
    }
  }

  window.addEventListener("DOMContentLoaded", () => {
    global.__clepsydraGame = new MarimbaClepsydraGame();
  });
})(window);
