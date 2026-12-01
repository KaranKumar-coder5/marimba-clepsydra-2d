(function (global) {
  "use strict";

  class ClepsydraRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.W = global.ClepsydraData.CANVAS_W;
      this.H = global.ClepsydraData.CANVAS_H;
      this.dust = Array.from({ length: 28 }, () => ({
        x: Math.random() * this.W,
        y: Math.random() * this.H,
        r: 1 + Math.random() * 2,
        speed: 8 + Math.random() * 14,
        alpha: 0.15 + Math.random() * 0.35
      }));
    }

    render(state) {
      const ctx = this.ctx;
      ctx.save();
      ctx.clearRect(0, 0, this.W, this.H);

      this._drawAmphitheaterBackdrop(ctx, state);

      if (state.levelConfig) {
        this._drawTideBanner(ctx, state);
        this._drawInletOutlet(ctx, state);
        this._drawPipes(ctx, state);
        this._drawVessels(ctx, state);
        this._drawGates(ctx, state);
        this._drawDampeners(ctx, state);
        this._drawMarimbaAndMallets(ctx, state);
        this._drawRhythmBar(ctx, state);
        this._drawParticles(ctx, state);
        this._drawFloatingTexts(ctx, state);
      }

      ctx.restore();
    }

    _drawAmphitheaterBackdrop(ctx, state) {
      // Sky / night-dusk amphitheater dome
      const bgGrad = ctx.createLinearGradient(0, 0, 0, this.H);
      bgGrad.addColorStop(0, "#1c1526");
      bgGrad.addColorStop(0.55, "#261d2e");
      bgGrad.addColorStop(1, "#18121d");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, this.W, this.H);

      // Subtle warm torchlight radial behind center stage
      const glow = ctx.createRadialGradient(this.W / 2, 260, 40, this.W / 2, 260, 560);
      glow.addColorStop(0, "rgba(245, 193, 86, 0.10)");
      glow.addColorStop(0.6, "rgba(56, 217, 212, 0.04)");
      glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, this.W, this.H);

      // Amphitheater stepped stone tiers (curved concentric arches)
      ctx.save();
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.ellipse(this.W / 2, 520, 620 - i * 65, 360 - i * 42, 0, Math.PI, Math.PI * 2);
        ctx.strokeStyle = `rgba(212, 169, 98, ${0.06 + i * 0.015})`;
        ctx.lineWidth = 16;
        ctx.stroke();
      }
      ctx.restore();

      // Left and right fluted stone columns with braziers
      const cols = [52, this.W - 52];
      cols.forEach((cx, idx) => {
        const colGrad = ctx.createLinearGradient(cx - 24, 0, cx + 24, 0);
        colGrad.addColorStop(0, "#2f2536");
        colGrad.addColorStop(0.5, "#4d3e52");
        colGrad.addColorStop(1, "#241c2a");
        ctx.fillStyle = colGrad;
        ctx.fillRect(cx - 22, 85, 44, 430);

        // Column capital & base
        ctx.fillStyle = "#8a683a";
        ctx.fillRect(cx - 30, 74, 60, 14);
        ctx.fillRect(cx - 30, 512, 60, 16);

        // Flickering torch flame on top of columns
        const flicker = Math.sin(state.elapsed * 9 + idx * 2.1) * 3;
        const flameGrad = ctx.createRadialGradient(cx, 54 + flicker, 2, cx, 54, 34);
        flameGrad.addColorStop(0, "rgba(255, 240, 175, 0.95)");
        flameGrad.addColorStop(0.45, "rgba(245, 150, 56, 0.55)");
        flameGrad.addColorStop(1, "rgba(245, 100, 30, 0)");
        ctx.fillStyle = flameGrad;
        ctx.beginPath();
        ctx.arc(cx, 54 + flicker * 0.4, 34, 0, Math.PI * 2);
        ctx.fill();
      });

      // Stage floor platform
      const floorGrad = ctx.createLinearGradient(0, 465, 0, this.H);
      floorGrad.addColorStop(0, "#35283a");
      floorGrad.addColorStop(0.18, "#251c29");
      floorGrad.addColorStop(1, "#140f18");
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, 465, this.W, this.H - 465);

      ctx.strokeStyle = "rgba(184, 137, 72, 0.55)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 465);
      ctx.lineTo(this.W, 465);
      ctx.stroke();

      // Floating amphitheater dust motes
      ctx.save();
      this.dust.forEach((d) => {
        const dy = (d.y - state.elapsed * d.speed) % this.H;
        const py = dy < 0 ? dy + this.H : dy;
        ctx.fillStyle = `rgba(255, 224, 160, ${d.alpha})`;
        ctx.beginPath();
        ctx.arc(d.x, py, d.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    _drawTideBanner(ctx, state) {
      const isFlood = state.tide === "FLOOD";
      const warning = state.tideTimer <= state.levelConfig.tideWarningTime;
      const boxW = 460;
      const boxH = 56;
      const bx = (this.W - boxW) / 2;
      const by = 18;

      ctx.save();
      ctx.fillStyle = isFlood ? "rgba(14, 52, 62, 0.9)" : "rgba(56, 36, 16, 0.9)";
      ctx.strokeStyle = warning
        ? Math.sin(state.elapsed * 18) > 0
          ? "#ffcf5a"
          : "#ef5360"
        : isFlood
          ? "#38d9d4"
          : "#f5c156";
      ctx.lineWidth = warning ? 3 : 2;
      this._roundRect(ctx, bx, by, boxW, boxH, 12);
      ctx.fill();
      ctx.stroke();

      // Title & direction arrows
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "800 18px 'Segoe UI', sans-serif";
      ctx.fillStyle = isFlood ? "#5df2ec" : "#ffd06b";
      const arrowText = isFlood ? "<<<  FLOOD CURRENT (INWARD)  <<<" : ">>>  EBB CURRENT (OUTWARD)  >>>";
      ctx.fillText(arrowText, this.W / 2, by + 21);

      // Tide reversal countdown progress bar
      const barW = boxW - 36;
      const barH = 7;
      const ratio = Math.max(0, Math.min(1, state.tideTimer / state.levelConfig.tideInterval));
      ctx.fillStyle = "rgba(0,0,0,0.45)";
      this._roundRect(ctx, bx + 18, by + 39, barW, barH, 4);
      ctx.fill();

      ctx.fillStyle = warning ? "#ef5360" : isFlood ? "#38d9d4" : "#f5c156";
      this._roundRect(ctx, bx + 18, by + 39, barW * ratio, barH, 4);
      ctx.fill();

      ctx.font = "700 11px 'Segoe UI', sans-serif";
      ctx.fillStyle = "#efe5d3";
      ctx.textAlign = "right";
      ctx.fillText(
        warning ? `REVERSING IN ${state.tideTimer.toFixed(1)}s!` : `SHIFT IN ${state.tideTimer.toFixed(1)}s`,
        bx + boxW - 18,
        by + 51
      );
      ctx.restore();
    }

    _drawInletOutlet(ctx, state) {
      const cfg = state.levelConfig;
      const inletVessel = state.vessels[cfg.inletVessel];
      const outletVessel = state.vessels[cfg.outletVessel];
      const isFlood = state.tide === "FLOOD";

      // INLET PIPE (Left -> inletVessel)
      if (inletVessel) {
        const iy = inletVessel.y + 52;
        const ixStart = 76;
        const ixEnd = inletVessel.x;
        this._drawPipeSegment(ctx, [{ x: ixStart, y: iy }, { x: ixEnd, y: iy }], isFlood, 1, state.elapsed, "#38d9d4");
        ctx.save();
        ctx.fillStyle = isFlood ? "#5df2ec" : "#8b8192";
        ctx.font = "800 11px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("AQUEDUCT INLET", (ixStart + ixEnd) / 2, iy - 16);
        ctx.fillText(isFlood ? `+${cfg.inletRate.toFixed(1)}%/s` : "SEALED (EBB)", (ixStart + ixEnd) / 2, iy + 22);
        ctx.restore();
      }

      // OUTLET PIPE (outletVessel -> Right drain)
      if (outletVessel) {
        const oy = outletVessel.y + outletVessel.h - 44;
        const oxStart = outletVessel.x + outletVessel.w;
        const oxEnd = this.W - 76;
        this._drawPipeSegment(ctx, [{ x: oxStart, y: oy }, { x: oxEnd, y: oy }], !isFlood, 1, state.elapsed, "#f5c156");
        ctx.save();
        ctx.fillStyle = !isFlood ? "#ffd06b" : "#8b8192";
        ctx.font = "800 11px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("OUTFLOW DRAIN", (oxStart + oxEnd) / 2, oy - 16);
        ctx.fillText(!isFlood ? `-${cfg.outletRate.toFixed(1)}%/s` : "SEALED (FLOOD)", (oxStart + oxEnd) / 2, oy + 22);
        ctx.restore();
      }
    }

    _drawPipes(ctx, state) {
      const isFlood = state.tide === "FLOOD";
      state.gates.forEach((gate) => {
        if (!gate.unlocked || !gate.path || gate.path.length < 2) return;
        const dir = isFlood ? -1 : 1;
        this._drawPipeSegment(
          ctx,
          gate.path,
          gate.isOpen && gate.lastFlowActive,
          dir,
          state.elapsed,
          isFlood ? "#38d9d4" : "#f5c156"
        );
      });
    }

    _drawPipeSegment(ctx, pts, flowing, dir, elapsed, flowColor) {
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Outer bronze casing
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.strokeStyle = "#5c452d";
      ctx.lineWidth = 22;
      ctx.stroke();

      // Inner dark channel
      ctx.strokeStyle = "#171c26";
      ctx.lineWidth = 14;
      ctx.stroke();

      if (flowing) {
        // Luminous water stream
        ctx.strokeStyle = "rgba(42, 185, 204, 0.85)";
        ctx.lineWidth = 10;
        ctx.stroke();

        // Animated dashed pulse chevrons showing exact flow direction
        ctx.setLineDash([12, 14]);
        ctx.lineDashOffset = -dir * elapsed * 90;
        ctx.strokeStyle = flowColor;
        ctx.lineWidth = 5;
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawVessels(ctx, state) {
      const cfg = state.levelConfig;
      const allMatched = state.vessels.every((v) => v.matched);

      state.vessels.forEach((v) => {
        const { x, y, w, h, level, target, matched } = v;
        const tol = cfg.tolerance;

        ctx.save();

        // Vessel pedestal
        ctx.fillStyle = "#3a2c40";
        ctx.strokeStyle = "#9b723b";
        ctx.lineWidth = 2;
        this._roundRect(ctx, x - 12, y + h, w + 24, 18, 5);
        ctx.fill();
        ctx.stroke();

        // Harmonic Lock outer aura when all vessels match
        if (allMatched && state.lockProgress > 0) {
          ctx.shadowColor = "#44d98a";
          ctx.shadowBlur = 22;
        } else if (matched) {
          ctx.shadowColor = "rgba(68, 217, 138, 0.55)";
          ctx.shadowBlur = 14;
        }

        // Glass body background
        ctx.fillStyle = "rgba(13, 21, 30, 0.86)";
        ctx.strokeStyle = matched ? "#44d98a" : "#b88948";
        ctx.lineWidth = matched ? 3.5 : 2.5;
        this._roundRect(ctx, x, y, w, h, 14);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Clip interior to draw animated water
        ctx.save();
        this._roundRect(ctx, x + 3, y + 3, w - 6, h - 6, 11);
        ctx.clip();

        const fillRatio = Math.max(0, Math.min(1, level / 100));
        const waterTop = y + h - fillRatio * (h - 8);

        if (fillRatio > 0.005) {
          const waterGrad = ctx.createLinearGradient(0, waterTop, 0, y + h);
          if (matched) {
            waterGrad.addColorStop(0, "rgba(76, 240, 165, 0.92)");
            waterGrad.addColorStop(1, "rgba(20, 128, 102, 0.96)");
          } else {
            waterGrad.addColorStop(0, "rgba(66, 228, 224, 0.90)");
            waterGrad.addColorStop(1, "rgba(18, 98, 128, 0.96)");
          }

          ctx.beginPath();
          ctx.moveTo(x, y + h);
          const waveAmp = 3.2;
          for (let px = x; px <= x + w; px += 6) {
            const wave =
              Math.sin((px - x) * 0.065 + state.elapsed * 4.2 + v.id * 1.7) * waveAmp +
              Math.cos((px - x) * 0.11 - state.elapsed * 2.9) * 1.4;
            ctx.lineTo(px, waterTop + wave);
          }
          ctx.lineTo(x + w, y + h);
          ctx.closePath();
          ctx.fillStyle = waterGrad;
          ctx.fill();

          // Bright water crest highlight
          ctx.beginPath();
          for (let px = x; px <= x + w; px += 6) {
            const wave =
              Math.sin((px - x) * 0.065 + state.elapsed * 4.2 + v.id * 1.7) * waveAmp +
              Math.cos((px - x) * 0.11 - state.elapsed * 2.9) * 1.4;
            if (px === x) ctx.moveTo(px, waterTop + wave);
            else ctx.lineTo(px, waterTop + wave);
          }
          ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        // Target zone band inside vessel
        const bandTop = y + h - ((target + tol) / 100) * (h - 8);
        const bandBot = y + h - ((target - tol) / 100) * (h - 8);
        const targetY = y + h - (target / 100) * (h - 8);

        ctx.fillStyle = matched ? "rgba(68, 217, 138, 0.22)" : "rgba(245, 193, 86, 0.16)";
        ctx.fillRect(x, bandTop, w, bandBot - bandTop);

        ctx.setLineDash([6, 4]);
        ctx.strokeStyle = matched ? "#44d98a" : "#f5c156";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, targetY);
        ctx.lineTo(x + w, targetY);
        ctx.stroke();
        ctx.setLineDash([]);

        // Graduation tick marks
        ctx.strokeStyle = "rgba(255,255,255,0.22)";
        ctx.lineWidth = 1;
        for (let pct = 20; pct <= 80; pct += 20) {
          const ty = y + h - (pct / 100) * (h - 8);
          ctx.beginPath();
          ctx.moveTo(x + 4, ty);
          ctx.lineTo(x + 14, ty);
          ctx.moveTo(x + w - 14, ty);
          ctx.lineTo(x + w - 4, ty);
          ctx.stroke();
        }
        ctx.restore();

        // Vessel header & numeric readout
        ctx.textAlign = "center";
        ctx.font = "800 13px 'Segoe UI', sans-serif";
        ctx.fillStyle = "#d9cbb3";
        ctx.fillText(`VESSEL ${v.name}`, x + w / 2, y - 14);

        // Live percentage pill
        ctx.fillStyle = "rgba(18, 14, 24, 0.85)";
        this._roundRect(ctx, x + w / 2 - 34, y + 12, 68, 26, 6);
        ctx.fill();
        ctx.font = "800 15px 'Segoe UI', sans-serif";
        ctx.fillStyle = matched ? "#44d98a" : "#ffffff";
        ctx.fillText(`${Math.round(level)}%`, x + w / 2, y + 30);

        // Target badge on right edge
        const targetYOuter = y + h - (target / 100) * (h - 8);
        ctx.fillStyle = matched ? "#44d98a" : "#f5c156";
        ctx.font = "800 11px 'Segoe UI', sans-serif";
        ctx.textAlign = "left";
        ctx.fillText(`TGT ${target}%`, x + w + 8, targetYOuter + 4);

        if (matched) {
          ctx.textAlign = "center";
          ctx.fillStyle = "#44d98a";
          ctx.font = "800 12px 'Segoe UI', sans-serif";
          ctx.fillText("LOCKED ✓", x + w / 2, y + h - 12);
        }

        ctx.restore();
      });

      // Harmonic equilibrium lock-in bar if all matched
      if (allMatched && state.lockProgress > 0) {
        const ratio = Math.min(1, state.lockProgress / cfg.lockHoldRequired);
        ctx.save();
        ctx.fillStyle = "rgba(16, 40, 30, 0.92)";
        ctx.strokeStyle = "#44d98a";
        ctx.lineWidth = 2;
        this._roundRect(ctx, this.W / 2 - 140, 92, 280, 26, 13);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#44d98a";
        this._roundRect(ctx, this.W / 2 - 134, 98, 268 * ratio, 14, 7);
        ctx.fill();

        ctx.fillStyle = "#ffffff";
        ctx.font = "800 11px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("HARMONIC RESONANCE LOCKING...", this.W / 2, 109);
        ctx.restore();
      }
    }

    _drawGates(ctx, state) {
      state.gates.forEach((g) => {
        if (!g.unlocked) return;

        const isSelected = state.selectedMallet === g.malletIndex;
        const r = 30;

        ctx.save();

        // Dampener warning / active halo on the gate
        if (g.dampenerStatus === "ACTIVE") {
          ctx.beginPath();
          ctx.arc(g.x, g.y, r + 14 + Math.sin(state.elapsed * 20) * 3, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(239, 83, 96, 0.28)";
          ctx.fill();
          ctx.strokeStyle = "#ef5360";
          ctx.lineWidth = 3;
          ctx.stroke();
        } else if (g.dampenerStatus === "WARNING") {
          ctx.beginPath();
          ctx.arc(g.x, g.y, r + 12, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(245, 193, 86, 0.22)";
          ctx.fill();
          ctx.strokeStyle = "#f5c156";
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }

        // Gate housing
        ctx.beginPath();
        ctx.arc(g.x, g.y, r, 0, Math.PI * 2);
        ctx.fillStyle = g.isOpen ? "#133d45" : "#2d2133";
        ctx.fill();
        ctx.strokeStyle = g.isOpen ? "#38d9d4" : isSelected ? "#f5c156" : "#9c7844";
        ctx.lineWidth = isSelected || g.isOpen ? 3.5 : 2;
        ctx.stroke();

        // Animated sliding valve shutters inside circle
        ctx.save();
        ctx.beginPath();
        ctx.arc(g.x, g.y, r - 3, 0, Math.PI * 2);
        ctx.clip();
        const gap = g.openAnim * (r - 2);
        ctx.fillStyle = "#7a5b35";
        ctx.fillRect(g.x - r, g.y - r, r * 2, r - gap);
        ctx.fillRect(g.x - r, g.y + gap, r * 2, r - gap);
        ctx.restore();

        // Open timer radial arc
        if (g.isOpen) {
          const pct = Math.max(0, g.openTimer / g.openDuration);
          ctx.beginPath();
          ctx.arc(g.x, g.y, r + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
          ctx.strokeStyle = "#38d9d4";
          ctx.lineWidth = 4;
          ctx.stroke();
        }

        // Label
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#ffffff";
        ctx.font = "900 13px 'Segoe UI', sans-serif";
        ctx.fillText(`${g.malletIndex + 1}:${g.note}`, g.x, g.y);

        // Status tag underneath
        ctx.font = "800 10px 'Segoe UI', sans-serif";
        if (g.dampenerStatus === "ACTIVE") {
          ctx.fillStyle = "#ff7c87";
          ctx.fillText("DAMPENED!", g.x, g.y + r + 14);
        } else if (g.dampenerStatus === "WARNING") {
          ctx.fillStyle = "#ffd06b";
          ctx.fillText("WARN!", g.x, g.y + r + 14);
        } else if (g.isOpen) {
          ctx.fillStyle = "#5df2ec";
          ctx.fillText("OPEN", g.x, g.y + r + 14);
        } else if (g.cooldownTimer > 0) {
          ctx.fillStyle = "#b8a799";
          ctx.fillText("COOLDOWN", g.x, g.y + r + 14);
        } else {
          ctx.fillStyle = "#d9cbb3";
          ctx.fillText(`GATE ${g.label}`, g.x, g.y + r + 14);
        }

        ctx.restore();
      });
    }

    _drawDampeners(ctx, state) {
      if (!state.dampeners || state.dampeners.length === 0) return;

      // Overhead rail
      ctx.save();
      ctx.strokeStyle = "rgba(184, 137, 72, 0.45)";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(360, 134);
      ctx.lineTo(840, 134);
      ctx.stroke();

      state.dampeners.forEach((d) => {
        const isWarn = state.offBeatWarning;
        const isActive = state.offBeatActive;

        // Vertical acoustic interference cone below dampener
        const coneGrad = ctx.createLinearGradient(d.x, d.y, d.x, 430);
        if (isActive) {
          coneGrad.addColorStop(0, "rgba(239, 83, 96, 0.45)");
          coneGrad.addColorStop(1, "rgba(239, 83, 96, 0.03)");
        } else if (isWarn) {
          coneGrad.addColorStop(0, "rgba(245, 193, 86, 0.34)");
          coneGrad.addColorStop(1, "rgba(245, 193, 86, 0.02)");
        } else {
          coneGrad.addColorStop(0, "rgba(169, 107, 255, 0.14)");
          coneGrad.addColorStop(1, "rgba(169, 107, 255, 0.0)");
        }

        ctx.fillStyle = coneGrad;
        ctx.beginPath();
        ctx.moveTo(d.x - 14, d.y + 16);
        ctx.lineTo(d.x + 14, d.y + 16);
        ctx.lineTo(d.x + d.radius, 430);
        ctx.lineTo(d.x - d.radius, 430);
        ctx.closePath();
        ctx.fill();

        // Dampener drone body
        ctx.beginPath();
        ctx.arc(d.x, d.y, 19, 0, Math.PI * 2);
        ctx.fillStyle = isActive ? "#8c1d2d" : isWarn ? "#7d5418" : "#3a254d";
        ctx.fill();
        ctx.strokeStyle = isActive ? "#ef5360" : isWarn ? "#f5c156" : "#a96bff";
        ctx.lineWidth = 3;
        ctx.stroke();

        // Inner acoustic emblem
        ctx.fillStyle = "#ffffff";
        ctx.font = "900 13px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(isActive ? "✕" : isWarn ? "!" : "◎", d.x, d.y + 1);
      });
      ctx.restore();
    }

    _drawRhythmBar(ctx, state) {
      const cfg = state.levelConfig;
      const barW = 420;
      const barH = 14;
      const bx = (this.W - barW) / 2;
      const by = 488;
      const phase = state.beatPhase; // 0..1 within beat

      ctx.save();
      ctx.fillStyle = "rgba(15, 11, 20, 0.86)";
      ctx.strokeStyle = "rgba(212, 169, 98, 0.4)";
      ctx.lineWidth = 1.5;
      this._roundRect(ctx, bx, by, barW, barH, 7);
      ctx.fill();
      ctx.stroke();

      // Safe ON-BEAT zones at edges (0..0.25 and 0.75..1.0)
      ctx.fillStyle = "rgba(245, 193, 86, 0.28)";
      ctx.fillRect(bx + 2, by + 2, barW * 0.22, barH - 4);
      ctx.fillRect(bx + barW * 0.78, by + 2, barW * 0.22 - 2, barH - 4);

      // OFF-BEAT Dampener zone in middle (Level 2)
      if (cfg.dampeners.length > 0) {
        ctx.fillStyle = state.offBeatActive
          ? "rgba(239, 83, 96, 0.72)"
          : state.offBeatWarning
            ? "rgba(245, 193, 86, 0.45)"
            : "rgba(169, 107, 255, 0.26)";
        ctx.fillRect(bx + barW * 0.34, by + 2, barW * 0.32, barH - 4);
      }

      // Moving beat cursor
      const cursorX = bx + phase * barW;
      ctx.fillStyle = "#ffffff";
      ctx.shadowColor = "#f5c156";
      ctx.shadowBlur = 8;
      this._roundRect(ctx, cursorX - 4, by - 3, 8, barH + 6, 4);
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.font = "700 10px 'Segoe UI', sans-serif";
      ctx.fillStyle = "#cbbda5";
      ctx.textAlign = "left";
      ctx.fillText("ON-BEAT", bx, by - 6);
      if (cfg.dampeners.length > 0) {
        ctx.textAlign = "center";
        ctx.fillStyle = state.offBeatActive ? "#ff828e" : "#caa2ff";
        ctx.fillText("OFF-BEAT DAMPENER", bx + barW / 2, by - 6);
      }
      ctx.textAlign = "right";
      ctx.fillStyle = "#cbbda5";
      ctx.fillText("ON-BEAT", bx + barW, by - 6);

      ctx.restore();
    }

    _drawMarimbaAndMallets(ctx, state) {
      const mallets = global.ClepsydraData.MALLETS;

      // Wooden marimba frame
      ctx.save();
      ctx.fillStyle = "#2b1b14";
      ctx.strokeStyle = "#8f6234";
      ctx.lineWidth = 3;
      this._roundRect(ctx, 295, 526, 610, 108, 14);
      ctx.fill();
      ctx.stroke();

      // Acoustic brass resonator tubes underneath bars
      mallets.forEach((m, idx) => {
        const gate = state.gates[idx];
        const unlocked = gate && gate.unlocked;
        const tubeH = 44 - idx * 6;
        ctx.fillStyle = unlocked ? "#7c5e2c" : "#3a2f2a";
        this._roundRect(ctx, m.x + m.w * 0.32, m.y + m.h - 2, m.w * 0.36, tubeH, 6);
        ctx.fill();
      });

      mallets.forEach((m, idx) => {
        const gate = state.gates[idx];
        const unlocked = gate && gate.unlocked;
        const selected = state.selectedMallet === idx;
        const mState = state.malletAnims[idx];

        // Marimba rosewood bar
        ctx.save();
        if (selected && unlocked) {
          ctx.shadowColor = m.color;
          ctx.shadowBlur = 18;
        }
        const barGrad = ctx.createLinearGradient(m.x, m.y, m.x, m.y + m.h);
        if (!unlocked) {
          barGrad.addColorStop(0, "#3a323b");
          barGrad.addColorStop(1, "#251f26");
        } else if (mState.hitFlash > 0) {
          barGrad.addColorStop(0, "#fff2c2");
          barGrad.addColorStop(1, m.color);
        } else {
          barGrad.addColorStop(0, "#8c4a27");
          barGrad.addColorStop(1, "#4f2512");
        }
        ctx.fillStyle = barGrad;
        ctx.strokeStyle = !unlocked
          ? "rgba(255,255,255,0.14)"
          : selected
            ? "#ffd875"
            : "#b88948";
        ctx.lineWidth = selected ? 3 : 1.8;
        this._roundRect(ctx, m.x, m.y, m.w, m.h, 8);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Bar labels
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = unlocked ? "#fff4dc" : "#807582";
        ctx.font = "900 14px 'Segoe UI', sans-serif";
        ctx.fillText(unlocked ? `[${m.key}] ${m.note}` : `LOCKED (L2)`, m.x + m.w / 2, m.y + m.h / 2);

        // Animated physical Mallet swinging above bar
        if (unlocked) {
          const swingAngle = -0.45 + mState.swing * 0.52; // rests raised (-0.45 rad), swings down to collide (+0.07)
          const pivotX = m.x + m.w + 18;
          const pivotY = m.y - 26;
          ctx.save();
          ctx.translate(pivotX, pivotY);
          ctx.rotate(swingAngle);

          // Mallet shaft
          ctx.strokeStyle = selected ? "#f3d49b" : "#b89668";
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(-m.w * 0.56, 12);
          ctx.stroke();

          // Mallet yarn/rubber head
          ctx.beginPath();
          ctx.arc(-m.w * 0.58, 12, 11, 0, Math.PI * 2);
          ctx.fillStyle = selected ? m.color : "#c97b42";
          ctx.fill();
          ctx.strokeStyle = "#fff1cc";
          ctx.lineWidth = 1.8;
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      });

      ctx.restore();
    }

    _drawParticles(ctx, state) {
      ctx.save();
      state.particles.forEach((p) => {
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.globalAlpha = alpha;
        if (p.kind === "ring") {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 2.5;
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.fill();
        }
      });
      ctx.restore();
    }

    _drawFloatingTexts(ctx, state) {
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      state.floatingTexts.forEach((ft) => {
        const alpha = Math.max(0, Math.min(1, ft.life / ft.maxLife));
        ctx.globalAlpha = alpha;
        ctx.font = "900 16px 'Segoe UI', sans-serif";
        ctx.fillStyle = "#0b0810";
        ctx.fillText(ft.text, ft.x + 1.5, ft.y + 1.5);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
      });
      ctx.restore();
    }

    _roundRect(ctx, x, y, w, h, r) {
      const radius = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.arcTo(x + w, y, x + w, y + h, radius);
      ctx.arcTo(x + w, y + h, x, y + h, radius);
      ctx.arcTo(x, y + h, x, y, radius);
      ctx.arcTo(x, y, x + w, y, radius);
      ctx.closePath();
    }
  }

  global.ClepsydraRenderer = ClepsydraRenderer;
})(window);
