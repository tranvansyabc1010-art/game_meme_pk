(function () {
  window.MemePK = window.MemePK || {};

  class VFXSystem {
    constructor() {
      this.particles = [];
      this.rings = [];
      this.texts = [];
      this.afterimages = [];
      this.ultFlashTimer = 0;
      this.ultFlashDuration = 0.28;
      this.ultFlashColor = '#3dff7d';
      this.time = 0;
    }

    reset() {
      this.particles.length = 0;
      this.rings.length = 0;
      this.texts.length = 0;
      this.afterimages.length = 0;
      this.ultFlashTimer = 0;
    }

    triggerUltFlash(color, duration) {
      this.ultFlashColor = color || '#3dff7d';
      this.ultFlashDuration = duration || 0.34;
      this.ultFlashTimer = this.ultFlashDuration;
    }

    spawnAfterimage(sheetCanvas, fr, x, y, facing, scale, color) {
      this.afterimages.push({
        sheetCanvas,
        fr,
        x, y,
        facing,
        scale,
        color: color || '#3ddc84',
        life: 0,
        maxLife: 0.24
      });
    }

    spawnDashBurst(x, y, dir, color) {
      const col = color || '#73ffcb';
      for (let i = 0; i < 12; i++) {
        this.particles.push({
          x: x - dir * (Math.random() * 24),
          y: y - 35 - Math.random() * 115,
          vx: -dir * (180 + Math.random() * 320),
          vy: (Math.random() - 0.5) * 60,
          size: 7 + Math.random() * 7,
          life: 0,
          maxLife: 0.18 + Math.random() * 0.12,
          color: i % 2 === 0 ? '#ffffff' : col,
          gravity: 0,
          shape: 'streak'
        });
      }
      this.rings.push({
        x, y: y - 92,
        r: 12,
        maxR: 64,
        life: 0,
        maxLife: 0.18,
        color: col,
        flatY: 1
      });
    }

    spawnDoubleJumpRing(x, y, color) {
      const col = color || '#a5f3fc';
      this.rings.push({
        x, y: y - 2,
        r: 14,
        maxR: 92,
        life: 0,
        maxLife: 0.28,
        color: col,
        flatY: 0.28
      });
      for (let i = 0; i < 8; i++) {
        const ang = (Math.PI * 2 * i) / 8;
        this.particles.push({
          x: x + Math.cos(ang) * 18,
          y: y - 4,
          vx: Math.cos(ang) * (120 + Math.random() * 90),
          vy: 55 + Math.random() * 75,
          size: 4 + Math.random() * 3,
          life: 0,
          maxLife: 0.22 + Math.random() * 0.12,
          color: i % 2 === 0 ? '#ffffff' : col,
          gravity: 160,
          shape: 'circle'
        });
      }
    }

    spawnHitSpark(x, y, heavy, color) {
      const count = heavy ? 18 : 10;
      const baseColor = color || (heavy ? '#ffae42' : '#ffe47a');
      this.rings.push({
        x, y,
        r: heavy ? 14 : 8,
        maxR: heavy ? 92 : 52,
        life: 0,
        maxLife: heavy ? 0.28 : 0.2,
        color: baseColor,
        flatY: 1
      });
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
        const spd = (heavy ? 240 : 160) + Math.random() * (heavy ? 360 : 210);
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 40,
          size: (heavy ? 6 : 4) + Math.random() * 5,
          life: 0,
          maxLife: 0.22 + Math.random() * 0.18,
          color: i % 3 === 0 ? '#ffffff' : baseColor,
          gravity: 520,
          shape: 'spark'
        });
      }
    }

    spawnBlockSpark(x, y) {
      this.rings.push({
        x, y,
        r: 10,
        maxR: 62,
        life: 0,
        maxLife: 0.2,
        color: '#63d8ff',
        flatY: 1
      });
      for (let i = 0; i < 10; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 150 + Math.random() * 230;
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: 4 + Math.random() * 3,
          life: 0,
          maxLife: 0.18 + Math.random() * 0.12,
          color: i % 2 === 0 ? '#ffffff' : '#63d8ff',
          gravity: 160,
          shape: 'spark'
        });
      }
    }

    spawnWaterBurst(x, y, facing) {
      for (let i = 0; i < 14; i++) {
        const spd = 180 + Math.random() * 320;
        const spread = (Math.random() - 0.5) * 0.55;
        this.particles.push({
          x, y: y + (Math.random() - 0.5) * 32,
          vx: Math.cos(spread) * spd * facing,
          vy: Math.sin(spread) * spd - 80,
          size: 4 + Math.random() * 5,
          life: 0,
          maxLife: 0.28 + Math.random() * 0.24,
          color: i % 3 === 0 ? '#dff6ff' : '#53c6ff',
          gravity: 680,
          shape: 'circle'
        });
      }
    }

    spawnHammerSlam(x, y, accentColor) {
      const col = accentColor || '#58ff8a';
      this.rings.push({
        x, y: y - 2,
        r: 18,
        maxR: 185,
        life: 0,
        maxLife: 0.36,
        color: col,
        flatY: 0.28
      });
      this.rings.push({
        x, y: y - 2,
        r: 10,
        maxR: 130,
        life: 0,
        maxLife: 0.26,
        color: '#ffffff',
        flatY: 0.28
      });
      for (let i = 0; i < 20; i++) {
        const dir = Math.random() > 0.5 ? 1 : -1;
        this.particles.push({
          x: x + (Math.random() - 0.5) * 90,
          y: y - 4,
          vx: dir * (70 + Math.random() * 290),
          vy: -(180 + Math.random() * 360),
          size: 5 + Math.random() * 7,
          life: 0,
          maxLife: 0.38 + Math.random() * 0.28,
          color: i % 3 === 0 ? col : (i % 2 === 0 ? '#cbb697' : '#8f7d64'),
          gravity: 1180,
          shape: 'rock'
        });
      }
    }

    spawnAuraBurst(x, y, color) {
      const col = color || '#3dff7d';
      for (let i = 0; i < 18; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 80 + Math.random() * 220;
        this.particles.push({
          x: x + (Math.random() - 0.5) * 70,
          y: y - 40 - Math.random() * 110,
          vx: Math.cos(ang) * spd * 0.6,
          vy: -120 - Math.random() * 210,
          size: 4 + Math.random() * 6,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.22,
          color: i % 2 === 0 ? '#e6ffec' : col,
          gravity: -160,
          shape: 'circle'
        });
      }
    }

    spawnBrickShatter(x, y) {
      this.rings.push({
        x, y,
        r: 8,
        maxR: 68,
        life: 0,
        maxLife: 0.24,
        color: '#ff9e4f',
        flatY: 1
      });
      for (let i = 0; i < 16; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 120 + Math.random() * 340;
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 140,
          size: 6 + Math.random() * 7,
          life: 0,
          maxLife: 0.32 + Math.random() * 0.26,
          color: i % 3 === 0 ? '#f4b07e' : (i % 2 === 0 ? '#d94832' : '#9c2d1d'),
          gravity: 1120,
          shape: 'rock'
        });
      }
    }

    spawnBuddhaImpact(x, y, color) {
      const col = color || '#ffd166';
      [115, 195, 285].forEach((maxR, idx) => {
        this.rings.push({
          x, y: y - 2,
          r: 16,
          maxR: maxR,
          life: 0,
          maxLife: 0.32 + idx * 0.1,
          color: idx === 0 ? '#ffffff' : col,
          flatY: 0.28
        });
      });
      for (let i = 0; i < 28; i++) {
        const dir = Math.random() > 0.5 ? 1 : -1;
        this.particles.push({
          x: x + (Math.random() - 0.5) * 190,
          y: y - 4,
          vx: dir * (80 + Math.random() * 360),
          vy: -(220 + Math.random() * 440),
          size: 6 + Math.random() * 8,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.3,
          color: i % 3 === 0 ? '#ffffff' : (i % 2 === 0 ? col : '#b8925a'),
          gravity: 1050,
          shape: i % 3 === 0 ? 'circle' : 'rock'
        });
      }
    }

    spawnBulletImpact(x, y) {
      this.rings.push({
        x, y,
        r: 6,
        maxR: 48,
        life: 0,
        maxLife: 0.18,
        color: '#ffe066',
        flatY: 1
      });
      for (let i = 0; i < 8; i++) {
        const ang = (Math.PI * 2 * i) / 8 + (Math.random() - 0.5) * 0.3;
        const spd = 160 + Math.random() * 240;
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: 4 + Math.random() * 4,
          life: 0,
          maxLife: 0.16 + Math.random() * 0.1,
          color: i % 2 === 0 ? '#ffffff' : '#ffd166',
          gravity: 220,
          shape: 'spark'
        });
      }
      for (let i = 0; i < 6; i++) {
        this.particles.push({
          x: x + (Math.random() - 0.5) * 18,
          y: y + (Math.random() - 0.5) * 14,
          vx: (Math.random() - 0.5) * 90,
          vy: -40 - Math.random() * 75,
          size: 7 + Math.random() * 7,
          life: 0,
          maxLife: 0.34 + Math.random() * 0.2,
          color: '#cbd5e1',
          gravity: -60,
          shape: 'circle'
        });
      }
    }

    spawnOkStampImpact(x, y, color) {
      const col = color || '#ff4d6d';
      [110, 185, 265].forEach((maxR, idx) => {
        this.rings.push({
          x, y: y - 2,
          r: 18,
          maxR: maxR,
          life: 0,
          maxLife: 0.30 + idx * 0.1,
          color: idx % 2 === 0 ? col : '#ffffff',
          flatY: 0.26
        });
      });
      const palette = [col, '#ffffff', '#ffe066', '#ff8fa3', '#38bdf8'];
      for (let i = 0; i < 30; i++) {
        const dir = Math.random() > 0.5 ? 1 : -1;
        this.particles.push({
          x: x + (Math.random() - 0.5) * 180,
          y: y - 8,
          vx: dir * (90 + Math.random() * 350),
          vy: -(240 + Math.random() * 440),
          size: 5 + Math.random() * 7,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.32,
          color: palette[i % palette.length],
          gravity: 960,
          shape: i % 2 === 0 ? 'rock' : 'spark'
        });
      }
    }

    spawnDumbbellImpact(x, y) {
      this.rings.push({
        x, y,
        r: 12,
        maxR: 96,
        life: 0,
        maxLife: 0.28,
        color: '#e2e8f0',
        flatY: 1
      });
      for (let i = 0; i < 18; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 140 + Math.random() * 340;
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 120,
          size: 5 + Math.random() * 7,
          life: 0,
          maxLife: 0.30 + Math.random() * 0.24,
          color: i % 3 === 0 ? '#fde047' : (i % 2 === 0 ? '#94a3b8' : '#334155'),
          gravity: 1120,
          shape: i % 2 === 0 ? 'spark' : 'rock'
        });
      }
    }

    drawProjectiles(ctx, projectiles) {
      if (!projectiles || !projectiles.length) return;
      for (let i = 0; i < projectiles.length; i++) {
        const p = projectiles[i];
        const dir = p.vx >= 0 ? 1 : -1;

        if (p.kind === 'dumbbell') {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);

          // Metallic iron gym bar
          ctx.fillStyle = '#94a3b8';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.roundRect(-24, -5, 48, 10, 4);
          ctx.fill();
          ctx.stroke();

          // Heavy iron weight plates on both ends
          [-20, 20].forEach((px) => {
            ctx.fillStyle = '#1e293b';
            ctx.beginPath();
            ctx.roundRect(px - 10, -17, 20, 34, 5);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#475569';
            ctx.fillRect(px - 6, -13, 5, 26);

            ctx.fillStyle = '#e2e8f0';
            ctx.beginPath();
            ctx.roundRect(px > 0 ? px - 13 : px + 8, -11, 5, 22, 2);
            ctx.fill();
            ctx.stroke();
          });
          ctx.restore();
          continue;
        }

        if (p.kind === 'vortexhat') {
          ctx.save();
          ctx.translate(p.x, p.y);
          // Swirling gravity vortex halo
          const vg = ctx.createRadialGradient(0, 0, 8, 0, 0, 72);
          vg.addColorStop(0, 'rgba(34, 211, 238, 0.55)');
          vg.addColorStop(0.55, 'rgba(168, 85, 247, 0.28)');
          vg.addColorStop(1, 'rgba(168, 85, 247, 0)');
          ctx.fillStyle = vg;
          ctx.beginPath(); ctx.arc(0, 0, 72, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#67e8f9';
          ctx.lineWidth = 3;
          for (let k = 0; k < 2; k++) {
            const ang = this.time * 10 + k * Math.PI;
            ctx.beginPath();
            ctx.arc(0, 0, 38 + k * 14, ang, ang + Math.PI * 1.15);
            ctx.stroke();
          }
          ctx.strokeStyle = '#c084fc';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, 0, 56, -this.time * 9, -this.time * 9 + Math.PI * 1.2);
          ctx.stroke();
          // Spinning dark fedora hat with gold band
          ctx.rotate(Math.sin(this.time * 18) * 0.22);
          ctx.fillStyle = '#1e293b';
          ctx.strokeStyle = '#020617';
          ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.ellipse(0, 6, 26, 7.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(-14, 5); ctx.lineTo(-11, -11);
          ctx.quadraticCurveTo(0, -15, 11, -11);
          ctx.lineTo(14, 5);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fde047';
          ctx.fillRect(-13, 0, 26, 4);
          ctx.restore();
          continue;
        }

        if (p.kind === 'soccerball') {
          ctx.save();
          ctx.translate(p.x, p.y);
          // fiery red-gold speed trail
          const trG = ctx.createLinearGradient(-dir * 48, 0, 0, 0);
          trG.addColorStop(0, 'rgba(239, 68, 68, 0)');
          trG.addColorStop(1, 'rgba(253, 224, 71, 0.65)');
          ctx.fillStyle = trG;
          ctx.beginPath(); ctx.ellipse(-dir * 20, 0, 26, 13, 0, 0, Math.PI * 2); ctx.fill();

          ctx.rotate(p.rot * 1.15);
          ctx.fillStyle = '#f8fafc';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(0, 0, 19, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          // Classic black center pentagon + seam lines
          ctx.fillStyle = '#111827';
          ctx.beginPath();
          for (let k = 0; k < 5; k++) {
            const a = (Math.PI * 2 * k) / 5 - Math.PI / 2;
            const px = Math.cos(a) * 7.5, py = Math.sin(a) * 7.5;
            if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = '#111827'; ctx.lineWidth = 2;
          for (let k = 0; k < 5; k++) {
            const a = (Math.PI * 2 * k) / 5 - Math.PI / 2;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * 7.5, Math.sin(a) * 7.5);
            ctx.lineTo(Math.cos(a) * 18, Math.sin(a) * 18);
            ctx.stroke();
          }
          ctx.restore();
          continue;
        }

        if (p.kind === 'tornado') {
          ctx.save();
          ctx.translate(p.x, p.y);
          // Swirling cyan-white cartoon tornado funnel
          for (let k = 0; k < 5; k++) {
            const ry = 46 - k * 21;
            const rx = 18 + k * 7;
            const wob = Math.sin(this.time * 18 + k * 1.4) * 5;
            ctx.fillStyle = k % 2 === 0 ? 'rgba(56, 189, 248, 0.58)' : 'rgba(186, 230, 253, 0.72)';
            ctx.strokeStyle = '#0ea5e9';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.ellipse(wob, ry, rx, 9.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
          // Bright inner spiraling wind lines
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(-12, 44);
          ctx.bezierCurveTo(22, 16, -24, -12, 16, -44);
          ctx.stroke();
          ctx.restore();
          continue;
        }

        if (p.kind === 'slipper') {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot * 1.4);
          // Golden honeycomb flip-flop boomerang!
          ctx.fillStyle = '#fde047';
          ctx.strokeStyle = '#713f12';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(-22, -12, 44, 24, 12);
          ctx.fill();
          ctx.stroke();
          // Strap
          ctx.strokeStyle = '#eab308';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(-4, -10);
          ctx.quadraticCurveTo(6, 0, -4, 10);
          ctx.stroke();
          // Honeycomb holes
          ctx.fillStyle = '#a16207';
          [[-12, -4], [-12, 4], [8, -4], [8, 4], [14, 0]].forEach((h) => {
            ctx.beginPath(); ctx.arc(h[0], h[1], 2.2, 0, Math.PI * 2); ctx.fill();
          });
          ctx.restore();
          continue;
        }

        if (p.kind === 'buttonmine') {
          ctx.save();
          ctx.translate(p.x, p.y);
          // Pulsing red danger radius ring when armed on the floor
          if (p.armed) {
            const pulse = 1 + 0.14 * Math.sin(this.time * 12);
            ctx.save();
            ctx.translate(0, 14);
            ctx.scale(pulse, 0.30 * pulse);
            ctx.fillStyle = 'rgba(239, 68, 68, 0.24)';
            ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, 0, 46, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          } else {
            ctx.rotate(p.rot * 0.4);
          }

          // Grey arcade pedestal base
          ctx.fillStyle = '#64748b';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(-22, -2, 44, 18, 6);
          ctx.fill();
          ctx.stroke();

          // Glossy chunky red dome button
          const pressBob = p.armed ? (Math.sin(this.time * 14) > 0.3 ? 2 : 0) : 0;
          const bGrad = ctx.createRadialGradient(-6, -12 + pressBob, 3, 0, -6 + pressBob, 20);
          bGrad.addColorStop(0, '#fca5a5');
          bGrad.addColorStop(0.45, '#ef4444');
          bGrad.addColorStop(1, '#991b1b');
          ctx.fillStyle = bGrad;
          ctx.beginPath();
          ctx.ellipse(0, -4 + pressBob, 18, 12, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
          ctx.beginPath();
          ctx.ellipse(-6, -9 + pressBob, 6, 3, -0.25, 0, Math.PI * 2);
          ctx.fill();

          if (p.armed) {
            ctx.font = '900 10px "Segoe UI", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#fef08a';
            ctx.strokeStyle = '#7f1d1d';
            ctx.lineWidth = 3;
            ctx.strokeText('LIZARD', 0, -20);
            ctx.fillText('LIZARD', 0, -20);
          }
          ctx.restore();
          continue;
        }

        if (p.kind === 'tailtrap') {
          ctx.save();
          ctx.translate(p.x, p.y);
          const wiggle = Math.sin(this.time * 20);

          // Lime warning glow on floor
          ctx.save();
          ctx.translate(0, 10);
          ctx.scale(1, 0.30);
          ctx.fillStyle = 'rgba(74, 222, 128, 0.28)';
          ctx.strokeStyle = 'rgba(34, 197, 94, 0.85)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, 38, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();

          // Cute detached wriggling green gecko tail
          ctx.save();
          ctx.rotate(wiggle * 0.22);
          ctx.fillStyle = '#4ade80';
          ctx.strokeStyle = '#14532d';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(-24, 2);
          ctx.quadraticCurveTo(-4, -14 - wiggle * 6, 20, -4 + wiggle * 5);
          ctx.quadraticCurveTo(28, 0, 18, 6 + wiggle * 4);
          ctx.quadraticCurveTo(-2, 4, -22, 10);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Pale cut-end band
          ctx.fillStyle = '#dcfce7';
          ctx.beginPath();
          ctx.ellipse(-23, 6, 4, 6, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();

          // Tiny comic wiggle lines
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(22, -12); ctx.lineTo(28, -16);
          ctx.moveTo(25, -4); ctx.lineTo(31, -5);
          ctx.stroke();
          ctx.restore();
          continue;
        }

        if (p.kind === 'carrot') {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.scale(dir, 1);

          // Fiery orange-gold supersonic wind cone + speed lines trailing behind
          const coneGrad = ctx.createLinearGradient(-72, 0, 28, 0);
          coneGrad.addColorStop(0, 'rgba(249, 115, 22, 0)');
          coneGrad.addColorStop(0.55, 'rgba(251, 146, 60, 0.55)');
          coneGrad.addColorStop(1, 'rgba(254, 240, 138, 0.85)');
          ctx.fillStyle = coneGrad;
          ctx.beginPath();
          ctx.moveTo(30, 0);
          ctx.lineTo(-68, -16);
          ctx.lineTo(-56, 0);
          ctx.lineTo(-68, 16);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-24, -12); ctx.lineTo(-62, -12);
          ctx.moveTo(-18, 12); ctx.lineTo(-54, 12);
          ctx.stroke();

          // 3 crisp green carrot leaves fanning at the tail
          ctx.fillStyle = '#22c55e';
          ctx.strokeStyle = '#14532d';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-16, -2);
          ctx.quadraticCurveTo(-34, -16, -40, -10);
          ctx.quadraticCurveTo(-30, -4, -16, 0);
          ctx.closePath();
          ctx.fill(); ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(-16, 2);
          ctx.quadraticCurveTo(-34, 16, -40, 10);
          ctx.quadraticCurveTo(-30, 4, -16, 0);
          ctx.closePath();
          ctx.fill(); ctx.stroke();

          ctx.fillStyle = '#4ade80';
          ctx.beginPath();
          ctx.moveTo(-16, 0);
          ctx.quadraticCurveTo(-38, -5, -44, 0);
          ctx.quadraticCurveTo(-38, 5, -16, 0);
          ctx.closePath();
          ctx.fill(); ctx.stroke();

          // Bright orange tapered carrot spearhead body
          const cGrad = ctx.createLinearGradient(0, -10, 0, 10);
          cGrad.addColorStop(0, '#fdba74');
          cGrad.addColorStop(0.45, '#f97316');
          cGrad.addColorStop(1, '#c2410c');
          ctx.fillStyle = cGrad;
          ctx.strokeStyle = '#18181b';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(30, 0);
          ctx.quadraticCurveTo(10, -10.5, -18, -8);
          ctx.quadraticCurveTo(-22, 0, -18, 8);
          ctx.quadraticCurveTo(10, 10.5, 30, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Specular highlight + ridge marks
          ctx.strokeStyle = '#fef3c7';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(14, -3.5); ctx.lineTo(-10, -4.5);
          ctx.stroke();
          ctx.strokeStyle = '#9a3412';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(4, -5); ctx.lineTo(2, 1);
          ctx.moveTo(-8, 1); ctx.lineTo(-10, 5);
          ctx.stroke();

          ctx.restore();
          continue;
        }

        if (p.kind === 'coffee') {
          ctx.save();
          ctx.fillStyle = 'rgba(180, 83, 9, 0.35)';
          ctx.beginPath();
          ctx.arc(p.x - dir * 18, p.y, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          // Straw
          ctx.strokeStyle = '#18181b';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(0, -14);
          ctx.lineTo(5, -28);
          ctx.lineTo(14, -30);
          ctx.stroke();
          // Cup body
          ctx.fillStyle = '#fef3c7';
          ctx.strokeStyle = '#18181b';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(-15, -14);
          ctx.lineTo(15, -14);
          ctx.lineTo(11, 18);
          ctx.lineTo(-11, 18);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Iced coffee liquid
          ctx.fillStyle = '#78350f';
          ctx.beginPath();
          ctx.moveTo(-13, -4);
          ctx.lineTo(13, -4);
          ctx.lineTo(10, 16);
          ctx.lineTo(-10, 16);
          ctx.closePath();
          ctx.fill();
          // Lid dome
          ctx.fillStyle = '#e2e8f0';
          ctx.beginPath();
          ctx.arc(0, -14, 15, Math.PI, 0);
          ctx.fill();
          ctx.stroke();
          // CF label
          ctx.fillStyle = '#fef08a';
          ctx.font = '900 11px "Segoe UI", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('CF', 0, 10);
          ctx.restore();
          continue;
        }

        if (p.kind === 'egg') {
          ctx.save();
          ctx.fillStyle = 'rgba(254, 240, 138, 0.45)';
          ctx.beginPath();
          ctx.arc(p.x - dir * 18, p.y, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          const rx = p.w * 0.48;
          const ry = p.h * 0.58;
          const eGrad = ctx.createRadialGradient(-rx * 0.3, -ry * 0.3, 2, 0, 0, ry * 1.1);
          eGrad.addColorStop(0, '#ffffff');
          eGrad.addColorStop(0.55, '#fef3c7');
          eGrad.addColorStop(1, '#f59e0b');
          ctx.fillStyle = eGrad;
          ctx.strokeStyle = '#18181b';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.85)';
          ctx.beginPath();
          ctx.ellipse(-rx * 0.32, -ry * 0.3, rx * 0.22, ry * 0.14, -0.45, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          continue;
        }

        if (p.kind === 'bullet') {
          // Glowing white-gold tracer streak
          ctx.save();
          const tGrad = ctx.createLinearGradient(p.x - dir * 88, p.y, p.x, p.y);
          tGrad.addColorStop(0, 'rgba(255, 224, 102, 0)');
          tGrad.addColorStop(0.65, 'rgba(255, 209, 102, 0.55)');
          tGrad.addColorStop(1, 'rgba(255, 255, 255, 0.92)');
          ctx.fillStyle = tGrad;
          ctx.beginPath();
          ctx.moveTo(p.x - dir * 88, p.y - 2);
          ctx.lineTo(p.x, p.y - 7);
          ctx.lineTo(p.x, p.y + 7);
          ctx.lineTo(p.x - dir * 88, p.y + 2);
          ctx.closePath();
          ctx.fill();
          ctx.restore();

          // Sleek comic brass bullet
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.scale(dir, 1);
          const hw = p.w / 2;
          const hh = p.h / 2;
          const bGrad = ctx.createLinearGradient(0, -hh, 0, hh);
          bGrad.addColorStop(0, '#fff3b0');
          bGrad.addColorStop(0.45, '#ffd166');
          bGrad.addColorStop(1, '#c97a16');
          ctx.fillStyle = bGrad;
          ctx.strokeStyle = '#141822';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(-hw, -hh);
          ctx.lineTo(hw * 0.2, -hh);
          ctx.quadraticCurveTo(hw * 1.15, -hh * 0.6, hw, 0);
          ctx.quadraticCurveTo(hw * 1.15, hh * 0.6, hw * 0.2, hh);
          ctx.lineTo(-hw, hh);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#ffffff';
          ctx.fillRect(-hw + 4, -hh + 2, p.w * 0.48, 3);
          ctx.restore();
          continue;
        }

        // Motion trail streaks
        ctx.save();
        ctx.fillStyle = 'rgba(255, 195, 120, 0.45)';
        ctx.fillRect(p.x - dir * 56, p.y - 10, dir * 48, 4);
        ctx.fillRect(p.x - dir * 42, p.y + 5, dir * 36, 4);
        ctx.restore();

        // Spinning comic red clay brick
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        const hw = p.w / 2;
        const hh = p.h / 2;
        ctx.fillStyle = '#c83e2b';
        ctx.strokeStyle = '#141822';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.roundRect(-hw, -hh, p.w, p.h, 4);
        ctx.fill();
        ctx.stroke();

        // Top highlight bevel
        ctx.fillStyle = '#ea6a52';
        ctx.fillRect(-hw + 4, -hh + 3, p.w - 8, 7);

        // Two brick holes
        ctx.fillStyle = '#751f14';
        ctx.beginPath();
        ctx.arc(-hw * 0.42, 3, 4.2, 0, Math.PI * 2);
        ctx.arc(hw * 0.42, 3, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    drawSkyDropFX(ctx, fighter) {
      if (!fighter || fighter.state !== 'skill' || fighter.activeSkill !== 'skill4') return;
      const def = fighter.getSkillDef ? fighter.getSkillDef('skill4') : null;
      if (!def || def.ultimateType !== 'skydrop') return;

      const f = fighter.frame;
      if (f < 1) return;

      const groundY = window.MemePK.Config.ARENA.GROUND_Y;
      const tx = fighter.skyDropX;
      const col = fighter.accentColor || '#ffd166';
      const fade = f >= 4 ? Math.max(0, 1 - ((f - 4) * 0.5 + fighter.frameTimer * def.fps * 0.5)) : 1;

      ctx.save();

      // 1. Vertical golden light pillar from heaven
      const pillarAlpha = (f === 3 ? 0.5 : (f === 2 ? 0.35 : 0.22)) * fade;
      const pGrad = ctx.createLinearGradient(tx - 165, 0, tx + 165, 0);
      pGrad.addColorStop(0, 'rgba(255, 209, 102, 0)');
      pGrad.addColorStop(0.5, f === 3 ? 'rgba(255, 244, 190, ' + pillarAlpha.toFixed(3) + ')' : 'rgba(255, 205, 70, ' + pillarAlpha.toFixed(3) + ')');
      pGrad.addColorStop(1, 'rgba(255, 209, 102, 0)');
      ctx.fillStyle = pGrad;
      ctx.fillRect(tx - 165, 0, 330, groundY + 6);

      // 2. Rotating golden mandala target ring on floor
      ctx.save();
      ctx.translate(tx, groundY + 2);
      ctx.scale(1, 0.26);
      ctx.rotate(this.time * (f === 3 ? 5.2 : 2.8));
      ctx.globalAlpha = 0.85 * fade;
      ctx.strokeStyle = col;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 0, def.aoeRadius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#fff5cc';
      ctx.lineWidth = 3;
      ctx.setLineDash([22, 14]);
      ctx.beginPath();
      ctx.arc(0, 0, def.aoeRadius * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * def.aoeRadius * 0.35, Math.sin(a) * def.aoeRadius * 0.35);
        ctx.lineTo(Math.cos(a) * def.aoeRadius * 0.96, Math.sin(a) * def.aoeRadius * 0.96);
        ctx.stroke();
      }
      ctx.restore();

      // 3. Glowing golden panda paw-print crater on the floor (Frames 3..5)
      if (f >= 3) {
        ctx.save();
        ctx.translate(tx, groundY + 4);
        ctx.scale(1, 0.28);
        ctx.globalAlpha = 0.88 * fade;

        // Radiating golden ground cracks
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 4;
        for (let i = 0; i < 8; i++) {
          const ang = (Math.PI * 2 * i) / 8 + 0.22;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * 90, Math.sin(ang) * 90);
          ctx.lineTo(Math.cos(ang + 0.08) * 145, Math.sin(ang + 0.08) * 145);
          ctx.lineTo(Math.cos(ang - 0.04) * 188, Math.sin(ang - 0.04) * 188);
          ctx.stroke();
        }

        // Main pad print + 4 toe prints
        ctx.fillStyle = 'rgba(255, 198, 70, 0.42)';
        ctx.strokeStyle = '#fff3bf';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(0, 6, 62, 46, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        const printToes = [[-64, -36], [-22, -52], [22, -52], [64, -36]];
        for (let i = 0; i < printToes.length; i++) {
          ctx.beginPath();
          ctx.ellipse(printToes[i][0], printToes[i][1], 20, 16, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      // 4. Colossal Comic Black & Gold Panda Paw dropping from the sky (Frames 2..5)
      if (f >= 2) {
        const startY = -260;
        const slamY = groundY - 122;
        let palmY = slamY;
        let palmAlpha = fade;
        if (f === 2) {
          const easeIn = Math.pow(Math.max(0, Math.min(1, fighter.skyDropProgress)), 2.2);
          palmY = startY + (slamY - startY) * easeIn;
        } else if (f >= 4) {
          palmY = slamY - (1 - fade) * 90;
        }

        ctx.save();
        ctx.translate(tx, palmY);
        ctx.globalAlpha = palmAlpha;

        // Falling golden comet flame streaks behind plunging paw (Frame 2)
        if (f === 2) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const streakXs = [-88, -44, 0, 44, 88];
          const streakHs = [150, 210, 250, 200, 145];
          for (let i = 0; i < streakXs.length; i++) {
            const sg = ctx.createLinearGradient(streakXs[i], -60, streakXs[i], -60 - streakHs[i]);
            sg.addColorStop(0, 'rgba(255, 245, 190, 0.92)');
            sg.addColorStop(0.45, 'rgba(255, 185, 36, 0.55)');
            sg.addColorStop(1, 'rgba(255, 140, 0, 0)');
            ctx.fillStyle = sg;
            ctx.beginPath();
            ctx.moveTo(streakXs[i] - 18, -50);
            ctx.lineTo(streakXs[i] + 18, -50);
            ctx.lineTo(streakXs[i], -60 - streakHs[i]);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }

        // Radiant golden halo behind panda paw
        const glow = ctx.createRadialGradient(0, -10, 24, 0, -10, 210);
        glow.addColorStop(0, 'rgba(255, 250, 210, 0.92)');
        glow.addColorStop(0.48, 'rgba(255, 196, 36, 0.48)');
        glow.addColorStop(1, 'rgba(255, 170, 0, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, -10, 210, 0, Math.PI * 2);
        ctx.fill();

        // Impact squash on slam frame (Frame 3)
        if (f === 3) {
          ctx.scale(1.10, 0.90);
        }

        const toeX = [-74, -26, 26, 74];
        const toeY = [46, 62, 62, 46];
        const toeR = [28, 30, 30, 28];

        // Sharp cartoon cream-gold bear claws peeking beneath the 4 toes
        ctx.fillStyle = '#fff6d6';
        ctx.strokeStyle = '#5e3b00';
        ctx.lineWidth = 3.5;
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.moveTo(toeX[i] - 11, toeY[i] + toeR[i] * 0.55);
          ctx.lineTo(toeX[i] + 11, toeY[i] + toeR[i] * 0.55);
          ctx.lineTo(toeX[i], toeY[i] + toeR[i] + 22);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        // Giant Black Furry Panda Arm & Paw silhouette with radiant gold rim
        ctx.fillStyle = '#171b24';
        ctx.strokeStyle = '#ffd54f';
        ctx.lineWidth = 5;
        ctx.shadowColor = '#ffb703';
        ctx.shadowBlur = 24;

        // Thick chunky panda forearm extending upward
        ctx.beginPath();
        ctx.moveTo(-78, -210);
        ctx.lineTo(78, -210);
        ctx.lineTo(86, -152);
        ctx.lineTo(100, -144);
        ctx.lineTo(88, -124);
        ctx.lineTo(96, -70);
        ctx.lineTo(-96, -70);
        ctx.lineTo(-88, -124);
        ctx.lineTo(-100, -144);
        ctx.lineTo(-86, -152);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Wide chubby bear paw body
        ctx.beginPath();
        ctx.roundRect(-112, -85, 224, 153, 74);
        ctx.fill();
        ctx.stroke();

        // 4 chunky rounded bear toe bumps arrayed in a downward arc
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.arc(toeX[i], toeY[i], toeR[i], 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // Re-fill interior junction cleanly so toes merge seamlessly into paw
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.roundRect(-108, -81, 216, 145, 70);
        ctx.fill();
        ctx.fillRect(-74, -206, 148, 138);

        // Subtle comic fur highlight streak on forearm
        ctx.fillStyle = '#2c3345';
        ctx.beginPath();
        ctx.roundRect(-60, -192, 26, 98, 13);
        ctx.fill();
        ctx.beginPath();
        ctx.roundRect(-78, -68, 22, 46, 11);
        ctx.fill();

        // Glowing warm coral-gold main bear paw pad (3-lobed bean/heart shape)
        const padGrad = ctx.createLinearGradient(0, -48, 0, 38);
        padGrad.addColorStop(0, '#ff9eb5');
        padGrad.addColorStop(1, '#ffd166');
        ctx.fillStyle = padGrad;
        ctx.strokeStyle = '#2a1218';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, -42);
        ctx.bezierCurveTo(38, -46, 66, -18, 62, 10);
        ctx.bezierCurveTo(58, 36, 28, 34, 16, 26);
        ctx.bezierCurveTo(6, 20, -6, 20, -16, 26);
        ctx.bezierCurveTo(-28, 34, -58, 36, -62, 10);
        ctx.bezierCurveTo(-66, -18, -38, -46, 0, -42);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // 4 chunky oval toe bean pads
        const beanGrad = ctx.createLinearGradient(0, 32, 0, 82);
        beanGrad.addColorStop(0, '#ffb3c6');
        beanGrad.addColorStop(1, '#ffe08a');
        ctx.fillStyle = beanGrad;
        for (let i = 0; i < 4; i++) {
          const rot = (i - 1.5) * -0.18;
          ctx.save();
          ctx.translate(toeX[i], toeY[i] + 2);
          ctx.rotate(rot);
          ctx.beginPath();
          ctx.ellipse(0, 0, 15, 19, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        // Sacred glowing golden mandala seal etched inside the main paw pad
        ctx.save();
        ctx.translate(0, -6);
        ctx.rotate(this.time * 2.4);
        ctx.strokeStyle = 'rgba(255, 252, 220, 0.92)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, 26, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 225, 110, 0.95)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 4; i++) {
          const a = (Math.PI * 2 * i) / 4;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 14, Math.sin(a) * 14);
          ctx.lineTo(Math.cos(a) * 32, Math.sin(a) * 32);
          ctx.stroke();
        }
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.restore();
      }

      ctx.restore();
    }

    spawnEggSplat(x, y) {
      this.rings.push({ x, y, r: 10, maxR: 78, life: 0, maxLife: 0.32, color: '#facc15', flatY: 0.72 });
      for (let i = 0; i < 16; i++) {
        const ang = (Math.PI * 2 * i) / 16 + (Math.random() - 0.5) * 0.3;
        const spd = 120 + Math.random() * 240;
        const isShell = i % 3 === 0;
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 90,
          size: isShell ? (5 + Math.random() * 4) : (6 + Math.random() * 5),
          life: 0,
          maxLife: 0.36 + Math.random() * 0.22,
          color: isShell ? '#ffffff' : (i % 2 === 0 ? '#fde047' : '#f59e0b'),
          gravity: 820,
          shape: isShell ? 'rock' : 'circle'
        });
      }
    }

    spawnFeatherBurst(x, y, facing) {
      for (let i = 0; i < 14; i++) {
        this.particles.push({
          x: x - facing * (10 + Math.random() * 24),
          y: y - 40 - Math.random() * 90,
          vx: -facing * (80 + Math.random() * 220),
          vy: -60 - Math.random() * 140,
          size: 5 + Math.random() * 4,
          life: 0,
          maxLife: 0.48 + Math.random() * 0.34,
          color: i % 4 === 0 ? '#fef3c7' : '#ffffff',
          gravity: 160,
          shape: 'circle'
        });
      }
    }

    spawnDuckStampedeImpact(x, y, color) {
      const col = color || '#fb7185';
      this.rings.push({ x, y: y - 6, r: 22, maxR: 220, life: 0, maxLife: 0.48, color: '#fde047', flatY: 0.28 });
      this.rings.push({ x, y: y - 6, r: 16, maxR: 165, life: 0, maxLife: 0.36, color: col, flatY: 0.28 });
      for (let i = 0; i < 26; i++) {
        const ang = Math.PI + (Math.random() - 0.5) * Math.PI * 1.1;
        const spd = 160 + Math.random() * 380;
        this.particles.push({
          x: x + (Math.random() - 0.5) * 140,
          y: y - 10,
          vx: Math.cos(ang) * spd * 0.6 + (Math.random() - 0.5) * 280,
          vy: -160 - Math.random() * 340,
          size: 6 + Math.random() * 6,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.35,
          color: i % 3 === 0 ? '#fde047' : (i % 3 === 1 ? '#fb7185' : '#ffffff'),
          gravity: 680,
          shape: i % 4 === 0 ? 'rock' : 'circle'
        });
      }
    }

    drawDuckStampedeFX(ctx, fighter) {
      if (!fighter || fighter.state !== 'skill' || fighter.activeSkill !== 'skill4') return;
      const def = fighter.getSkillDef ? fighter.getSkillDef('skill4') : null;
      if (!def || def.ultimateType !== 'duckstampede') return;

      const f = fighter.frame;
      if (f < 1) return;

      const groundY = window.MemePK.Config.ARENA.GROUND_Y;
      const tx = fighter.skyDropX;
      const fade = f >= 4 ? Math.max(0, 1 - ((f - 4) * 0.45 + fighter.frameTimer * def.fps * 0.5)) : 1;

      ctx.save();
      ctx.globalAlpha = fade;

      // Ground pink-gold target domain seal
      const sealPulse = 1 + 0.08 * Math.sin(this.time * 16);
      ctx.save();
      ctx.translate(tx, groundY + 2);
      ctx.scale(sealPulse, 0.28 * sealPulse);
      const sg = ctx.createRadialGradient(0, 0, 15, 0, 0, 165);
      sg.addColorStop(0, 'rgba(251, 113, 133, 0.45)');
      sg.addColorStop(0.7, 'rgba(253, 224, 71, 0.32)');
      sg.addColorStop(1, 'rgba(251, 113, 133, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(0, 0, 165, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 0, 132, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      if (f === 1) {
        ctx.font = '900 32px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fef08a';
        ctx.strokeStyle = '#18181b';
        ctx.lineWidth = 6;
        ctx.strokeText('👉👈', tx, groundY - 22);
        ctx.fillText('👉👈', tx, groundY - 22);
      }

      // Giant Rubber Ducky plummeting from the sky & squashing on frame 3!
      if (f >= 2) {
        const prog = f === 2 ? Math.max(0.05, Math.min(1, fighter.skyDropProgress)) : 1;
        const dropY = f === 2
          ? (-180 + (groundY - 58 - (-180)) * Math.pow(prog, 2.2))
          : (groundY - 58);
        const sqX = f >= 3 ? (f === 3 ? 1.24 : 1.08) : 0.92;
        const sqY = f >= 3 ? (f === 3 ? 0.72 : 0.92) : 1.12;

        ctx.save();
        ctx.translate(tx, dropY);
        ctx.scale(sqX, sqY);

        // Chubby yellow body
        const bGrad = ctx.createRadialGradient(-28, -28, 12, 0, 0, 112);
        bGrad.addColorStop(0, '#fef08a');
        bGrad.addColorStop(0.55, '#facc15');
        bGrad.addColorStop(1, '#ca8a04');
        ctx.fillStyle = bGrad;
        ctx.strokeStyle = '#18181b';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.ellipse(0, 10, 96, 62, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Tail tuft
        ctx.beginPath();
        ctx.moveTo(-78, -6);
        ctx.quadraticCurveTo(-118, -32, -88, -42);
        ctx.quadraticCurveTo(-72, -30, -64, -18);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Head
        ctx.beginPath();
        ctx.arc(38, -48, 52, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Side wing
        ctx.fillStyle = '#eab308';
        ctx.beginPath();
        ctx.ellipse(-6, 12, 42, 24, -0.18, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Glossy anime eyes + blush
        ctx.fillStyle = '#fb7185';
        ctx.globalAlpha = fade * 0.65;
        ctx.beginPath(); ctx.ellipse(26, -34, 10, 6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(66, -34, 10, 6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = fade;

        ctx.fillStyle = '#111827';
        ctx.beginPath(); ctx.arc(34, -52, 8.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(62, -52, 8.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(31, -55, 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(59, -55, 3.2, 0, Math.PI * 2); ctx.fill();

        // Orange beak
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.ellipse(50, -34, 24, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.restore();
      }

      ctx.restore();
    }

    spawnKickSlash(x, y, facing, color) {
      const col = color || '#38bdf8';
      this.rings.push({ x, y, r: 10, maxR: 62, life: 0, maxLife: 0.20, color: col, flatY: 0.55 });
      for (let i = 0; i < 8; i++) {
        this.particles.push({
          x: x - facing * (Math.random() * 24),
          y: y + (Math.random() - 0.5) * 44,
          vx: facing * (190 + Math.random() * 260),
          vy: (Math.random() - 0.5) * 140,
          size: 5 + Math.random() * 4,
          life: 0,
          maxLife: 0.2 + Math.random() * 0.1,
          color: i % 2 === 0 ? '#ffffff' : col,
          gravity: 0,
          shape: 'streak'
        });
      }
    }

    drawKickArcFX(ctx, fighter) {
      if (!fighter || fighter.state !== 'skill' || fighter.activeSkill !== 'kick') return;
      if (fighter.frame < 2 || fighter.frame > 3) return;
      const col = fighter.accentColor || '#38bdf8';
      const fade = fighter.frame === 3 ? Math.max(0.2, 1 - fighter.frameTimer * 10) : 1;

      ctx.save();
      ctx.translate(fighter.x + fighter.facing * 26, fighter.y - 74);
      ctx.scale(fighter.facing, 1);
      ctx.globalAlpha = fade;

      // Outer anime crescent glow
      ctx.strokeStyle = col;
      ctx.lineWidth = 22;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-8, 4, 88, -0.78, 0.86);
      ctx.stroke();

      // Inner razor-white slash core
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(-6, 4, 92, -0.70, 0.78);
      ctx.stroke();

      // Extra manga wind-cut line
      ctx.strokeStyle = col;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(-10, 4, 108, -0.58, 0.65);
      ctx.stroke();

      ctx.restore();
    }

    spawnCoffeeSplash(x, y) {
      this.rings.push({ x, y, r: 10, maxR: 76, life: 0, maxLife: 0.30, color: '#d97706', flatY: 0.72 });
      for (let i = 0; i < 16; i++) {
        const ang = (Math.PI * 2 * i) / 16 + (Math.random() - 0.5) * 0.25;
        const spd = 120 + Math.random() * 250;
        const isIce = i % 3 === 0;
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 85,
          size: isIce ? (6 + Math.random() * 4) : (5 + Math.random() * 4),
          life: 0,
          maxLife: 0.36 + Math.random() * 0.22,
          color: isIce ? '#bae6fd' : (i % 2 === 0 ? '#92400e' : '#b45309'),
          gravity: 820,
          shape: isIce ? 'rock' : 'circle'
        });
      }
    }

    spawnPerfectDodgeFX(x, y) {
      this.rings.push({ x, y, r: 12, maxR: 125, life: 0, maxLife: 0.28, color: '#22d3ee', flatY: 1 });
      this.rings.push({ x, y, r: 8, maxR: 84, life: 0, maxLife: 0.20, color: '#ffffff', flatY: 1 });
      for (let i = 0; i < 16; i++) {
        const ang = (Math.PI * 2 * i) / 16;
        const spd = 150 + Math.random() * 240;
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: 5 + Math.random() * 4,
          life: 0,
          maxLife: 0.26 + Math.random() * 0.14,
          color: i % 2 === 0 ? '#67e8f9' : '#ffffff',
          gravity: 0,
          shape: 'spark'
        });
      }
    }

    spawnTagSwitchFX(x, y, color) {
      const col = color || '#facc15';
      this.rings.push({ x, y: y - 4, r: 14, maxR: 135, life: 0, maxLife: 0.34, color: col, flatY: 0.28 });
      for (let i = 0; i < 18; i++) {
        this.particles.push({
          x: x + (Math.random() - 0.5) * 60,
          y: y - Math.random() * 140,
          vx: (Math.random() - 0.5) * 200,
          vy: -140 - Math.random() * 220,
          size: 5 + Math.random() * 5,
          life: 0,
          maxLife: 0.36 + Math.random() * 0.18,
          color: i % 2 === 0 ? '#ffffff' : col,
          gravity: -60,
          shape: 'circle'
        });
      }
    }

    spawnGuardBreakFX(x, y) {
      this.rings.push({ x, y, r: 14, maxR: 118, life: 0, maxLife: 0.32, color: '#ef4444', flatY: 1 });
      for (let i = 0; i < 20; i++) {
        const ang = (Math.PI * 2 * i) / 20 + (Math.random() - 0.5) * 0.2;
        const spd = 160 + Math.random() * 320;
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 60,
          size: 6 + Math.random() * 5,
          life: 0,
          maxLife: 0.40 + Math.random() * 0.22,
          color: i % 3 === 0 ? '#fde047' : (i % 3 === 1 ? '#38bdf8' : '#ef4444'),
          gravity: 680,
          shape: 'rock'
        });
      }
    }

    drawBlizzardFX(ctx, fighter) {
      if (!fighter || fighter.state !== 'skill' || fighter.activeSkill !== 'skill4') return;
      const def = fighter.getSkillDef ? fighter.getSkillDef('skill4') : null;
      if (!def || def.ultimateType !== 'blizzard') return;
      if (fighter.frame < 1 || fighter.frame > 4) return;

      const W = window.MemePK.Config.ARENA.WIDTH;
      const H = window.MemePK.Config.ARENA.HEIGHT;
      const groundY = window.MemePK.Config.ARENA.GROUND_Y;
      ctx.save();
      const bg = ctx.createLinearGradient(0, 0, W, groundY);
      bg.addColorStop(0, 'rgba(56, 189, 248, 0.26)');
      bg.addColorStop(0.5, 'rgba(186, 230, 253, 0.18)');
      bg.addColorStop(1, 'rgba(14, 165, 233, 0.30)');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Sweeping diagonal blizzard streaks
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.72)';
      ctx.lineWidth = 3.5;
      for (let i = 0; i < 20; i++) {
        const sx = ((i * 113 + this.time * 1350) % (W + 220)) - 110;
        const sy = ((i * 71 + this.time * 320) % groundY);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + fighter.facing * 120, sy + 28);
        ctx.stroke();
      }
      // Swirling giant snowflakes near target
      const tx = fighter.skyDropX;
      ctx.font = '900 30px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 6; i++) {
        const a = this.time * 6 + (Math.PI * 2 * i) / 6;
        const fx = tx + Math.cos(a) * 145;
        const fy = groundY - 95 + Math.sin(a * 1.5) * 65;
        ctx.fillText('❄', fx, fy);
      }
      ctx.restore();
    }

    drawDuckMarchFX(ctx, fighter) {
      if (!fighter || fighter.state !== 'skill' || fighter.activeSkill !== 'skill4') return;
      const def = fighter.getSkillDef ? fighter.getSkillDef('skill4') : null;
      if (!def || def.ultimateType !== 'duckmarch') return;
      if (fighter.frame < 1 || fighter.frame > 4) return;

      const groundY = window.MemePK.Config.ARENA.GROUND_Y;
      const prog = Math.max(0, Math.min(1, (fighter.frame - 1 + fighter.frameTimer * def.fps) / 3.2));
      const baseX = fighter.x + fighter.facing * (prog * 680 - 110);

      ctx.save();
      for (let i = 0; i < 5; i++) {
        const dx = baseX - fighter.facing * (i * 86);
        const hop = Math.abs(Math.sin(this.time * 14 + i * 0.9)) * 42;
        const dy = groundY - 38 - hop;
        ctx.save();
        ctx.translate(dx, dy);
        ctx.scale(fighter.facing * 0.62, 0.62);
        // Cute bouncing rubber ducky
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#18181b';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.ellipse(0, 8, 42, 28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(18, -18, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#f97316';
        ctx.beginPath(); ctx.ellipse(38, -15, 11, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#111827';
        ctx.beginPath(); ctx.arc(24, -22, 4, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    spawnTornadoHit(x, y) {
      this.rings.push({ x, y, r: 12, maxR: 96, life: 0, maxLife: 0.30, color: '#38bdf8', flatY: 0.45 });
      for (let i = 0; i < 14; i++) {
        const ang = (Math.PI * 2 * i) / 14;
        const spd = 120 + Math.random() * 200;
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: -140 - Math.random() * 180,
          size: 5 + Math.random() * 4,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.2,
          color: i % 2 === 0 ? '#bae6fd' : '#38bdf8',
          gravity: 160,
          shape: 'streak'
        });
      }
    }

    spawnDeathMarkPop(x, y) {
      this.rings.push({ x, y, r: 14, maxR: 150, life: 0, maxLife: 0.36, color: '#ec4899', flatY: 1 });
      this.rings.push({ x, y, r: 10, maxR: 110, life: 0, maxLife: 0.26, color: '#fde047', flatY: 1 });
      for (let i = 0; i < 20; i++) {
        const ang = (Math.PI * 2 * i) / 20;
        const spd = 160 + Math.random() * 280;
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: 6 + Math.random() * 4,
          life: 0,
          maxLife: 0.32 + Math.random() * 0.2,
          color: i % 2 === 0 ? '#f43f5e' : '#c084fc',
          gravity: 0,
          shape: 'spark'
        });
      }
    }

    spawnSoryeImpact(x, y, color) {
      const col = color || '#38bdf8';
      this.rings.push({ x, y: y - 4, r: 22, maxR: 230, life: 0, maxLife: 0.44, color: col, flatY: 0.32 });
      this.rings.push({ x, y: y - 4, r: 14, maxR: 165, life: 0, maxLife: 0.32, color: '#fde047', flatY: 0.32 });
      for (let i = 0; i < 22; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 140 + Math.random() * 320;
        this.particles.push({
          x: x + (Math.random() - 0.5) * 90,
          y: y - 40 - Math.random() * 140,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 140,
          size: 6 + Math.random() * 5,
          life: 0,
          maxLife: 0.4 + Math.random() * 0.25,
          color: i % 3 === 0 ? '#fde047' : (i % 3 === 1 ? '#38bdf8' : '#ffffff'),
          gravity: 300,
          shape: 'spark'
        });
      }
    }

    drawSoryeGeTonFX(ctx, fighter) {
      if (!fighter || fighter.state !== 'skill' || fighter.activeSkill !== 'skill4') return;
      const def = fighter.getSkillDef ? fighter.getSkillDef('skill4') : null;
      if (!def || def.ultimateType !== 'soryegeton') return;
      const f = fighter.frame;
      if (f < 1 || f > 4) return;
      const groundY = window.MemePK.Config.ARENA.GROUND_Y;
      const tx = fighter.skyDropX;

      ctx.save();
      if (f === 1) {
        // Golden-cyan Mastery 7 aura flash
        const g = ctx.createRadialGradient(fighter.x, fighter.y - 165, 10, fighter.x, fighter.y - 165, 90);
        g.addColorStop(0, 'rgba(253, 224, 71, 0.85)');
        g.addColorStop(0.5, 'rgba(56, 189, 248, 0.35)');
        g.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(fighter.x, fighter.y - 165, 90, 0, Math.PI * 2); ctx.fill();
      } else {
        // Sweeping cyan-gold hurricane column + anime X slash arcs
        const colG = ctx.createLinearGradient(tx, groundY - 340, tx, groundY);
        colG.addColorStop(0, 'rgba(253, 224, 71, 0.08)');
        colG.addColorStop(0.5, 'rgba(56, 189, 248, 0.34)');
        colG.addColorStop(1, 'rgba(224, 242, 254, 0.62)');
        ctx.fillStyle = colG;
        ctx.beginPath();
        ctx.moveTo(tx - 150, groundY - 320);
        ctx.lineTo(tx + 150, groundY - 320);
        ctx.lineTo(tx + 82, groundY);
        ctx.lineTo(tx - 82, groundY);
        ctx.closePath();
        ctx.fill();

        for (let k = 0; k < 4; k++) {
          const ry = groundY - 26 - k * 66;
          const rx = 86 + k * 24;
          const rot = Math.sin(this.time * 16 + k) * 0.14;
          ctx.save();
          ctx.translate(tx, ry);
          ctx.rotate(rot);
          ctx.strokeStyle = k % 2 === 0 ? '#fde047' : '#e0f2fe';
          ctx.lineWidth = 4.5;
          ctx.beginPath(); ctx.ellipse(0, 0, rx, 18, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        }
        // Intersecting giant katana slash arcs
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 7;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.moveTo(tx - 135, groundY - 220);
        ctx.quadraticCurveTo(tx, groundY - 95, tx + 135, groundY - 35);
        ctx.stroke();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(tx + 125, groundY - 230);
        ctx.quadraticCurveTo(tx - 10, groundY - 105, tx - 130, groundY - 40);
        ctx.stroke();
      }
      ctx.restore();
    }

    spawnCrossbarSpark(x, y) {
      this.rings.push({ x, y, r: 10, maxR: 110, life: 0, maxLife: 0.28, color: '#fde047', flatY: 1 });
      this.rings.push({ x, y, r: 8, maxR: 72, life: 0, maxLife: 0.22, color: '#ffffff', flatY: 1 });
      for (let i = 0; i < 16; i++) {
        const ang = (Math.PI * 2 * i) / 16;
        const spd = 150 + Math.random() * 280;
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: 5 + Math.random() * 4,
          life: 0,
          maxLife: 0.28 + Math.random() * 0.16,
          color: i % 2 === 0 ? '#fde047' : '#ffffff',
          gravity: 280,
          shape: 'spark'
        });
      }
    }

    spawnCaveDirtBurst(x, y) {
      this.rings.push({ x, y: y - 4, r: 14, maxR: 120, life: 0, maxLife: 0.34, color: '#92400e', flatY: 0.3 });
      for (let i = 0; i < 18; i++) {
        const ang = Math.PI + (Math.random() - 0.5) * Math.PI * 1.1;
        const spd = 120 + Math.random() * 280;
        this.particles.push({
          x: x + (Math.random() - 0.5) * 60,
          y: y - 6,
          vx: (Math.random() - 0.5) * 320,
          vy: -140 - Math.random() * 300,
          size: 5 + Math.random() * 6,
          life: 0,
          maxLife: 0.38 + Math.random() * 0.24,
          color: i % 3 === 0 ? '#b45309' : (i % 2 === 0 ? '#78350f' : '#d6d3d1'),
          gravity: 980,
          shape: 'rock'
        });
      }
    }

    spawnRedCardFlash(x, y) {
      this.rings.push({ x, y, r: 12, maxR: 138, life: 0, maxLife: 0.32, color: '#ef4444', flatY: 1 });
      for (let i = 0; i < 16; i++) {
        const ang = (Math.PI * 2 * i) / 16;
        const spd = 140 + Math.random() * 240;
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: 6 + Math.random() * 3,
          life: 0,
          maxLife: 0.3 + Math.random() * 0.16,
          color: i % 2 === 0 ? '#ef4444' : '#fecaca',
          gravity: 0,
          shape: 'spark'
        });
      }
    }

    spawnGoalCollapseImpact(x, y, color) {
      const col = color || '#ef4444';
      this.rings.push({ x, y: y - 4, r: 22, maxR: 250, life: 0, maxLife: 0.45, color: col, flatY: 0.3 });
      this.rings.push({ x, y: y - 4, r: 14, maxR: 185, life: 0, maxLife: 0.34, color: '#fde047', flatY: 0.3 });
      for (let i = 0; i < 24; i++) {
        this.particles.push({
          x: x + (Math.random() - 0.5) * 180,
          y: y - 30 - Math.random() * 180,
          vx: (Math.random() - 0.5) * 420,
          vy: -160 - Math.random() * 320,
          size: 6 + Math.random() * 5,
          life: 0,
          maxLife: 0.48 + Math.random() * 0.3,
          color: i % 3 === 0 ? '#ef4444' : (i % 3 === 1 ? '#fde047' : '#ffffff'),
          gravity: 520,
          shape: i % 2 === 0 ? 'rock' : 'circle'
        });
      }
    }

    drawGoalRainFX(ctx, fighter) {
      if (!fighter || fighter.state !== 'skill' || fighter.activeSkill !== 'skill4') return;
      const def = fighter.getSkillDef ? fighter.getSkillDef('skill4') : null;
      if (!def || def.ultimateType !== 'goalrain') return;
      const f = fighter.frame;
      if (f < 1 || f > 4) return;
      const groundY = window.MemePK.Config.ARENA.GROUND_Y;
      const tx = fighter.skyDropX;

      ctx.save();
      if (f === 1) {
        // Stadium floodlight cone!
        const lg = ctx.createLinearGradient(tx, 0, tx, groundY);
        lg.addColorStop(0, 'rgba(254, 240, 138, 0.55)');
        lg.addColorStop(1, 'rgba(239, 68, 68, 0.05)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.moveTo(tx - 60, 0); ctx.lineTo(tx + 60, 0);
        ctx.lineTo(tx + 240, groundY); ctx.lineTo(tx - 240, groundY);
        ctx.closePath(); ctx.fill();
      } else {
        // Falling giant football goalpost slamming onto target!
        const dropProg = Math.min(1, (f - 2) * 0.7 + fighter.frameTimer * def.fps * 0.45);
        const goalY = -200 + (groundY - 4 + 200) * Math.min(1, dropProg * 1.4);
        ctx.save();
        ctx.translate(tx, goalY);
        // Net grid
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.55)';
        ctx.lineWidth = 2;
        for (let nx = -140; nx <= 140; nx += 28) {
          ctx.beginPath(); ctx.moveTo(nx, -150); ctx.lineTo(nx, 0); ctx.stroke();
        }
        for (let ny = -150; ny <= 0; ny += 30) {
          ctx.beginPath(); ctx.moveTo(-140, ny); ctx.lineTo(140, ny); ctx.stroke();
        }
        // Bold white crossbar & posts
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 11;
        ctx.beginPath();
        ctx.moveTo(-145, 0); ctx.lineTo(-145, -150);
        ctx.lineTo(145, -150); ctx.lineTo(145, 0);
        ctx.stroke();
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 3;
        ctx.strokeRect(-149, -154, 298, 12);
        ctx.restore();

        // 3 diagonal flaming soccer balls!
        for (let i = 0; i < 3; i++) {
          const bx = tx - 140 + i * 140 + Math.sin(this.time * 12 + i) * 18;
          const by = groundY - 220 + ((this.time * 480 + i * 110) % 210);
          ctx.fillStyle = '#f97316';
          ctx.beginPath(); ctx.arc(bx, by, 24, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#f8fafc';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(bx, by, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#111827';
          ctx.beginPath(); ctx.arc(bx, by, 6, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();
    }

    spawnShieldPop(x, y) {
      this.rings.push({ x, y, r: 16, maxR: 112, life: 0, maxLife: 0.30, color: '#22d3ee', flatY: 1 });
      this.rings.push({ x, y, r: 10, maxR: 78, life: 0, maxLife: 0.22, color: '#fde047', flatY: 1 });
      for (let i = 0; i < 14; i++) {
        const ang = (Math.PI * 2 * i) / 14;
        const spd = 130 + Math.random() * 220;
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: 5 + Math.random() * 4,
          life: 0,
          maxLife: 0.32 + Math.random() * 0.16,
          color: i % 2 === 0 ? '#67e8f9' : '#fef08a',
          gravity: 160,
          shape: 'rock'
        });
      }
    }

    spawnVortexHit(x, y) {
      this.rings.push({ x, y, r: 62, maxR: 14, life: 0, maxLife: 0.28, color: '#a855f7', flatY: 1 });
      this.rings.push({ x, y, r: 10, maxR: 96, life: 0, maxLife: 0.30, color: '#22d3ee', flatY: 1 });
      for (let i = 0; i < 14; i++) {
        const ang = (Math.PI * 2 * i) / 14;
        const spd = 120 + Math.random() * 190;
        this.particles.push({
          x: x + Math.cos(ang) * 28,
          y: y + Math.sin(ang) * 28,
          vx: Math.cos(ang + 1.2) * spd,
          vy: Math.sin(ang + 1.2) * spd,
          size: 4 + Math.random() * 3,
          life: 0,
          maxLife: 0.28 + Math.random() * 0.14,
          color: i % 2 === 0 ? '#22d3ee' : '#c084fc',
          gravity: 0,
          shape: 'spark'
        });
      }
    }

    spawnThornBleed(x, y) {
      this.rings.push({ x, y, r: 8, maxR: 68, life: 0, maxLife: 0.26, color: '#22c55e', flatY: 0.45 });
      for (let i = 0; i < 10; i++) {
        this.particles.push({
          x: x + (Math.random() - 0.5) * 44,
          y: y - Math.random() * 48,
          vx: (Math.random() - 0.5) * 180,
          vy: -120 - Math.random() * 170,
          size: 5 + Math.random() * 3,
          life: 0,
          maxLife: 0.34 + Math.random() * 0.18,
          color: i % 2 === 0 ? '#4ade80' : '#f43f5e',
          gravity: 680,
          shape: 'circle'
        });
      }
    }

    spawnSignStormImpact(x, y, color) {
      const col = color || '#f43f5e';
      this.rings.push({ x, y: y - 4, r: 22, maxR: 250, life: 0, maxLife: 0.44, color: col, flatY: 0.3 });
      this.rings.push({ x, y: y - 4, r: 14, maxR: 175, life: 0, maxLife: 0.32, color: '#22d3ee', flatY: 0.3 });
      for (let i = 0; i < 24; i++) {
        this.particles.push({
          x: x + (Math.random() - 0.5) * 190,
          y: y - 28 - Math.random() * 180,
          vx: (Math.random() - 0.5) * 420,
          vy: -170 - Math.random() * 310,
          size: 6 + Math.random() * 5,
          life: 0,
          maxLife: 0.44 + Math.random() * 0.28,
          color: i % 3 === 0 ? '#f43f5e' : (i % 3 === 1 ? '#fde047' : '#22d3ee'),
          gravity: 620,
          shape: i % 2 === 0 ? 'rock' : 'spark'
        });
      }
    }

    drawSignStormFX(ctx, fighter) {
      if (!fighter || fighter.state !== 'skill' || fighter.activeSkill !== 'skill4') return;
      const def = fighter.getSkillDef ? fighter.getSkillDef('skill4') : null;
      if (!def || def.ultimateType !== 'signstorm') return;
      const f = fighter.frame;
      if (f < 1 || f > 4) return;
      const groundY = window.MemePK.Config.ARENA.GROUND_Y;
      const tx = fighter.skyDropX;

      ctx.save();
      if (f === 1) {
        const g = ctx.createRadialGradient(fighter.x, fighter.y - 110, 12, fighter.x, fighter.y - 110, 120);
        g.addColorStop(0, 'rgba(244, 63, 94, 0.78)');
        g.addColorStop(0.55, 'rgba(253, 224, 71, 0.34)');
        g.addColorStop(1, 'rgba(34, 211, 238, 0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(fighter.x, fighter.y - 110, 120, 0, Math.PI * 2); ctx.fill();
      } else {
        // Dramatic spotlight warning zone
        const lg = ctx.createLinearGradient(tx, 0, tx, groundY);
        lg.addColorStop(0, 'rgba(34, 211, 238, 0.08)');
        lg.addColorStop(0.7, 'rgba(244, 63, 94, 0.25)');
        lg.addColorStop(1, 'rgba(244, 63, 94, 0.45)');
        ctx.fillStyle = lg;
        ctx.fillRect(tx - 210, 0, 420, groundY);

        // 3 giant falling "TÔI BỊ NGU" wooden signs!
        for (let i = 0; i < 3; i++) {
          const sx = tx + (i - 1) * 128 + Math.sin(this.time * 10 + i * 2) * 12;
          const phase = ((this.time * 2.8 + i * 0.33) % 1);
          const sy = -120 + (groundY + 70) * phase;
          const tilt = (i - 1) * 0.16 + Math.sin(this.time * 14 + i) * 0.08;
          ctx.save();
          ctx.translate(sx, sy);
          ctx.rotate(tilt);
          // Wooden stick
          ctx.fillStyle = '#78350f';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2.5;
          ctx.fillRect(-5, 18, 10, 56);
          ctx.strokeRect(-5, 18, 10, 56);
          // Coral-red signboard
          ctx.fillStyle = '#f87171';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 4;
          ctx.beginPath(); ctx.roundRect(-56, -38, 112, 68, 6); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#0f172a';
          ctx.font = '900 18px "Segoe UI", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('TÔI BỊ', 0, -14);
          ctx.fillText('NGU', 0, 10);
          ctx.restore();
        }
      }
      ctx.restore();
    }

    spawnParryFlash(x, y) {
      this.rings.push({ x, y, r: 14, maxR: 135, life: 0, maxLife: 0.30, color: '#fde047', flatY: 1 });
      this.rings.push({ x, y, r: 10, maxR: 92, life: 0, maxLife: 0.22, color: '#ffffff', flatY: 1 });
      for (let i = 0; i < 18; i++) {
        const ang = (Math.PI * 2 * i) / 18;
        const spd = 160 + Math.random() * 280;
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: i % 2 === 0 ? 7 : 5,
          life: 0,
          maxLife: 0.28 + Math.random() * 0.16,
          color: i % 2 === 0 ? '#ffffff' : '#facc15',
          gravity: 0,
          shape: 'spark'
        });
      }
    }

    spawnPortalBurst(x, y) {
      this.rings.push({ x, y, r: 12, maxR: 112, life: 0, maxLife: 0.30, color: '#a855f7', flatY: 1.25 });
      this.rings.push({ x, y, r: 8, maxR: 78, life: 0, maxLife: 0.24, color: '#38bdf8', flatY: 1.25 });
      for (let i = 0; i < 16; i++) {
        const ang = (Math.PI * 2 * i) / 16;
        const spd = 100 + Math.random() * 220;
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: 5 + Math.random() * 4,
          life: 0,
          maxLife: 0.32 + Math.random() * 0.18,
          color: i % 2 === 0 ? '#c084fc' : '#67e8f9',
          gravity: 0,
          shape: 'circle'
        });
      }
    }

    spawnEnergyDrainFX(fromX, fromY, toX, toY) {
      this.rings.push({ x: toX, y: toY, r: 14, maxR: 98, life: 0, maxLife: 0.32, color: '#2dd4bf', flatY: 0.85 });
      for (let i = 0; i < 14; i++) {
        const t = i / 13;
        const ox = fromX + (toX - fromX) * t * 0.35 + (Math.random() - 0.5) * 32;
        const oy = fromY + (toY - fromY) * t * 0.35 + (Math.random() - 0.5) * 44;
        const dx = toX - ox;
        const dy = toY - oy;
        this.particles.push({
          x: ox,
          y: oy,
          vx: dx * (3.2 + Math.random() * 1.4),
          vy: dy * (3.2 + Math.random() * 1.4) - 45,
          size: 5 + Math.random() * 4,
          life: 0,
          maxLife: 0.30 + Math.random() * 0.10,
          color: i % 2 === 0 ? '#5eead4' : '#fde047',
          gravity: 0,
          shape: 'circle'
        });
      }
    }

    spawnTimeStopWave(x, y) {
      [260, 560, 920].forEach((maxR, idx) => {
        this.rings.push({
          x, y,
          r: 20,
          maxR: maxR,
          life: 0,
          maxLife: 0.42 + idx * 0.12,
          color: idx % 2 === 0 ? '#facc15' : '#a855f7',
          flatY: 1
        });
      });
    }

    drawTimeStopOverlay(ctx, f1, f2) {
      const frozenTarget = (f1 && f1.freezeTimer > 0) ? f1 : ((f2 && f2.freezeTimer > 0) ? f2 : null);
      const snapping = (f1 && f1.state === 'skill' && f1.activeSkill === 'skill4' && f1.frame === 2 && f1.charDef && f1.charDef.id === 'beluga')
        || (f2 && f2.state === 'skill' && f2.activeSkill === 'skill4' && f2.frame === 2 && f2.charDef && f2.charDef.id === 'beluga');
      if (!frozenTarget && !snapping) return;

      const W = window.MemePK.Config.ARENA.WIDTH;
      const H = window.MemePK.Config.ARENA.HEIGHT;
      const cx = W * 0.5;
      const cy = H * 0.46;

      ctx.save();
      // Full-arena cool golden-indigo time-stop veil
      const vg = ctx.createRadialGradient(cx, cy, 80, cx, cy, 760);
      vg.addColorStop(0, 'rgba(30, 27, 75, 0.16)');
      vg.addColorStop(0.7, 'rgba(49, 46, 129, 0.30)');
      vg.addColorStop(1, 'rgba(15, 23, 42, 0.44)');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, W, H);

      // Giant translucent ornate golden Roman-numeral clock backdrop
      ctx.save();
      ctx.translate(cx, cy);
      ctx.globalAlpha = 0.24;
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(0, 0, 230, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, 0, 206, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.font = '900 22px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const numerals = ['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
      for (let i = 0; i < 12; i++) {
        const a = (Math.PI * 2 * i) / 12 - Math.PI / 2;
        ctx.fillText(numerals[i], Math.cos(a) * 182, Math.sin(a) * 182);
      }
      // Frozen ornate clock hands
      ctx.strokeStyle = '#fef08a';
      ctx.lineCap = 'round';
      ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -145); ctx.stroke();
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(95, -52); ctx.stroke();
      ctx.restore();

      // Golden-cyan time-lock ring + live countdown around frozen fighter
      if (frozenTarget) {
        const fx = frozenTarget.x;
        const fy = frozenTarget.y - 96;
        const ratio = Math.max(0, Math.min(1, frozenTarget.freezeTimer / 2.6));
        ctx.save();
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.35)';
        ctx.lineWidth = 7;
        ctx.beginPath(); ctx.arc(fx, fy, 74, 0, Math.PI * 2); ctx.stroke();

        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(fx, fy, 74, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
        ctx.stroke();

        ctx.font = '900 22px ui-monospace, Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fef08a';
        ctx.strokeStyle = '#1e1b4b';
        ctx.lineWidth = 5;
        const txt = '⏱ ' + frozenTarget.freezeTimer.toFixed(1) + 's';
        ctx.strokeText(txt, fx, fy - 92);
        ctx.fillText(txt, fx, fy - 92);
        ctx.restore();
      }
      ctx.restore();
    }

    spawnTailTrapPop(x, y) {
      this.rings.push({ x, y, r: 10, maxR: 68, life: 0, maxLife: 0.28, color: '#4ade80', flatY: 0.72 });
      for (let i = 0; i < 14; i++) {
        const ang = (Math.PI * 2 * i) / 14 + (Math.random() - 0.5) * 0.3;
        const spd = 110 + Math.random() * 210;
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 70,
          size: 5 + Math.random() * 4,
          life: 0,
          maxLife: 0.34 + Math.random() * 0.2,
          color: i % 3 === 0 ? '#ffffff' : (i % 2 === 0 ? '#4ade80' : '#22c55e'),
          gravity: 720,
          shape: i % 2 === 0 ? 'circle' : 'rock'
        });
      }
    }

    spawnButtonMineBlast(x, y) {
      this.rings.push({ x, y: y + 8, r: 14, maxR: 130, life: 0, maxLife: 0.34, color: '#ef4444', flatY: 0.30 });
      this.rings.push({ x, y: y + 4, r: 10, maxR: 88, life: 0, maxLife: 0.24, color: '#fde047', flatY: 0.75 });
      for (let i = 0; i < 24; i++) {
        const spread = (Math.random() - 0.5) * 260;
        this.particles.push({
          x: x + (Math.random() - 0.5) * 44,
          y: y + 6,
          vx: spread,
          vy: -(240 + Math.random() * 420),
          size: 5 + Math.random() * 6,
          life: 0,
          maxLife: 0.42 + Math.random() * 0.24,
          color: i % 3 === 0 ? '#fde047' : (i % 3 === 1 ? '#ef4444' : '#ffffff'),
          gravity: 780,
          shape: i % 2 === 0 ? 'spark' : 'rock'
        });
      }
    }

    spawnLizardChaosBurst(x, y, color) {
      const col = color || '#22c55e';
      this.rings.push({ x, y: y - 4, r: 18, maxR: 215, life: 0, maxLife: 0.38, color: col, flatY: 0.30 });
      this.rings.push({ x, y: y - 4, r: 12, maxR: 150, life: 0, maxLife: 0.28, color: '#fde047', flatY: 0.30 });
      const palette = ['#22c55e', '#ef4444', '#fde047', '#c084fc', '#ffffff'];
      for (let i = 0; i < 22; i++) {
        const dir = Math.random() > 0.5 ? 1 : -1;
        this.particles.push({
          x: x + (Math.random() - 0.5) * 180,
          y: y - 16,
          vx: dir * (90 + Math.random() * 320),
          vy: -(180 + Math.random() * 360),
          size: 5 + Math.random() * 6,
          life: 0,
          maxLife: 0.42 + Math.random() * 0.28,
          color: palette[i % palette.length],
          gravity: 720,
          shape: i % 3 === 0 ? 'circle' : 'rock'
        });
      }
    }

    drawTongueHookFX(ctx, fighter) {
      if (!fighter || fighter.state !== 'skill' || fighter.activeSkill !== 'skill3') return;
      const def = fighter.getSkillDef ? fighter.getSkillDef('skill3') : null;
      if (!def || def.sfx !== 'tonguehook') return;
      const f = fighter.frame;
      if (f < 1 || f > 3) return;

      const reach = f === 1 ? 300 : (f === 2 ? 430 : 190);
      const startX = fighter.x + fighter.facing * 38;
      const startY = fighter.y - 98;
      const endX = startX + fighter.facing * reach;
      const wob = Math.sin(this.time * 42) * 5;

      ctx.save();
      // Elastic glossy pink sticky tongue beam
      ctx.strokeStyle = '#9d174d';
      ctx.lineWidth = 17;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.quadraticCurveTo((startX + endX) * 0.5, startY + wob, endX, startY - wob * 0.5);
      ctx.stroke();

      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.quadraticCurveTo((startX + endX) * 0.5, startY + wob, endX, startY - wob * 0.5);
      ctx.stroke();

      ctx.strokeStyle = '#fce7f3';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(startX, startY - 3);
      ctx.quadraticCurveTo((startX + endX) * 0.5, startY - 3 + wob, endX, startY - 3 - wob * 0.5);
      ctx.stroke();

      // Round sticky pink bulb at tip
      ctx.fillStyle = '#ec4899';
      ctx.strokeStyle = '#831843';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(endX, startY - wob * 0.5, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fbcfe8';
      ctx.beginPath();
      ctx.arc(endX - fighter.facing * 4, startY - 4 - wob * 0.5, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Tiny pink saliva droplets along the snap
      ctx.fillStyle = '#f9a8d4';
      for (let i = 0; i < 4; i++) {
        const dx = startX + fighter.facing * (reach * (0.3 + i * 0.2));
        const dy = startY + (i % 2 === 0 ? 14 : -14) + wob * 0.8;
        ctx.beginPath();
        ctx.arc(dx, dy, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawLizardSpamFX(ctx, fighter) {
      if (!fighter || fighter.state !== 'skill' || fighter.activeSkill !== 'skill4') return;
      const def = fighter.getSkillDef ? fighter.getSkillDef('skill4') : null;
      if (!def || def.ultimateType !== 'lizardspam') return;
      const f = fighter.frame;
      if (f < 1 || f > 4) return;

      const groundY = window.MemePK.Config.ARENA.GROUND_Y;
      const tx = fighter.skyDropX;
      ctx.save();

      // Expanding soundwave rings around Lizard's red button stand
      for (let r = 0; r < 3; r++) {
        const phase = ((this.time * 4.5 + r * 0.33) % 1);
        ctx.save();
        ctx.globalAlpha = 1 - phase;
        ctx.strokeStyle = r % 2 === 0 ? '#22c55e' : '#fde047';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(fighter.x + fighter.facing * 56, fighter.y - 60, 26 + phase * 115, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Target chaos zone ring under opponent
      ctx.save();
      ctx.translate(tx, groundY + 2);
      ctx.scale(1, 0.28);
      ctx.fillStyle = f === 4 ? 'rgba(192, 132, 252, 0.32)' : 'rgba(34, 197, 94, 0.28)';
      ctx.strokeStyle = f === 4 ? '#c084fc' : (f % 2 === 0 ? '#fde047' : '#ef4444');
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 0, 200, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Chaotic bouncing mini red buttons + "LIZARD!" meme callouts around target
      if (f >= 2 && f <= 3) {
        const count = f === 3 ? 6 : 4;
        for (let i = 0; i < count; i++) {
          const ang = this.time * 5 + (Math.PI * 2 * i) / count;
          const bx = tx + Math.cos(ang) * (88 + (i % 2) * 52);
          const by = groundY - 75 - Math.abs(Math.sin(this.time * 9 + i)) * 95;
          ctx.save();
          ctx.translate(bx, by);
          ctx.fillStyle = '#ef4444';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, 15, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fef08a';
          ctx.font = '900 13px "Segoe UI", sans-serif';
          ctx.textAlign = 'center';
          ctx.strokeStyle = '#14532d';
          ctx.lineWidth = 3;
          ctx.strokeText('LIZARD!', 0, -20);
          ctx.fillText('LIZARD!', 0, -20);
          ctx.restore();
        }
      }

      // Final frame: dizzy purple-gold "LÚ NÃO ?" hypnosis spiral pulse
      if (f === 4) {
        ctx.save();
        ctx.translate(tx, groundY - 125);
        ctx.strokeStyle = '#e879f9';
        ctx.lineWidth = 5;
        ctx.beginPath();
        for (let a = 0; a < Math.PI * 5; a += 0.25) {
          const rr = a * 8;
          const sx = Math.cos(a + this.time * 10) * rr;
          const sy = Math.sin(a + this.time * 10) * rr * 0.72;
          if (a === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
        ctx.font = '900 32px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#3b0764';
        ctx.lineWidth = 6;
        ctx.strokeText('? LÚ NÃO ?', 0, -10);
        ctx.fillText('? LÚ NÃO ?', 0, -10);
        ctx.restore();
      }
      ctx.restore();
    }

    spawnCarrotBurst(x, y) {
      this.rings.push({ x, y, r: 10, maxR: 72, life: 0, maxLife: 0.28, color: '#f97316', flatY: 0.85 });
      for (let i = 0; i < 16; i++) {
        const ang = (Math.PI * 2 * i) / 16 + (Math.random() - 0.5) * 0.25;
        const spd = 140 + Math.random() * 260;
        const isLeaf = i % 4 === 0;
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 65,
          size: isLeaf ? (6 + Math.random() * 4) : (5 + Math.random() * 5),
          life: 0,
          maxLife: 0.34 + Math.random() * 0.20,
          color: isLeaf ? '#22c55e' : (i % 2 === 0 ? '#fb923c' : '#fde047'),
          gravity: 780,
          shape: isLeaf ? 'rock' : 'spark'
        });
      }
    }

    spawnCarrotMeteorImpact(x, y, color) {
      const col = color || '#f97316';
      [115, 195, 275].forEach((maxR, idx) => {
        this.rings.push({
          x, y: y - 4,
          r: 18,
          maxR: maxR,
          life: 0,
          maxLife: 0.32 + idx * 0.1,
          color: idx === 0 ? '#fef08a' : (idx === 1 ? col : '#ffffff'),
          flatY: 0.27
        });
      });
      for (let i = 0; i < 30; i++) {
        const dir = Math.random() > 0.5 ? 1 : -1;
        const isLeaf = i % 5 === 0;
        this.particles.push({
          x: x + (Math.random() - 0.5) * 165,
          y: y - 10,
          vx: dir * (100 + Math.random() * 380),
          vy: -(200 + Math.random() * 420),
          size: 5 + Math.random() * 7,
          life: 0,
          maxLife: 0.48 + Math.random() * 0.32,
          color: isLeaf ? '#22c55e' : (i % 3 === 0 ? '#fef08a' : (i % 3 === 1 ? '#f97316' : '#fb923c')),
          gravity: 760,
          shape: i % 2 === 0 ? 'rock' : 'spark'
        });
      }
    }

    drawCarrotMeteorFX(ctx, fighter) {
      if (!fighter || fighter.state !== 'skill' || fighter.activeSkill !== 'skill4') return;
      const def = fighter.getSkillDef ? fighter.getSkillDef('skill4') : null;
      if (!def || (def.ultimateType !== 'carrotmeteor' && def.ultimateType !== 'carrotbarrage')) return;

      const f = fighter.frame;
      if (f < 1) return;

      const groundY = window.MemePK.Config.ARENA.GROUND_Y;
      const tx = fighter.skyDropX;
      const fade = f >= 5 ? Math.max(0, 1 - fighter.frameTimer * def.fps * 0.8) : 1;
      const offsets = def.ultimateType === 'carrotbarrage' ? [-140, 0, 140] : [0];

      ctx.save();
      ctx.globalAlpha = fade;

      offsets.forEach((ox, idx) => {
        const mx = tx + ox;
        if (def.ultimateType === 'carrotbarrage' && f < idx + 2) return;
        const dropF = def.ultimateType === 'carrotbarrage' ? Math.min(3, f - idx) : f;

        // Ground seal
        const sealPulse = 1 + 0.08 * Math.sin(this.time * 18 + idx);
        ctx.save();
        ctx.translate(mx, groundY + 2);
        ctx.scale(sealPulse, 0.27 * sealPulse);
        const sg = ctx.createRadialGradient(0, 0, 14, 0, 0, 120);
        sg.addColorStop(0, 'rgba(254, 240, 138, 0.52)');
        sg.addColorStop(0.55, 'rgba(249, 115, 22, 0.38)');
        sg.addColorStop(1, 'rgba(249, 115, 22, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath(); ctx.arc(0, 0, 120, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fde047'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(0, 0, 96, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();

        if (dropF >= 2) {
          const prog = dropF === 2 ? Math.max(0.25, Math.min(1, fighter.frameTimer * def.fps)) : 1;
          const tipY = dropF === 2 ? (-120 + (groundY + 14 - (-120)) * Math.pow(prog, 1.9)) : (groundY + 14);
          const startX = mx - 60 * (1 - prog);
          ctx.save();
          ctx.translate(startX, tipY);
          ctx.rotate(dropF === 2 ? 0.14 : 0.06);
          ctx.scale(def.ultimateType === 'carrotbarrage' ? 0.82 : 1, def.ultimateType === 'carrotbarrage' ? 0.82 : 1);
          // Green shaft + leaves
          ctx.fillStyle = '#15803d'; ctx.strokeStyle = '#14532d'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.roundRect(-12, -310, 24, 150, 8); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#4ade80';
          [[-38, -225, -18, -155], [0, -248, 0, -160], [38, -225, 18, -155]].forEach((lf) => {
            ctx.beginPath();
            ctx.moveTo(0, -152);
            ctx.quadraticCurveTo(lf[0] * 1.4, lf[1] + 24, lf[0], lf[1]);
            ctx.quadraticCurveTo(lf[2], lf[3] - 42, 0, -152);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
          });
          // Golden carrot spearhead
          const gGrad = ctx.createLinearGradient(-56, -80, 56, -80);
          gGrad.addColorStop(0, '#c2410c');
          gGrad.addColorStop(0.32, '#f97316');
          gGrad.addColorStop(0.62, '#fde047');
          gGrad.addColorStop(1, '#ea580c');
          ctx.fillStyle = gGrad; ctx.strokeStyle = '#431407'; ctx.lineWidth = 5;
          ctx.shadowColor = '#facc15'; ctx.shadowBlur = 24;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(-52, -78, -50, -160);
          ctx.quadraticCurveTo(0, -178, 50, -160);
          ctx.quadraticCurveTo(52, -78, 0, 0);
          ctx.closePath();
          ctx.fill(); ctx.shadowBlur = 0; ctx.stroke();
          ctx.restore();
        }
      });

      ctx.restore();
    }

    spawnBsodImpact(x, y, color) {
      const col = color || '#2563eb';
      this.rings.push({ x, y: y - 6, r: 24, maxR: 235, life: 0, maxLife: 0.50, color: '#60a5fa', flatY: 0.28 });
      this.rings.push({ x, y: y - 6, r: 16, maxR: 175, life: 0, maxLife: 0.36, color: col, flatY: 0.28 });
      for (let i = 0; i < 28; i++) {
        const ang = Math.PI + (Math.random() - 0.5) * Math.PI * 1.1;
        const spd = 180 + Math.random() * 400;
        this.particles.push({
          x: x + (Math.random() - 0.5) * 160,
          y: y - 14,
          vx: Math.cos(ang) * spd * 0.65 + (Math.random() - 0.5) * 280,
          vy: -170 - Math.random() * 340,
          size: 5 + Math.random() * 7,
          life: 0,
          maxLife: 0.52 + Math.random() * 0.34,
          color: i % 3 === 0 ? '#ffffff' : (i % 3 === 1 ? '#38bdf8' : '#1d4ed8'),
          gravity: 660,
          shape: 'rock'
        });
      }
    }

    drawBsodFX(ctx, fighter) {
      if (!fighter || fighter.state !== 'skill' || fighter.activeSkill !== 'skill4') return;
      const def = fighter.getSkillDef ? fighter.getSkillDef('skill4') : null;
      if (!def || def.ultimateType !== 'bsod') return;

      const f = fighter.frame;
      if (f < 1) return;

      const groundY = window.MemePK.Config.ARENA.GROUND_Y;
      const tx = fighter.skyDropX;
      const fade = f >= 4 ? Math.max(0, 1 - ((f - 4) * 0.45 + fighter.frameTimer * def.fps * 0.5)) : 1;

      ctx.save();
      ctx.globalAlpha = fade;

      // Full-screen translucent Windows BSOD glitch reboot overlay on F2-F3!
      if (f === 2 || f === 3) {
        const W = window.MemePK.Config.ARENA.WIDTH;
        const H = window.MemePK.Config.ARENA.HEIGHT;
        ctx.save();
        ctx.globalAlpha = f === 2 ? 0.28 : 0.42;
        ctx.fillStyle = '#0050b3';
        ctx.fillRect(0, 0, W, H);
        ctx.globalAlpha = f === 2 ? 0.55 : 0.72;
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 84px "Segoe UI", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(':(', 92, 185);
        ctx.font = '700 26px ui-monospace, Consolas, monospace';
        ctx.fillText('DEADLINE_404 • HỆ THỐNG ĐÃ ĐỨNG HÌNH!', 92, 238);
        ctx.font = '600 18px ui-monospace, Consolas, monospace';
        ctx.fillStyle = '#bfdbfe';
        ctx.fillText('Thu thập lỗi... 99%  |  CÀ PHÊ: 0%  |  MẤT NỘ & KHÓA CHIÊU!', 92, 276);
        ctx.restore();
      }

      // Ground digital glitch target frame
      ctx.save();
      ctx.translate(tx, groundY + 2);
      ctx.scale(1, 0.28);
      ctx.fillStyle = 'rgba(37, 99, 235, 0.34)';
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 0, 150, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      if (f === 1) {
        ctx.font = '900 24px ui-monospace, Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#bae6fd';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 5;
        ctx.strokeText('ERROR 404!', tx, groundY - 24);
        ctx.fillText('ERROR 404!', tx, groundY - 24);
      }

      // Giant Windows Blue Screen of Death dropping from the sky!
      if (f >= 2) {
        const prog = f === 2 ? Math.max(0.05, Math.min(1, fighter.skyDropProgress)) : 1;
        const dropY = f === 2
          ? (-210 + (groundY - 108 - (-210)) * Math.pow(prog, 2.3))
          : (groundY - 108);
        const sqX = f >= 3 ? (f === 3 ? 1.12 : 1.04) : 0.96;
        const sqY = f >= 3 ? (f === 3 ? 0.88 : 0.96) : 1.04;

        ctx.save();
        ctx.translate(tx, dropY);
        ctx.scale(sqX, sqY);

        // Glowing outer blue monitor frame
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.roundRect(-142, -96, 284, 192, 12);
        ctx.fill();
        ctx.stroke();

        // Classic BSOD blue screen
        ctx.fillStyle = '#0067c0';
        ctx.beginPath();
        ctx.roundRect(-130, -84, 260, 168, 6);
        ctx.fill();

        // Big sad face :(
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'left';
        ctx.font = '700 54px "Segoe UI", system-ui, sans-serif';
        ctx.fillText(':(', -108, -22);

        ctx.font = '800 17px ui-monospace, Consolas, monospace';
        ctx.fillText('DEADLINE CRASHED!', -108, 12);
        ctx.font = '700 13px ui-monospace, Consolas, monospace';
        ctx.fillStyle = '#dbeafe';
        ctx.fillText('ERROR: 404_NO_SLEEP', -108, 36);
        ctx.fillText('COFFEE: 0% • REBOOT...', -108, 56);

        // Impact lightning crackle
        if (f === 3) {
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(-165, 22); ctx.lineTo(-132, 8); ctx.lineTo(-148, -14);
          ctx.moveTo(165, 18); ctx.lineTo(132, 4); ctx.lineTo(150, -20);
          ctx.stroke();
        }
        ctx.restore();
      }

      ctx.restore();
    }

    spawnFloatingText(x, y, text, color, scale) {
      this.texts.push({
        x: x + (Math.random() - 0.5) * 28,
        y,
        vy: -105,
        text,
        color: color || '#fff',
        scale: scale || 1,
        life: 0,
        maxLife: 0.85
      });
    }

    update(dt) {
      this.time += dt;
      if (this.ultFlashTimer > 0) {
        this.ultFlashTimer = Math.max(0, this.ultFlashTimer - dt);
      }

      for (let i = this.afterimages.length - 1; i >= 0; i--) {
        const a = this.afterimages[i];
        a.life += dt;
        if (a.life >= a.maxLife) this.afterimages.splice(i, 1);
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }

      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.life += dt;
        if (r.life >= r.maxLife) {
          this.rings.splice(i, 1);
          continue;
        }
        const t = r.life / r.maxLife;
        r.r = r.maxR * (1 - Math.pow(1 - t, 2.4));
      }

      for (let i = this.texts.length - 1; i >= 0; i--) {
        const t = this.texts[i];
        t.life += dt;
        if (t.life >= t.maxLife) {
          this.texts.splice(i, 1);
          continue;
        }
        t.y += t.vy * dt;
        t.vy *= 0.94;
      }
    }

    drawBack(ctx) {
      if (this.ultFlashTimer > 0) {
        const alpha = (this.ultFlashTimer / this.ultFlashDuration) * 0.42;
        ctx.save();
        ctx.fillStyle = 'rgba(4, 10, 18, ' + (alpha * 1.4).toFixed(3) + ')';
        ctx.fillRect(0, 0, 1280, 720);
        const grad = ctx.createRadialGradient(640, 380, 120, 640, 380, 760);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(1, this.ultFlashColor);
        ctx.globalAlpha = alpha * 0.7;
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 1280, 720);
        ctx.restore();
      }
    }

    drawAfterimages(ctx) {
      for (let i = 0; i < this.afterimages.length; i++) {
        const a = this.afterimages[i];
        const alpha = (1 - a.life / a.maxLife) * 0.52;
        const fr = a.fr;
        const dw = fr.w * a.scale;
        const dh = fr.h * a.scale;
        const ox = fr.pivotX * a.scale;
        const oy = fr.pivotY * a.scale;

        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.translate(a.x, a.y);
        ctx.scale(a.facing, 1);
        ctx.filter = 'brightness(1.45) drop-shadow(0 0 8px ' + a.color + ')';
        ctx.drawImage(a.sheetCanvas, fr.x, fr.y, fr.w, fr.h, -ox, -oy, dw, dh);
        ctx.restore();
      }
    }

    drawSkill4FX(ctx, fighter, skillDef) {
      if (!fighter || fighter.state !== 'skill' || fighter.activeSkill !== 'skill4') return;
      const actualDef = fighter.getSkillDef ? fighter.getSkillDef('skill4') : skillDef;
      if (actualDef && (actualDef.ultimateType === 'skydrop' || actualDef.ultimateType === 'okstamp' || actualDef.ultimateType === 'seriouspunch')) return;
      const f = fighter.frame;
      if (f !== 1 && f !== 2 && f !== 3) return;

      const scale = window.MemePK.Config.ARENA.SPRITE_SCALE;
      const palmX = fighter.x + fighter.facing * 82 * scale;
      const palmY = fighter.y - 94 * scale;
      const isAI = fighter.isAI;
      const rgbPair = fighter.beamRgb || (isAI ? ['208, 82, 255', '240, 152, 255'] : ['61, 255, 125', '150, 255, 182']);
      const outerRgb = rgbPair[0];
      const midRgb = rgbPair[1];
      const outerCol = 'rgba(' + outerRgb + ', 0.78)';
      const midCol = 'rgba(' + midRgb + ', 0.94)';

      // Phase 1: Spinning & pulsing charging energy orb at Pepe's palms (Frame 1)
      if (f === 1) {
        const frameDur = 1 / skillDef.fps;
        const grow = Math.max(0, Math.min(1, fighter.frameTimer / frameDur));
        const r = 16 + grow * 24 + Math.sin(this.time * 48) * 3;

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        // Converging suction rays
        ctx.strokeStyle = 'rgba(' + midRgb + ', 0.65)';
        ctx.lineWidth = 2.4;
        for (let i = 0; i < 8; i++) {
          const ang = this.time * 6.5 + (Math.PI * 2 * i) / 8;
          const distOuter = r * 2.5 - grow * r * 0.7;
          ctx.beginPath();
          ctx.moveTo(palmX + Math.cos(ang) * distOuter, palmY + Math.sin(ang) * distOuter);
          ctx.lineTo(palmX + Math.cos(ang) * (r * 0.5), palmY + Math.sin(ang) * (r * 0.5));
          ctx.stroke();
        }

        // Outer halo
        const grad = ctx.createRadialGradient(palmX, palmY, 2, palmX, palmY, r * 2.2);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.28, 'rgba(' + midRgb + ', 0.95)');
        grad.addColorStop(0.62, 'rgba(' + outerRgb + ', 0.55)');
        grad.addColorStop(1, 'rgba(' + outerRgb + ', 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(palmX, palmY, r * 2.2, 0, Math.PI * 2);
        ctx.fill();

        // Spinning orbital rings
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineWidth = 2.5;
        for (let j = 0; j < 2; j++) {
          ctx.save();
          ctx.translate(palmX, palmY);
          ctx.rotate(this.time * (j === 0 ? 11 : -9) + j * 1.1);
          ctx.scale(1, 0.42);
          ctx.beginPath();
          ctx.arc(0, 0, r * (1.05 + j * 0.25), 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Bright core
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(palmX, palmY, r * 0.52, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
        return;
      }

      // Phase 2: Full Kamehameha Rage Beam (Frames 2 & 3)
      const prog = Math.max(0.08, Math.min(1, fighter.beamProgress));
      const fullLen = skillDef.hitbox.xMax - 82 * scale;
      const curLen = fullLen * prog;
      const tipX = palmX + fighter.facing * curLen;
      const minX = Math.min(palmX, tipX);
      const pulse = 0.88 + Math.sin(this.time * 46) * 0.12;
      const fadeOut = f === 3 ? (1 - Math.max(0, (fighter.frameTimer * skillDef.fps - 0.65) / 0.35) * 0.45) : 1;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = fadeOut;

      // 1. Wide outer energy sheath
      const hOuter = (f === 3 ? 74 : 62) * pulse;
      ctx.fillStyle = outerCol;
      ctx.beginPath();
      ctx.roundRect(minX, palmY - hOuter / 2, curLen, hOuter, hOuter / 2);
      ctx.fill();

      // 2. Wavy inner plasma ribbons
      const hMid = (f === 3 ? 44 : 36) * pulse;
      ctx.fillStyle = midCol;
      ctx.beginPath();
      ctx.roundRect(minX, palmY - hMid / 2, curLen, hMid, hMid / 2);
      ctx.fill();

      // 3. White-hot core
      const hCore = (f === 3 ? 20 : 15) * pulse;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.97)';
      ctx.beginPath();
      ctx.roundRect(minX, palmY - hCore / 2, curLen, hCore, hCore / 2);
      ctx.fill();

      // 4. Palm launch flare
      const palmGrad = ctx.createRadialGradient(palmX, palmY, 4, palmX, palmY, 56 * pulse);
      palmGrad.addColorStop(0, '#ffffff');
      palmGrad.addColorStop(0.45, midCol);
      palmGrad.addColorStop(1, 'rgba(' + outerRgb + ', 0)');
      ctx.fillStyle = palmGrad;
      ctx.beginPath();
      ctx.arc(palmX, palmY, 56 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // 5. Four traveling concentric shockwave rings along beam
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 4; i++) {
        const travel = (this.time * 3.8 + i * 0.25) % 1;
        const rx = palmX + fighter.facing * (curLen * travel);
        const ry = (hOuter * 0.56) * (0.88 + travel * 0.3);
        ctx.save();
        ctx.globalAlpha = fadeOut * (1 - travel * 0.45);
        ctx.beginPath();
        ctx.ellipse(rx, palmY, 10 + travel * 12, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 6. Crackling jagged lightning arcs around beam
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 2.2;
      for (let a = 0; a < 2; a++) {
        const sign = a === 0 ? -1 : 1;
        const segs = 10;
        ctx.beginPath();
        for (let s = 0; s <= segs; s++) {
          const frac = s / segs;
          const lx = palmX + fighter.facing * (curLen * frac);
          const jitter = Math.sin(this.time * 58 + s * 3.7 + a * 2.4) * (hOuter * 0.58) * (s === 0 || s === segs ? 0.15 : 1);
          const ly = palmY + sign * Math.abs(jitter) * (0.65 + (s % 2) * 0.35);
          if (s === 0) ctx.moveTo(lx, ly);
          else ctx.lineTo(lx, ly);
        }
        ctx.stroke();
      }

      // 7. Blazing tip impact orb flare
      const tipR = (f === 3 ? 88 : 70) * pulse;
      const tipGrad = ctx.createRadialGradient(tipX, palmY, 6, tipX, palmY, tipR);
      tipGrad.addColorStop(0, '#ffffff');
      tipGrad.addColorStop(0.35, midCol);
      tipGrad.addColorStop(0.7, outerCol);
      tipGrad.addColorStop(1, 'rgba(' + outerRgb + ', 0)');
      ctx.fillStyle = tipGrad;
      ctx.beginPath();
      ctx.arc(tipX, palmY, tipR, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    drawOkStampFX(ctx, fighter) {
      if (!fighter || fighter.state !== 'skill' || fighter.activeSkill !== 'skill4') return;
      const def = fighter.getSkillDef ? fighter.getSkillDef('skill4') : null;
      if (!def || def.ultimateType !== 'okstamp') return;

      const f = fighter.frame;
      if (f < 1) return;

      const groundY = window.MemePK.Config.ARENA.GROUND_Y;
      const tx = fighter.skyDropX;
      const col = fighter.accentColor || '#ff4d6d';
      const fade = f >= 4 ? Math.max(0, 1 - ((f - 4) * 0.5 + fighter.frameTimer * def.fps * 0.5)) : 1;
      const r = def.aoeRadius || 155;

      ctx.save();

      // 1. Subtle spotlight warning column
      const colAlpha = (f === 3 ? 0.42 : (f === 2 ? 0.28 : 0.16)) * fade;
      const cGrad = ctx.createLinearGradient(tx - r, 0, tx + r, 0);
      cGrad.addColorStop(0, 'rgba(255, 77, 109, 0)');
      cGrad.addColorStop(0.5, 'rgba(255, 110, 130, ' + colAlpha.toFixed(3) + ')');
      cGrad.addColorStop(1, 'rgba(255, 77, 109, 0)');
      ctx.fillStyle = cGrad;
      ctx.fillRect(tx - r, 0, r * 2, groundY + 6);

      // 2. Pulsing red comic target reticle & dashed circle on the floor (Frames 1..2)
      if (f === 1 || f === 2) {
        const pulse = 1 + Math.sin(this.time * 18) * 0.05;
        ctx.save();
        ctx.translate(tx, groundY + 2);
        ctx.scale(pulse, 0.26 * pulse);
        ctx.rotate(this.time * (f === 2 ? 4.5 : 2.2));
        ctx.strokeStyle = col;
        ctx.lineWidth = 7;
        ctx.setLineDash([24, 14]);
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
        ctx.stroke();

        // Crosshair ticks
        for (let i = 0; i < 4; i++) {
          const a = (Math.PI * 0.5) * i;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45);
          ctx.lineTo(Math.cos(a) * r * 1.12, Math.sin(a) * r * 1.12);
          ctx.stroke();
        }
        ctx.restore();

        if (f === 1) {
          ctx.save();
          ctx.font = '900 18px "Segoe UI", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.lineWidth = 5;
          ctx.strokeStyle = '#141822';
          ctx.strokeText('TARGET: OK', tx, groundY - 26);
          ctx.fillStyle = '#ffe066';
          ctx.fillText('TARGET: OK', tx, groundY - 26);
          ctx.restore();
        }
      }

      // 3. Flat red rubber-stamp imprint left on the arena floor (Frames 3..5)
      if (f >= 3) {
        ctx.save();
        ctx.translate(tx, groundY + 4);
        ctx.scale(1, 0.30);
        ctx.rotate(-0.08);
        ctx.globalAlpha = 0.92 * fade;

        ctx.fillStyle = 'rgba(255, 56, 86, 0.24)';
        ctx.strokeStyle = '#ff2d55';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.roundRect(-125, -72, 250, 144, 18);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = '#ffe3e8';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(-110, -58, 220, 116, 12);
        ctx.stroke();

        ctx.fillStyle = '#ff2d55';
        ctx.font = '900 72px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('OK 👌', 0, 4);
        ctx.restore();
      }

      // 4. Giant glossy Red Comic Rubber Stamp falling & slamming (Frames 2..5)
      if (f >= 2) {
        const startY = -280;
        const slamY = groundY - 95;
        let stampY = slamY;
        let stampAlpha = fade;
        if (f === 2) {
          const easeIn = Math.pow(Math.max(0, Math.min(1, fighter.skyDropProgress)), 2.3);
          stampY = startY + (slamY - startY) * easeIn;
        } else if (f >= 4) {
          stampY = slamY - (1 - fade) * 210;
        }

        ctx.save();
        ctx.translate(tx, stampY);
        ctx.globalAlpha = stampAlpha;

        // Speed lines behind plunging stamp
        if (f === 2) {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
          ctx.lineWidth = 5;
          [-108, -56, 0, 56, 108].forEach((sx, idx) => {
            const len = 95 + (idx % 2) * 55;
            ctx.beginPath();
            ctx.moveTo(sx, -180);
            ctx.lineTo(sx, -180 - len);
            ctx.stroke();
          });
          ctx.strokeStyle = 'rgba(255, 77, 109, 0.85)';
          ctx.lineWidth = 4;
          [-84, -28, 28, 84].forEach((sx) => {
            ctx.beginPath();
            ctx.moveTo(sx, -170);
            ctx.lineTo(sx, -310);
            ctx.stroke();
          });
        }

        // Comic squash on slam frame (Frame 3)
        if (f === 3) {
          ctx.scale(1.14, 0.86);
        }

        // Chunky wooden handle knob
        const knobGrad = ctx.createRadialGradient(-16, -152, 6, 0, -142, 48);
        knobGrad.addColorStop(0, '#f4b37a');
        knobGrad.addColorStop(0.55, '#c97236');
        knobGrad.addColorStop(1, '#7a3c16');
        ctx.fillStyle = knobGrad;
        ctx.strokeStyle = '#141822';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.roundRect(-24, -108, 48, 70, 14);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.ellipse(0, -142, 48, 36, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Glossy wooden shoulder plate
        ctx.fillStyle = '#b85d26';
        ctx.beginPath();
        ctx.roundRect(-124, -52, 248, 36, 12);
        ctx.fill();
        ctx.stroke();

        // Thick bright red rubber stamp block
        const rGrad = ctx.createLinearGradient(0, -24, 0, 96);
        rGrad.addColorStop(0, '#ff6b81');
        rGrad.addColorStop(0.5, '#e62e4d');
        rGrad.addColorStop(1, '#9e1931');
        ctx.fillStyle = rGrad;
        ctx.shadowColor = '#ff4d6d';
        ctx.shadowBlur = f === 3 ? 28 : 16;
        ctx.beginPath();
        ctx.roundRect(-132, -24, 264, 118, 16);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.stroke();

        // Crisp double white border & bold "OK 👌" face
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(-116, -10, 232, 90, 10);
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = '900 58px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('OK 👌', 0, 36);

        ctx.restore();
      }

      ctx.restore();
    }

    drawSeriousPunchFX(ctx, fighter) {
      if (!fighter || fighter.state !== 'skill' || fighter.activeSkill !== 'skill4') return;
      const def = fighter.getSkillDef ? fighter.getSkillDef('skill4') : null;
      if (!def || def.ultimateType !== 'seriouspunch') return;

      const f = fighter.frame;
      if (f < 1 || f > 3) return;

      const scale = window.MemePK.Config.ARENA.SPRITE_SCALE;
      const fistX = fighter.x + fighter.facing * (f === 1 ? -46 : 92) * scale;
      const fistY = fighter.y - 108 * scale;

      if (f === 1) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(255, 190, 80, 0.85)';
        ctx.lineWidth = 3;
        for (let i = 0; i < 6; i++) {
          const ang = this.time * 9 + (Math.PI * 2 * i) / 6;
          ctx.beginPath();
          ctx.arc(fistX, fistY, 34 + i * 6, ang, ang + 0.9);
          ctx.stroke();
        }
        ctx.restore();
        return;
      }

      // Massive One Punch Man conical pressure shockwave blasting across the arena!
      const prog = Math.max(0.12, Math.min(1, fighter.beamProgress));
      const fullLen = (def.hitbox ? def.hitbox.xMax : 920) - 85 * scale;
      const curLen = fullLen * prog;
      const endX = fistX + fighter.facing * curLen;
      const halfStart = 28;
      const halfEnd = 165 * (0.75 + 0.25 * prog);
      const fade = f === 3 ? Math.max(0.15, 1 - fighter.frameTimer * def.fps * 0.72) : 1;

      ctx.save();
      ctx.globalAlpha = fade;

      // Outer crimson-orange airblast cone
      const coneGrad = ctx.createLinearGradient(fistX, fistY, endX, fistY);
      coneGrad.addColorStop(0, 'rgba(255, 245, 200, 0.92)');
      coneGrad.addColorStop(0.28, 'rgba(255, 110, 45, 0.76)');
      coneGrad.addColorStop(0.75, 'rgba(230, 46, 56, 0.42)');
      coneGrad.addColorStop(1, 'rgba(255, 80, 50, 0)');
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(fistX, fistY - halfStart);
      ctx.lineTo(endX, fistY - halfEnd);
      ctx.lineTo(endX, fistY + halfEnd);
      ctx.lineTo(fistX, fistY + halfStart);
      ctx.closePath();
      ctx.fill();

      // Razor-sharp inner white shock core
      const coreGrad = ctx.createLinearGradient(fistX, fistY, endX, fistY);
      coreGrad.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
      coreGrad.addColorStop(0.55, 'rgba(255, 240, 190, 0.65)');
      coreGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.moveTo(fistX, fistY - halfStart * 0.52);
      ctx.lineTo(endX, fistY - halfEnd * 0.36);
      ctx.lineTo(endX, fistY + halfEnd * 0.36);
      ctx.lineTo(fistX, fistY + halfStart * 0.52);
      ctx.closePath();
      ctx.fill();

      // Expanding white manga pressure-wave rings along cone
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 4;
      for (let i = 0; i < 4; i++) {
        const t = ((this.time * 4.5 + i * 0.25) % 1) * prog;
        const rx = fistX + fighter.facing * (fullLen * t);
        const ry = halfStart + (halfEnd - halfStart) * (t / Math.max(0.1, prog));
        ctx.save();
        ctx.globalAlpha = fade * (1 - t * 0.6);
        ctx.beginPath();
        ctx.ellipse(rx, fistY, 16 + t * 22, ry * 0.92, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Violent manga wind-speed streaks
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 8; i++) {
        const lane = ((i / 7) - 0.5) * 2;
        const sStart = ((i * 97 + this.time * 1200) % (curLen * 0.7));
        const sx1 = fistX + fighter.facing * sStart;
        const sx2 = fistX + fighter.facing * Math.min(curLen, sStart + 140 + (i % 3) * 60);
        const sy1 = fistY + lane * (halfStart + (halfEnd - halfStart) * (sStart / Math.max(1, curLen)) * 0.85);
        ctx.beginPath();
        ctx.moveTo(sx1, sy1);
        ctx.lineTo(sx2, sy1);
        ctx.stroke();
      }

      ctx.restore();
    }

    drawFront(ctx) {
      for (let i = 0; i < this.rings.length; i++) {
        const r = this.rings[i];
        const alpha = 1 - r.life / r.maxLife;
        ctx.save();
        ctx.translate(r.x, r.y);
        ctx.scale(1, r.flatY);
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.lineWidth = Math.max(1.5, 6 * alpha);
        ctx.beginPath();
        ctx.arc(0, 0, r.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        const alpha = 1 - p.life / p.maxLife;
        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.fillStyle = p.color;
        if (p.shape === 'spark') {
          ctx.translate(p.x, p.y);
          ctx.rotate(Math.atan2(p.vy, p.vx));
          ctx.fillRect(-p.size * 1.4, -p.size * 0.35, p.size * 2.8, p.size * 0.7);
        } else if (p.shape === 'streak') {
          ctx.fillRect(p.x - p.size * 2.2, p.y - 1.5, p.size * 4.4, 3);
        } else if (p.shape === 'rock') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.life * 8);
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.85);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      for (let i = 0; i < this.texts.length; i++) {
        const t = this.texts[i];
        const progress = t.life / t.maxLife;
        const alpha = progress < 0.7 ? 1 : (1 - progress) / 0.3;
        const pop = progress < 0.14 ? (0.65 + (progress / 0.14) * 0.55) : (progress < 0.25 ? 1.2 - ((progress - 0.14) / 0.11) * 0.2 : 1.0);
        const fontSize = Math.round(28 * t.scale * pop);

        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.font = '900 ' + fontSize + 'px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 6;
        ctx.strokeStyle = 'rgba(10, 14, 24, 0.92)';
        ctx.strokeText(t.text, t.x, t.y);
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, t.x, t.y);
        ctx.restore();
      }
    }
  }

  window.MemePK.VFX = VFXSystem;
})();
