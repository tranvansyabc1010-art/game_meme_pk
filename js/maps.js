(function (root) {
  root.MemePK = root.MemePK || {};

  const LIST = [
    {
      id: 'colosseum',
      name: 'Đấu Trường Meme',
      icon: '🏟️',
      image: 'assets/bg/arena_bg.webp',
      accent: '#ffb703',
      desc: 'Sàn đấu rực lửa với ánh đèn sân khấu và tia sét bầu trời.'
    },
    {
      id: 'trada',
      name: 'Trà Đá Vỉa Hè',
      icon: '🧋',
      image: 'assets/bg/map_trada.webp',
      accent: '#38bdf8',
      desc: 'Ngã tư trà đá 3K, biển neon nhấp nháy, khói bánh mì bốc nghi ngút.'
    },
    {
      id: 'hoguom',
      name: 'Hồ Gươm',
      icon: '🐢',
      image: 'assets/bg/map_hoguom.webp',
      accent: '#f97316',
      desc: 'Hồ Gươm lung linh đèn lồng, mặt nước gợn sóng và lá vàng bay.'
    },
    {
      id: 'caurong',
      name: 'Cầu Rồng',
      icon: '🐉',
      image: 'assets/bg/map_caurong.webp',
      accent: '#ef4444',
      desc: 'Cầu Rồng Đà Nẵng phun lửa, phun nước, pháo hoa & hoa đăng rực sáng.'
    }
  ];

  const MAP = {};
  LIST.forEach(function (m) { MAP[m.id] = m; });

  class MapFX {
    constructor() {
      this.time = 0;
      this.lightningAlpha = 0;
      this.nextLightning = 2.6;
      this.fireworkTimer = 0.7;

      // Colosseum embers
      this.embers = [];
      for (let i = 0; i < 32; i++) {
        this.embers.push({
          x: Math.random() * 1280,
          y: Math.random() * 720,
          vx: (Math.random() - 0.5) * 28,
          vy: -18 - Math.random() * 34,
          r: 1.5 + Math.random() * 2.5,
          phase: Math.random() * Math.PI * 2,
          color: i % 3 === 0 ? '#ffe066' : (i % 3 === 1 ? '#ff9f43' : '#7dd3fc')
        });
      }

      // Tra Da steam wisps & string bulb coords
      this.steam = [];
      for (let i = 0; i < 16; i++) {
        const fromCart = i < 8;
        this.steam.push({
          baseX: fromCart ? 115 + Math.random() * 48 : 600 + Math.random() * 88,
          baseY: fromCart ? 415 : 410,
          yOff: Math.random() * 90,
          speed: 22 + Math.random() * 18,
          r: 8 + Math.random() * 12,
          phase: Math.random() * Math.PI * 2
        });
      }
      this.tradaBulbs = [
        { x: 135, y: 120 }, { x: 205, y: 145 }, { x: 275, y: 162 }, { x: 345, y: 174 },
        { x: 430, y: 130 }, { x: 495, y: 148 }, { x: 560, y: 158 },
        { x: 745, y: 150 }, { x: 810, y: 138 }, { x: 880, y: 120 },
        { x: 965, y: 146 }, { x: 1035, y: 170 }, { x: 1110, y: 186 }
      ];
      this.moths = [];
      for (let i = 0; i < 14; i++) {
        this.moths.push({
          x: 80 + Math.random() * 1120,
          y: 120 + Math.random() * 340,
          speed: 1.4 + Math.random() * 1.8,
          rx: 14 + Math.random() * 24,
          ry: 8 + Math.random() * 14,
          phase: Math.random() * Math.PI * 2
        });
      }

      // Ho Guom willow leaves & fireflies & lanterns
      this.leaves = [];
      for (let i = 0; i < 20; i++) {
        this.leaves.push({
          x: Math.random() * 1280,
          y: Math.random() * 680,
          vx: 18 + Math.random() * 26,
          vy: 20 + Math.random() * 24,
          size: 4 + Math.random() * 4,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 3.2,
          phase: Math.random() * Math.PI * 2,
          color: i % 2 === 0 ? '#facc15' : '#fb923c'
        });
      }
      this.fireflies = [];
      for (let i = 0; i < 22; i++) {
        this.fireflies.push({
          x: 160 + Math.random() * 960,
          y: 260 + Math.random() * 260,
          phase: Math.random() * Math.PI * 2,
          spd: 1.6 + Math.random() * 2.2,
          r: 2 + Math.random() * 2
        });
      }
      this.hoguomLanterns = [
        { x: 165, y: 192, c: '255, 86, 64', r: 44 },
        { x: 222, y: 165, c: '255, 214, 102', r: 40 },
        { x: 288, y: 148, c: '255, 92, 72', r: 42 },
        { x: 985, y: 162, c: '255, 110, 64', r: 46 },
        { x: 1085, y: 188, c: '94, 234, 212', r: 44 },
        { x: 1162, y: 220, c: '255, 214, 102', r: 38 }
      ];

      // Cau Rong flames, water spray, fireworks, lotus glow
      this.dragonFlames = [];
      for (let i = 0; i < 28; i++) {
        this.dragonFlames.push(this._makeFlameParticle(true));
      }
      this.waterSpray = [];
      for (let i = 0; i < 26; i++) {
        this.waterSpray.push(this._makeWaterParticle(true));
      }
      this.fireworks = [];
      this.sparklers = [];
      for (let i = 0; i < 16; i++) {
        const left = i < 8;
        this.sparklers.push({
          baseX: left ? 226 : 1044,
          baseY: 626,
          ang: Math.random() * Math.PI * 2,
          life: Math.random(),
          spd: 1.1 + Math.random() * 1.4,
          dist: 24 + Math.random() * 34
        });
      }
      this.lotusCoords = [
        { x: 375, y: 405 }, { x: 432, y: 416 }, { x: 722, y: 412 },
        { x: 775, y: 398 }, { x: 912, y: 412 }, { x: 1025, y: 395 }
      ];
    }

    _makeFlameParticle(randomAge) {
      return {
        age: randomAge ? Math.random() : 0,
        life: 0.45 + Math.random() * 0.42,
        speed: 220 + Math.random() * 210,
        spread: (Math.random() - 0.5) * 44,
        r: 10 + Math.random() * 18,
        hue: Math.random()
      };
    }

    _makeWaterParticle(randomAge) {
      return {
        age: randomAge ? Math.random() * 0.8 : 0,
        life: 0.72 + Math.random() * 0.45,
        vx: 70 + Math.random() * 105,
        vy: 15 + Math.random() * 45,
        r: 3 + Math.random() * 4.5
      };
    }

    _spawnFirework() {
      const palette = ['#ff4d6d', '#ffe066', '#38bdf8', '#c084fc', '#4ade80', '#ff9f1c'];
      const color = palette[Math.floor(Math.random() * palette.length)];
      const cx = 140 + Math.random() * 680;
      const cy = 50 + Math.random() * 165;
      const count = 16 + Math.floor(Math.random() * 10);
      const sparks = [];
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.16;
        const spd = 65 + Math.random() * 88;
        sparks.push({ vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, size: 2 + Math.random() * 2.2 });
      }
      this.fireworks.push({ x: cx, y: cy, age: 0, life: 1.05 + Math.random() * 0.35, color, sparks });
    }

    update(dt, mapId, crowdExcite) {
      this.time += dt;
      const excite = crowdExcite || 0;

      if (mapId === 'colosseum') {
        for (let i = 0; i < this.embers.length; i++) {
          const e = this.embers[i];
          e.x += e.vx * dt;
          e.y += (e.vy - excite * 28) * dt;
          if (e.y < -12) { e.y = 730; e.x = Math.random() * 1280; }
          if (e.x < -10) e.x = 1290;
          if (e.x > 1290) e.x = -10;
        }
        this.nextLightning -= dt;
        if (this.nextLightning <= 0) {
          this.lightningAlpha = 0.55 + excite * 0.3;
          this.nextLightning = 2.8 + Math.random() * 4.5 - excite * 1.4;
        }
        if (this.lightningAlpha > 0) this.lightningAlpha = Math.max(0, this.lightningAlpha - dt * 2.6);
      } else if (mapId === 'trada') {
        for (let i = 0; i < this.steam.length; i++) {
          const s = this.steam[i];
          s.yOff += s.speed * dt;
          if (s.yOff > 100) s.yOff = 0;
        }
      } else if (mapId === 'hoguom') {
        for (let i = 0; i < this.leaves.length; i++) {
          const l = this.leaves[i];
          l.x += (l.vx + Math.sin(this.time * 1.6 + l.phase) * 18) * dt;
          l.y += l.vy * dt;
          l.rot += l.vrot * dt;
          if (l.y > 700 || l.x > 1300) {
            l.x = Math.random() * 1020 - 40;
            l.y = -15 - Math.random() * 40;
          }
        }
      } else if (mapId === 'caurong') {
        for (let i = 0; i < this.dragonFlames.length; i++) {
          const f = this.dragonFlames[i];
          f.age += dt;
          if (f.age >= f.life) this.dragonFlames[i] = this._makeFlameParticle(false);
        }
        for (let i = 0; i < this.waterSpray.length; i++) {
          const w = this.waterSpray[i];
          w.age += dt;
          if (w.age >= w.life) this.waterSpray[i] = this._makeWaterParticle(false);
        }
        for (let i = 0; i < this.sparklers.length; i++) {
          const sp = this.sparklers[i];
          sp.life += sp.spd * dt;
          if (sp.life >= 1) {
            sp.life = 0;
            sp.ang = Math.random() * Math.PI * 2;
          }
        }
        this.fireworkTimer -= dt * (1 + excite * 1.6);
        if (this.fireworkTimer <= 0 && this.fireworks.length < 5) {
          this._spawnFirework();
          this.fireworkTimer = 0.85 + Math.random() * 1.35;
        }
        for (let i = this.fireworks.length - 1; i >= 0; i--) {
          const fw = this.fireworks[i];
          fw.age += dt;
          if (fw.age >= fw.life) this.fireworks.splice(i, 1);
        }
      }
    }

    draw(ctx, mapId, elapsed, crowdExcite) {
      const t = typeof elapsed === 'number' ? elapsed : this.time;
      const excite = crowdExcite || 0;

      ctx.save();
      if (mapId === 'colosseum') {
        this._drawColosseum(ctx, t, excite);
      } else if (mapId === 'trada') {
        this._drawTraDa(ctx, t, excite);
      } else if (mapId === 'hoguom') {
        this._drawHoGuom(ctx, t, excite);
      } else if (mapId === 'caurong') {
        this._drawCauRong(ctx, t, excite);
      }
      ctx.restore();
    }

    _drawColosseum(ctx, t, excite) {
      ctx.globalCompositeOperation = 'lighter';
      // Sweeping stadium spotlights
      const sweepL = Math.sin(t * 0.9) * 140;
      const sweepR = Math.cos(t * 0.8 + 1) * 140;
      const beamAlpha = 0.09 + excite * 0.09;

      let g = ctx.createLinearGradient(120, 0, 420 + sweepL, 580);
      g.addColorStop(0, 'rgba(255, 226, 120, ' + beamAlpha.toFixed(3) + ')');
      g.addColorStop(1, 'rgba(255, 226, 120, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(70, 0); ctx.lineTo(185, 0);
      ctx.lineTo(540 + sweepL, 620); ctx.lineTo(290 + sweepL, 620);
      ctx.closePath();
      ctx.fill();

      g = ctx.createLinearGradient(1160, 0, 860 + sweepR, 580);
      g.addColorStop(0, 'rgba(130, 210, 255, ' + beamAlpha.toFixed(3) + ')');
      g.addColorStop(1, 'rgba(130, 210, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(1095, 0); ctx.lineTo(1210, 0);
      ctx.lineTo(980 + sweepR, 620); ctx.lineTo(740 + sweepR, 620);
      ctx.closePath();
      ctx.fill();

      // Occasional storm lightning glow in sky
      if (this.lightningAlpha > 0.02) {
        const lg = ctx.createRadialGradient(640, 60, 10, 640, 110, 460);
        lg.addColorStop(0, 'rgba(215, 235, 255, ' + (this.lightningAlpha * 0.55).toFixed(3) + ')');
        lg.addColorStop(1, 'rgba(160, 190, 255, 0)');
        ctx.fillStyle = lg;
        ctx.fillRect(0, 0, 1280, 320);
      }

      // Floating golden embers
      for (let i = 0; i < this.embers.length; i++) {
        const e = this.embers[i];
        const a = 0.35 + 0.45 * Math.abs(Math.sin(t * 2.5 + e.phase));
        ctx.globalAlpha = a;
        ctx.fillStyle = e.color;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    _drawTraDa(ctx, t, excite) {
      ctx.globalCompositeOperation = 'lighter';

      // Soft pulsing neon halos on iconic signs
      const neonPulse = 0.16 + 0.08 * Math.sin(t * 3.1) + excite * 0.09;
      const signs = [
        { x: 214, y: 158, r: 95, c: '56, 224, 255' },
        { x: 465, y: 238, r: 120, c: '64, 185, 255' },
        { x: 848, y: 236, r: 125, c: '72, 190, 255' },
        { x: 642, y: 185, r: 110, c: '255, 200, 75' }
      ];
      for (let i = 0; i < signs.length; i++) {
        const s = signs[i];
        const gr = ctx.createRadialGradient(s.x, s.y, 8, s.x, s.y, s.r);
        gr.addColorStop(0, 'rgba(' + s.c + ',' + neonPulse.toFixed(3) + ')');
        gr.addColorStop(1, 'rgba(' + s.c + ',0)');
        ctx.fillStyle = gr;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Twinkling warm string bulbs along overhead wires
      for (let i = 0; i < this.tradaBulbs.length; i++) {
        const b = this.tradaBulbs[i];
        const tw = 0.25 + 0.22 * Math.sin(t * 3.2 + i * 1.3);
        const bg = ctx.createRadialGradient(b.x, b.y, 1, b.x, b.y, 26);
        bg.addColorStop(0, 'rgba(255, 240, 170,' + (tw * 1.5).toFixed(3) + ')');
        bg.addColorStop(1, 'rgba(255, 190, 80, 0)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(b.x, b.y, 26, 0, Math.PI * 2);
        ctx.fill();
      }

      // Fluttering lamp dust/moths
      for (let i = 0; i < this.moths.length; i++) {
        const m = this.moths[i];
        const mx = m.x + Math.cos(t * m.speed + m.phase) * m.rx;
        const my = m.y + Math.sin(t * m.speed * 1.4 + m.phase) * m.ry;
        ctx.fillStyle = 'rgba(255, 244, 196, 0.55)';
        ctx.beginPath();
        ctx.arc(mx, my, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Translucent steam wisps rising from bánh mì cart & trà đá counter
      ctx.globalCompositeOperation = 'source-over';
      for (let i = 0; i < this.steam.length; i++) {
        const s = this.steam[i];
        const p = s.yOff / 100;
        const alpha = Math.sin(p * Math.PI) * 0.24;
        const sx = s.baseX + Math.sin(t * 2 + s.phase + p * 3) * 14;
        const sy = s.baseY - s.yOff;
        ctx.fillStyle = 'rgba(248, 250, 255,' + alpha.toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(sx, sy, s.r * (0.7 + p * 0.9), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    _drawHoGuom(ctx, t, excite) {
      ctx.globalCompositeOperation = 'lighter';

      // Hanging lantern warm halos
      for (let i = 0; i < this.hoguomLanterns.length; i++) {
        const ln = this.hoguomLanterns[i];
        const pulse = 0.26 + 0.14 * Math.sin(t * 2.2 + i * 1.7) + excite * 0.08;
        const lg = ctx.createRadialGradient(ln.x, ln.y, 4, ln.x, ln.y, ln.r * 1.5);
        lg.addColorStop(0, 'rgba(' + ln.c + ',' + pulse.toFixed(3) + ')');
        lg.addColorStop(1, 'rgba(' + ln.c + ',0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(ln.x, ln.y, ln.r * 1.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Tortoise tower soft golden crown halo
      const tg = ctx.createRadialGradient(640, 232, 12, 640, 232, 155);
      tg.addColorStop(0, 'rgba(255, 224, 130,' + (0.14 + 0.06 * Math.sin(t * 1.8)).toFixed(3) + ')');
      tg.addColorStop(1, 'rgba(255, 200, 90, 0)');
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.arc(640, 232, 155, 0, Math.PI * 2);
      ctx.fill();

      // Animated shimmering lake water ripples
      for (let i = 0; i < 18; i++) {
        const ry = 388 + (i * 5.2);
        const rx = 240 + ((i * 83 + t * (16 + (i % 4) * 6)) % 820);
        const rw = 28 + Math.sin(t * 2.6 + i) * 14;
        const alpha = 0.12 + 0.12 * Math.sin(t * 3.1 + i * 1.9);
        ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 222, 120,' + alpha.toFixed(3) + ')' : 'rgba(130, 235, 255,' + alpha.toFixed(3) + ')';
        ctx.fillRect(rx, ry, rw, 2.2);
      }

      // Crowd lightstick glow pulses (left & right cheering meme squads)
      const stickCols = ['74, 222, 128', '192, 132, 252', '56, 189, 248', '255, 110, 150'];
      const stickBoost = 0.18 + excite * 0.22;
      for (let i = 0; i < 6; i++) {
        const xL = 18 + i * 28;
        const xR = 1090 + i * 28;
        const c = stickCols[i % stickCols.length];
        const sA = stickBoost * (0.55 + 0.45 * Math.sin(t * 4.5 + i * 1.2));
        ctx.fillStyle = 'rgba(' + c + ',' + sA.toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(xL, 355 + Math.sin(t * 4 + i) * 8, 18, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(xR, 352 + Math.cos(t * 4 + i) * 8, 18, 0, Math.PI * 2); ctx.fill();
      }

      // Floating fireflies near railing
      for (let i = 0; i < this.fireflies.length; i++) {
        const f = this.fireflies[i];
        const fx = f.x + Math.sin(t * f.spd * 0.6 + f.phase) * 26;
        const fy = f.y + Math.cos(t * f.spd * 0.8 + f.phase) * 14;
        const fa = 0.2 + 0.7 * Math.max(0, Math.sin(t * f.spd + f.phase));
        ctx.fillStyle = 'rgba(255, 242, 128,' + fa.toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(fx, fy, f.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Drifting golden willow leaves across the plaza
      ctx.globalCompositeOperation = 'source-over';
      for (let i = 0; i < this.leaves.length; i++) {
        const l = this.leaves[i];
        ctx.save();
        ctx.translate(l.x, l.y);
        ctx.rotate(l.rot);
        ctx.fillStyle = l.color;
        ctx.globalAlpha = 0.75;
        ctx.beginPath();
        ctx.ellipse(0, 0, l.size * 1.4, l.size * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }

    _drawCauRong(ctx, t, excite) {
      ctx.globalCompositeOperation = 'lighter';

      // Live Dragon fire-breath tongues shooting upper-right from mouth (~918, 160)
      for (let i = 0; i < this.dragonFlames.length; i++) {
        const f = this.dragonFlames[i];
        const p = f.age / f.life;
        const x = 918 + p * f.speed * 1.25;
        const y = 158 - p * f.speed * 0.52 + f.spread * p + Math.sin(t * 14 + i) * 10 * p;
        const r = f.r * (1 - p * 0.38);
        const alpha = (1 - p) * (0.34 + excite * 0.14);
        ctx.fillStyle = f.hue > 0.45
          ? 'rgba(255, 196, 48,' + alpha.toFixed(3) + ')'
          : 'rgba(255, 86, 32,' + alpha.toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Animated Dragon water-spray droplets arcing into Han River
      for (let i = 0; i < this.waterSpray.length; i++) {
        const w = this.waterSpray[i];
        const p = w.age / w.life;
        const x = 928 + w.vx * w.age;
        const y = 178 + w.vy * w.age + 210 * w.age * w.age;
        const alpha = (1 - p) * 0.46;
        ctx.fillStyle = 'rgba(175, 240, 255,' + alpha.toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(x, y, w.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Sky fireworks bursts
      for (let i = 0; i < this.fireworks.length; i++) {
        const fw = this.fireworks[i];
        const p = fw.age / fw.life;
        const alpha = Math.max(0, 1 - p);
        ctx.fillStyle = fw.color;
        for (let j = 0; j < fw.sparks.length; j++) {
          const sp = fw.sparks[j];
          const sx = fw.x + sp.vx * fw.age;
          const sy = fw.y + sp.vy * fw.age + 42 * fw.age * fw.age;
          ctx.globalAlpha = alpha * 0.85;
          ctx.beginPath();
          ctx.arc(sx, sy, sp.size * (1 - p * 0.45), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      // Lotus hoa đăng soft bobbing glow on river
      for (let i = 0; i < this.lotusCoords.length; i++) {
        const lc = this.lotusCoords[i];
        const bob = Math.sin(t * 2.1 + i * 1.4) * 3;
        const pulse = 0.24 + 0.14 * Math.sin(t * 3 + i);
        const lg = ctx.createRadialGradient(lc.x, lc.y + bob, 2, lc.x, lc.y + bob, 32);
        lg.addColorStop(0, 'rgba(255, 195, 120,' + pulse.toFixed(3) + ')');
        lg.addColorStop(1, 'rgba(255, 120, 90, 0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(lc.x, lc.y + bob, 32, 0, Math.PI * 2);
        ctx.fill();
      }

      // Foreground walkway sparklers (left & right stone floor corners)
      for (let i = 0; i < this.sparklers.length; i++) {
        const sp = this.sparklers[i];
        const p = sp.life;
        const sx = sp.baseX + Math.cos(sp.ang) * sp.dist * p;
        const sy = sp.baseY + Math.sin(sp.ang) * sp.dist * 0.55 * p;
        ctx.fillStyle = 'rgba(255, 224, 120,' + ((1 - p) * 0.8).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  root.MemePK.Maps = {
    LIST: LIST,
    MAP: MAP,
    get: function (id) { return MAP[id] || LIST[0]; }
  };
  root.MemePK.MapFX = MapFX;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = root.MemePK.Maps;
  }
})(typeof window !== 'undefined' ? window : globalThis);
