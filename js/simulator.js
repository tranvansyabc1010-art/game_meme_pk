(function () {
  window.MemePK = window.MemePK || {};

  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  class SkillSimulator {
    constructor(game) {
      this.game = game;
      this.cfg = window.MemePK.Config;
      this.chars = window.MemePK.Characters;
      this.audio = window.MemePK.Audio;
      this.vfx = new window.MemePK.VFX();

      this.openFlag = false;
      this.charId = 'doge';
      this.dummyCharId = 'flork';
      this.hero = null;
      this.dummy = null;
      this.projectiles = [];
      this.hitstopTimer = 0;
      this.shakeMag = 0;
      this.lastAction = 'punch';
      this.jToggleKick = false;
      this.dummyRefillTimer = 0;
      this.autoDemoLabel = '';

      this.ui = {
        overlay: document.getElementById('skillSimOverlay'),
        canvas: document.getElementById('skillSimCanvas'),
        charTabs: document.getElementById('simCharTabs'),
        mapTabs: document.getElementById('simMapTabs'),
        btnClose: document.getElementById('btnCloseSim'),
        title: document.getElementById('simSkillTitle'),
        meta: document.getElementById('simSkillMeta'),
        desc: document.getElementById('simSkillDesc'),
        btnJ: document.getElementById('simBtnJ'),
        btnK: document.getElementById('simBtnK'),
        btnU: document.getElementById('simBtnU'),
        btnI: document.getElementById('simBtnI'),
        btnO: document.getElementById('simBtnO'),
        btnL: document.getElementById('simBtnL'),
        btnQ: document.getElementById('simBtnQ'),
        btnDash: document.getElementById('simBtnDash')
      };

      this.ctx = this.ui.canvas ? this.ui.canvas.getContext('2d') : null;
      this.actionButtons = {
        punch: this.ui.btnJ,
        skill1: this.ui.btnK,
        skill2: this.ui.btnU,
        skill3: this.ui.btnI,
        skill4: this.ui.btnO,
        jump: this.ui.btnL,
        dodge: this.ui.btnQ,
        dash: this.ui.btnDash
      };
      this.tabButtons = {};
      this.mapTabButtons = {};

      this._bindUI();
    }

    _bindUI() {
      if (this.ui.btnClose) {
        this.ui.btnClose.addEventListener('click', () => this.close());
      }

      const map = [
        ['punch', this.ui.btnJ],
        ['skill1', this.ui.btnK],
        ['skill2', this.ui.btnU],
        ['skill3', this.ui.btnI],
        ['skill4', this.ui.btnO],
        ['jump', this.ui.btnL],
        ['dodge', this.ui.btnQ],
        ['dash', this.ui.btnDash]
      ];
      map.forEach(([key, btn]) => {
        if (!btn) return;
        btn.addEventListener('click', () => {
          this.audio.unlock();
          this.triggerSkill(key);
        });
      });
    }

    _buildCharTabs() {
      if (!this.ui.charTabs) return;
      this.ui.charTabs.innerHTML = '';
      this.tabButtons = {};

      this.chars.LIST.forEach((def) => {
        const btn = document.createElement('button');
        btn.className = 'btn sim-char-tab';
        btn.textContent = def.icon + ' ' + def.name;
        btn.dataset.char = def.id;
        btn.addEventListener('click', () => {
          this.audio.unlock();
          this.setCharacter(def.id);
        });
        this.ui.charTabs.appendChild(btn);
        this.tabButtons[def.id] = btn;
      });
    }

    _buildMapTabs() {
      if (!this.ui.mapTabs || !this.game.maps) return;
      this.ui.mapTabs.innerHTML = '';
      this.mapTabButtons = {};

      this.game.maps.LIST.forEach((m) => {
        const btn = document.createElement('button');
        btn.className = 'btn sim-map-tab';
        btn.textContent = m.icon + ' ' + m.name;
        btn.dataset.map = m.id;
        btn.addEventListener('click', () => {
          this.audio.unlock();
          this.game.setMap(m.id, false);
          this.syncMapTabs();
        });
        this.ui.mapTabs.appendChild(btn);
        this.mapTabButtons[m.id] = btn;
      });
      this.syncMapTabs();
    }

    syncMapTabs() {
      Object.keys(this.mapTabButtons).forEach((mid) => {
        this.mapTabButtons[mid].classList.toggle('active', mid === this.game.selectedMapId);
      });
    }

    isOpen() {
      return this.openFlag;
    }

    open(charId, initialSkillKey) {
      if (!this.ui.overlay || !this.game.assets || !Object.keys(this.game.assets).length) return;
      if (!Object.keys(this.tabButtons).length) this._buildCharTabs();
      if (!Object.keys(this.mapTabButtons).length) this._buildMapTabs();
      this.syncMapTabs();

      this.openFlag = true;
      this.ui.overlay.classList.add('show');
      this.setCharacter(charId || this.game.inspectedCharId || this.game.p1CharId || 'doge', true);

      if (initialSkillKey) {
        this.triggerSkill(initialSkillKey);
      } else {
        this._updateInfoPanel('punch');
      }
    }

    close() {
      this.openFlag = false;
      if (this.ui.overlay) this.ui.overlay.classList.remove('show');
      this.projectiles.length = 0;
      this.vfx.reset();
    }

    setCharacter(charId, skipAutoDemo) {
      const def = this.chars.get(charId);
      if (!def || !this.game.assets[def.id]) return;

      this.charId = def.id;
      const other = this.chars.LIST.find((c) => c.id !== def.id) || def;
      this.dummyCharId = other.id;

      Object.keys(this.tabButtons).forEach((cid) => {
        this.tabButtons[cid].classList.toggle('active', cid === this.charId);
      });

      this._spawnFighters(520);
      this._updateButtonLabels();
      if (!skipAutoDemo) {
        this._updateInfoPanel('punch');
      }
    }

    _spawnFighters(dummyX) {
      const heroAsset = this.game.assets[this.charId];
      const dummyAsset = this.game.assets[this.dummyCharId];
      if (!heroAsset || !dummyAsset) return;

      this.vfx.reset();
      this.projectiles.length = 0;
      this.hitstopTimer = 0;
      this.shakeMag = 0;
      this.dummyRefillTimer = 0;

      this.hero = new window.MemePK.Fighter({
        id: 'sim_hero',
        name: heroAsset.def.name,
        isAI: false,
        tagLabel: heroAsset.def.icon + ' ' + heroAsset.def.name.toUpperCase(),
        charDef: heroAsset.def,
        sheetData: heroAsset.data,
        sheetCanvas: heroAsset.img,
        accentColor: heroAsset.def.accent,
        beamRgb: heroAsset.def.beamRgb
      });

      this.dummy = new window.MemePK.Fighter({
        id: 'sim_dummy',
        name: 'Bia Tập',
        isAI: true,
        tagLabel: '🎯 BIA TẬP',
        charDef: dummyAsset.def,
        sheetData: dummyAsset.data,
        sheetCanvas: dummyAsset.img,
        accentColor: '#94a3b8',
        beamRgb: dummyAsset.def.rivalBeamRgb
      });

      this.dummy.maxHp = 9999;
      this.hero.resetForRound(360, 1);
      this.dummy.resetForRound(dummyX || 560, -1);
      this.hero.energy = 100;
      this.dummy.hp = 9999;
      this.dummy.displayHp = 9999;
    }

    _updateButtonLabels() {
      const def = this.chars.get(this.charId);
      if (!def) return;
      const lbls = def.labels || {};
      if (this.ui.btnJ) this.ui.btnJ.innerHTML = '<kbd>J</kbd> ' + (lbls.punch || 'Đấm Thường');
      if (this.ui.btnK) this.ui.btnK.innerHTML = '<kbd>K</kbd> ' + (lbls.skill1 || 'Chiêu 1');
      if (this.ui.btnU) this.ui.btnU.innerHTML = '<kbd>U</kbd> ' + (lbls.skill2 || 'Chiêu 2');
      if (this.ui.btnI) this.ui.btnI.innerHTML = '<kbd>I</kbd> ' + (lbls.skill3 || 'Chiêu 3');
      if (this.ui.btnO) this.ui.btnO.innerHTML = '<kbd>O</kbd> ' + (lbls.skill4 || 'Chiêu Cuối');
      if (this.ui.btnL) this.ui.btnL.innerHTML = '<kbd>L</kbd> Nhảy / Nhảy Kép';
      if (this.ui.btnQ) this.ui.btnQ.innerHTML = '<kbd>Q</kbd> Né Đòn';
      if (this.ui.btnDash) this.ui.btnDash.innerHTML = '<kbd>Shift</kbd> Lướt Nhanh';
    }

    _getIdealDummyX(actionKey) {
      if (!this.hero) return 560;
      const s2Def = this.hero.getSkillDef('skill2');
      const s4Def = this.hero.getSkillDef('skill4');

      if (actionKey === 'punch') return 500;
      if (actionKey === 'skill1') return 540;
      if (actionKey === 'skill2') {
        if (s2Def && (s2Def.teleportBehind || s2Def.burrowAmbush)) return 780;
        if (s2Def && s2Def.isTrap) return 560;
        if (s2Def && s2Def.type === 'projectile') return 770;
        return 640;
      }
      if (actionKey === 'skill3') {
        if (this.charId === 'lizard') return 680;
        if (this.charId === 'beluga') return 580;
        const isRush = this.charId === 'panda' || this.charId === 'flork' || this.charId === 'doge' || this.charId === 'duck' || this.charId === 'stork' || this.charId === 'carrot';
        return isRush ? 640 : 570;
      }
      if (actionKey === 'skill4') {
        if (s4Def && s4Def.ultimateType === 'timestop') return 760;
        if (s4Def && (s4Def.ultimateType === 'skydrop' || s4Def.ultimateType === 'okstamp' || s4Def.ultimateType === 'duckstampede' || s4Def.ultimateType === 'bsod' || s4Def.ultimateType === 'carrotmeteor' || s4Def.ultimateType === 'lizardspam' || s4Def.ultimateType === 'soryegeton' || s4Def.ultimateType === 'goalrain' || s4Def.ultimateType === 'signstorm')) return 840;
        if (s4Def && s4Def.ultimateType === 'seriouspunch') return 860;
        return 790;
      }
      if (actionKey === 'jump') return 760;
      if (actionKey === 'dash') return 780;
      return 560;
    }

    _updateInfoPanel(actionKey) {
      const def = this.chars.get(this.charId);
      if (!def) return;

      Object.keys(this.actionButtons).forEach((k) => {
        if (this.actionButtons[k]) {
          this.actionButtons[k].classList.toggle('active', k === actionKey);
        }
      });

      if (actionKey === 'jump') {
        if (this.ui.title) this.ui.title.textContent = '🦘 Nhảy / Nhảy Kép (L / L+L)';
        if (this.ui.meta) this.ui.meta.textContent = 'Lực nhảy: ' + def.stats.jumpVel + ' • Nhảy kép: ' + def.stats.doubleJumpVel + ' • 0 Nộ';
        if (this.ui.desc) this.ui.desc.textContent = 'Nhấn L để nhảy cao, nhấn thêm L trên không để bật nhảy kép né chiêu quét hoặc chưởng.';
        return;
      }

      if (actionKey === 'dash') {
        if (this.ui.title) this.ui.title.textContent = '💨 Lướt Nhanh (Shift / E)';
        if (this.ui.meta) this.ui.meta.textContent = 'Quãng đường: ' + def.stats.dashDistance + 'px • Bất tử 0.15s • Hồi: 2.0s';
        if (this.ui.desc) this.ui.desc.textContent = 'Dịch chuyển tức thời theo hướng di chuyển kèm tàn ảnh và miễn nhiễm sát thương trong thoáng chốc.';
        return;
      }

      if (actionKey === 'dodge') {
        if (this.ui.title) this.ui.title.textContent = '🌀 Né Đòn Hoàn Hảo (Q)';
        if (this.ui.meta) this.ui.meta.textContent = 'Cửa sổ né: 0.34s • Hồi: 3.0s • +15 Nộ khi né trúng';
        if (this.ui.desc) this.ui.desc.textContent = 'Dùng đúng lúc đòn đánh / đạn bay tới để né 0 sát thương và dịch chuyển ngay ra sau lưng đối phương!';
        return;
      }

      const sk = this.hero ? this.hero.getSkillDef(actionKey) : null;
      if (actionKey === 'punch' || actionKey === 'kick') {
        const isKick = actionKey === 'kick';
        if (this.ui.title) this.ui.title.textContent = isKick ? '[J→J] 🦵 Đá Tạt (Combo Đấm → Đá)' : '[J] ' + (def.labels.punch || 'Đấm Thường');
        if (this.ui.meta && sk) this.ui.meta.textContent = 'Tầm: ' + (isKick ? '192px' : '168px') + ' • Sát thương: ' + sk.damage + ' • Nộ: 0 • Hồi: ' + sk.cooldown.toFixed(2) + 's';
        if (this.ui.desc) this.ui.desc.textContent = isKick ? 'Đá tạt xoay vòng kèm vệt gió xanh — hất lùi địch! Bấm J lần nữa để quay lại Đấm.' : 'Đấm thường nhanh — bấm J lần nữa để nối sang cú Đá Tạt (J→J)!';
        return;
      }

      const metaEntry = (def.skillList || []).find((x) => x.skillKey === actionKey);
      if (this.ui.title) {
        this.ui.title.textContent = (metaEntry ? '[' + metaEntry.key + '] ' + metaEntry.name : actionKey);
      }
      if (this.ui.meta && sk) {
        const rangeTxt = metaEntry ? ('Tầm: ' + metaEntry.range + ' • ') : '';
        this.ui.meta.textContent = rangeTxt + 'Sát thương: ' + sk.damage + ' • Nộ: ' + sk.cost + ' • Hồi: ' + sk.cooldown.toFixed(1) + 's';
      }
      if (this.ui.desc) {
        this.ui.desc.textContent = (metaEntry && metaEntry.desc) ? metaEntry.desc : 'Xem thử hoạt ảnh, tầm đánh và hiệu ứng va chạm trực tiếp trên sân.';
      }
    }

    _resetPositionsForAction(actionKey) {
      if (!this.hero || !this.dummy) return;
      const groundY = this.cfg.ARENA.GROUND_Y;
      const idealDummyX = this._getIdealDummyX(actionKey);

      this.vfx.reset();
      this.projectiles.length = 0;
      this.hitstopTimer = 0;
      this.shakeMag = 0;
      this.dummyRefillTimer = 0;

      this.hero.x = actionKey === 'dash' ? 280 : 360;
      this.hero.y = groundY;
      this.hero.vx = 0;
      this.hero.vy = 0;
      this.hero.facing = 1;
      this.hero.state = 'idle';
      this.hero.activeSkill = null;
      this.hero.setAnim('idle', true);
      this.hero.jumpsRemaining = 2;
      this.hero.energy = 100;
      this.hero.dashCooldown = 0;
      this.hero.dashTimer = 0;
      this.hero.dodgeCooldown = 0;
      this.hero.dodgeWindow = 0;
      this.hero.slowTimer = 0;
      this.hero.silenceTimer = 0;
      this.hero.speedBuffTimer = 0;
      this.hero.deathMarkTimer = 0;
      this.hero.weakenTimer = 0;
      this.hero.weakenMult = 1.0;
      this.hero.shieldHp = 0;
      this.hero.shieldTimer = 0;
      this.hero.dotTimer = 0;
      this.hero.dotTickAccum = 0;
      this.hero.dotDps = 0;
      this.hero.pendingDotKO = false;
      this.hero.invulnTimer = 0;
      this.hero.beamProgress = 0;
      this.hero.skyDropProgress = 0;
      this.hero.pendingProjectile = null;
      this.hero.bufferedTongue = false;
      this.hero.comboCount = 0;
      this.hero.comboTimer = 0;
      for (const k of this.cfg.SKILL_ORDER) this.hero.cooldowns[k] = 0;

      this.dummy.x = idealDummyX;
      this.dummy.y = groundY;
      this.dummy.vx = 0;
      this.dummy.vy = 0;
      this.dummy.facing = -1;
      this.dummy.state = 'idle';
      this.dummy.activeSkill = null;
      this.dummy.setAnim('idle', true);
      this.dummy.hp = 9999;
      this.dummy.displayHp = 9999;
      this.dummy.stunTimer = 0;
      this.dummy.flashTimer = 0;
      this.dummy.deathMarkTimer = 0;
      this.dummy.weakenTimer = 0;
      this.dummy.weakenMult = 1.0;
      this.dummy.shieldHp = 0;
      this.dummy.shieldTimer = 0;
      this.dummy.dotTimer = 0;
      this.dummy.dotTickAccum = 0;
      this.dummy.dotDps = 0;
      this.dummy.pendingDotKO = false;
      this.dummy.invulnTimer = 0;
    }

    triggerSkill(actionKey) {
      if (!this.openFlag || !this.hero || !this.dummy) return;
      this.lastAction = actionKey;
      this._updateInfoPanel(actionKey);

      // Allow smooth live jump -> double-jump when user taps L mid-air!
      const groundY = this.cfg.ARENA.GROUND_Y;
      if (actionKey === 'jump' && this.hero.y < groundY - 6 && this.hero.jumpsRemaining > 0 && this.hero.state !== 'skill') {
        const empty = { left: false, right: false, jumpPressed: true, block: false, dash: false, jCombo: false, skill: null, skillDir: 0 };
        this.hero.update(1 / 60, empty, this.dummy, this.vfx, this.audio, false);
        this.vfx.spawnFloatingText(this.hero.x, this.hero.y - 185, 'NHẢY KÉP!', '#7dd3fc', 0.95);
        return;
      }

      this._resetPositionsForAction(actionKey);

      if (actionKey === 'jump') {
        const inp = { left: false, right: false, jumpPressed: true, block: false, dash: false, jCombo: false, skill: null, skillDir: 0 };
        this.hero.update(1 / 60, inp, this.dummy, this.vfx, this.audio, false);
        this.vfx.spawnFloatingText(this.hero.x, this.hero.y - 185, 'NHẢY! (Bấm L nữa)', '#7dd3fc', 0.92);
        return;
      }

      if (actionKey === 'dash') {
        this.hero.tryDash(1, this.vfx, this.audio);
        this.vfx.spawnFloatingText(this.hero.x, this.hero.y - 185, 'LƯỚT NHANH!', '#6ee7b7', 0.95);
        return;
      }

      if (actionKey === 'dodge') {
        this.hero.tryDodge(this.vfx, this.audio);
        this.vfx.spawnFloatingText(this.hero.x, this.hero.y - 185, 'NÉ ĐÒN! (0.34s)', '#67e8f9', 0.95);
        return;
      }

      if (actionKey === 'punch') {
        const playKick = this.jToggleKick;
        this.jToggleKick = !this.jToggleKick;
        const moveKey = playKick ? 'kick' : 'punch';
        this.lastAction = moveKey;
        this._updateInfoPanel(moveKey);
        this._resetPositionsForAction(moveKey);
        this.hero.trySkill(moveKey, this.vfx, this.audio, this.dummy);
        return;
      }

      if (this.cfg.SKILLS[actionKey]) {
        this.jToggleKick = false;
        this.hero.trySkill(actionKey, this.vfx, this.audio, this.dummy);
      }
    }

    handleKeyDown(key) {
      if (!this.openFlag) return false;
      if (key === 'escape') {
        this.close();
        return true;
      }
      if (key === 'j') { this.triggerSkill('punch'); return true; }
      if (key === 'k') { this.triggerSkill('skill1'); return true; }
      if (key === 'u') { this.triggerSkill('skill2'); return true; }
      if (key === 'i') { this.triggerSkill('skill3'); return true; }
      if (key === 'o') { this.triggerSkill('skill4'); return true; }
      if (key === 'l' || key === 'w' || key === 'arrowup' || key === ' ') { this.triggerSkill('jump'); return true; }
      if (key === 'q') { this.triggerSkill('dodge'); return true; }
      if (key === 'shift' || key === 'e') { this.triggerSkill('dash'); return true; }
      return false;
    }

    update(dt) {
      if (!this.openFlag || !this.hero || !this.dummy) return;

      if (this.game.mapFX) this.game.mapFX.update(dt, this.game.selectedMapId, 0.25);
      if (this.shakeMag > 0) this.shakeMag = Math.max(0, this.shakeMag - dt * 36);
      if (this.hitstopTimer > 0) {
        this.hitstopTimer -= dt;
        this.vfx.update(dt * 0.25);
        return;
      }

      this.vfx.update(dt);
      const empty = { left: false, right: false, jumpPressed: false, block: false, dash: false, jCombo: false, skill: null, skillDir: 0 };

      this.hero.energy = 100;
      this.hero.update(dt, empty, this.dummy, this.vfx, this.audio, false);
      this.dummy.update(dt, empty, this.hero, this.vfx, this.audio, false);

      if (this.hero.pendingShake > 0) {
        this.shakeMag = Math.max(this.shakeMag, this.hero.pendingShake);
        this.hero.pendingShake = 0;
      }

      // Pull & simulate projectiles/traps with identical physics
      if (this.hero.pendingProjectile) {
        const p = this.hero.pendingProjectile;
        this.hero.pendingProjectile = null;
        if (p.maxTraps > 0) {
          const same = [];
          for (let i = 0; i < this.projectiles.length; i++) {
            if (this.projectiles[i].ownerId === p.ownerId && this.projectiles[i].kind === p.kind) same.push(i);
          }
          while (same.length >= p.maxTraps) {
            this.projectiles.splice(same.shift(), 1);
            for (let j = 0; j < same.length; j++) same[j]--;
          }
        }
        this.projectiles.push(p);
      }
      this._updateProjectiles(dt);
      this._resolveHit();

      // Keep dummy healthy & gently re-center after long knockback
      if (this.dummy.hp < 5000) {
        this.dummy.hp = 9999;
        this.dummy.displayHp = 9999;
      }
      if (this.hero.state === 'idle' && this.dummy.state === 'idle' && this.projectiles.length === 0) {
        const idealX = this._getIdealDummyX(this.lastAction);
        if (Math.abs(this.dummy.x - idealX) > 90) {
          this.dummyRefillTimer += dt;
          if (this.dummyRefillTimer >= 0.9) {
            this.dummyRefillTimer = 0;
            this.dummy.x = idealX;
            this.dummy.facing = -1;
          }
        } else {
          this.dummyRefillTimer = 0;
        }
      }
    }

    _updateProjectiles(dt) {
      const W = this.cfg.ARENA.WIDTH;
      const groundY = this.cfg.ARENA.GROUND_Y;

      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const p = this.projectiles[i];
        if (p.isTrap) {
          p.life -= dt;
          if (p.life <= 0) {
            this.projectiles.splice(i, 1);
            continue;
          }
          if (!p.armed) {
            p.x += p.vx * dt;
            if (p.gravity > 0) {
              p.vy = (p.vy || 0) + p.gravity * dt;
              p.y += p.vy * dt;
              if (p.y >= groundY - p.h / 2 && p.vy > 0) {
                p.y = groundY - p.h / 2;
                p.vx = 0;
                p.vy = 0;
                p.gravity = 0;
                p.rot = 0;
                p.armed = true;
                this.vfx.spawnDoubleJumpRing(p.x, groundY, '#ef4444');
                this.audio.playMineDrop();
              }
            }
            p.rot += (p.vx >= 0 ? 1 : -1) * 10 * dt;
          }
        } else {
          p.x += p.vx * dt;
          if (p.boomerang && !p.returning && Math.abs(p.x - p.originX) >= (p.maxDist || 340)) {
            p.returning = true;
            p.vx = -p.vx;
            p.hitSet = {};
          }
          if (p.wallBounces > 0) {
            const lb = this.cfg.ARENA.LEFT_BOUND;
            const rb = this.cfg.ARENA.RIGHT_BOUND;
            if ((p.x <= lb + 12 && p.vx < 0) || (p.x >= rb - 12 && p.vx > 0)) {
              p.x = p.vx < 0 ? (lb + 12) : (rb - 12);
              p.vx = -p.vx * 1.05;
              p.wallBounces--;
              p.hitSet = {};
              if (this.vfx.spawnCrossbarSpark) this.vfx.spawnCrossbarSpark(p.x, p.y);
              if (this.audio.playCrossbarClang) this.audio.playCrossbarClang();
              this.vfx.spawnFloatingText(p.x, p.y - 48, 'DỘI XÀ! 🥅', '#fde047', 1.15);
            }
          }
          if (p.gravity > 0) {
            p.vy = (p.vy || 0) + p.gravity * dt;
            p.y += p.vy * dt;
            if (p.y >= groundY - p.h / 2 && p.vy > 0) {
              p.y = groundY - p.h / 2;
              if (p.bouncesLeft > 0) {
                p.bouncesLeft--;
                p.vy = -Math.max(360, Math.abs(p.vy) * 0.62);
                p.vx *= 0.88;
                this.vfx.spawnDoubleJumpRing(p.x, groundY, p.kind === 'egg' ? '#fef08a' : '#cbd5e1');
                if (p.kind === 'egg') this.audio.playEggBounce();
                else this.audio.playDumbbellBounce();
              } else {
                if (p.kind === 'egg') {
                  this.vfx.spawnEggSplat(p.x, p.y);
                  this.audio.playEggSplat();
                } else if (p.kind === 'coffee') {
                  this.vfx.spawnCoffeeSplash(p.x, p.y);
                  this.audio.playCoffeeSplash();
                } else {
                  this.vfx.spawnDumbbellImpact(p.x, p.y);
                  this.audio.playDumbbellHit();
                }
                this.projectiles.splice(i, 1);
                continue;
              }
            }
          }
          p.rot += (p.vx >= 0 ? 1 : -1) * 14 * dt;
        }

        if (p.x < -80 || p.x > W + 80) {
          this.projectiles.splice(i, 1);
          continue;
        }

        if (p.boomerang && p.returning && Math.abs(p.x - this.hero.x) < 42) {
          this.projectiles.splice(i, 1);
          continue;
        }

        if (p.vortexPull && this.dummy.invulnTimer <= 0 && this.dummy.dodgeWindow <= 0) {
          const vdx = p.x - this.dummy.x;
          const vr = p.vortexRadius || 210;
          if (Math.abs(vdx) <= vr && Math.abs(vdx) > 12) {
            this.dummy.x += Math.sign(vdx) * (p.vortexForce || 420) * dt;
            if (this.dummy._clampWalls) this.dummy._clampWalls();
          }
        }

        const pRect = { x: p.x - p.w / 2, y: p.y - p.h / 2, w: p.w, h: p.h };
        if (rectsOverlap(pRect, this.dummy.getHurtbox())) {
          if (p.hitSet && p.hitSet[this.dummy.id]) continue;
          const res = this.dummy.receiveHit(p.skillDef, this.hero, this.vfx, this.audio);
          if (res.perfectDodged) continue;
          this.dummy.hp = 9999;
          this.dummy.displayHp = 9999;
          if (p.kind === 'bullet') {
            this.vfx.spawnBulletImpact(p.x, p.y);
            this.audio.playBulletHit();
          } else if (p.kind === 'dumbbell') {
            this.vfx.spawnDumbbellImpact(p.x, p.y);
            this.audio.playDumbbellHit();
          } else if (p.kind === 'egg') {
            this.vfx.spawnEggSplat(p.x, p.y);
            this.audio.playEggSplat();
          } else if (p.kind === 'coffee') {
            this.vfx.spawnCoffeeSplash(p.x, p.y);
            this.audio.playCoffeeSplash();
          } else if (p.kind === 'carrot') {
            this.vfx.spawnCarrotBurst(p.x, p.y);
            this.audio.playCarrotHit();
          } else if (p.kind === 'tornado') {
            if (this.vfx.spawnTornadoHit) this.vfx.spawnTornadoHit(p.x, p.y);
            if (this.audio.playTornado) this.audio.playTornado();
          } else if (p.kind === 'soccerball') {
            if (this.vfx.spawnCrossbarSpark) this.vfx.spawnCrossbarSpark(p.x, p.y);
            if (this.audio.playSoccerKick) this.audio.playSoccerKick();
          } else if (p.kind === 'vortexhat') {
            if (this.vfx.spawnVortexHit) this.vfx.spawnVortexHit(p.x, p.y);
            if (this.audio.playHatVortex) this.audio.playHatVortex();
          } else if (p.kind === 'buttonmine') {
            this.vfx.spawnButtonMineBlast(p.x, p.y);
            this.audio.playButtonBoom();
            this.vfx.spawnFloatingText(p.x, p.y - 48, 'LIZARD!! 🔴', '#ef4444', 1.3);
          } else if (p.kind === 'tailtrap') {
            this.vfx.spawnTailTrapPop(p.x, p.y);
            this.audio.playTailPop();
          } else {
            this.vfx.spawnBrickShatter(p.x, p.y);
            this.audio.playBrickHit();
          }
          this.hitstopTimer = Math.max(this.hitstopTimer, p.skillDef.hitstop);
          this.shakeMag = Math.max(this.shakeMag, p.skillDef.shake);
          if (p.piercing || p.boomerang) {
            p.hitSet = p.hitSet || {};
            p.hitSet[this.dummy.id] = true;
          } else {
            this.projectiles.splice(i, 1);
          }
        }
      }
    }

    _resolveHit() {
      const hit = this.hero.getActiveHitbox();
      if (!hit) return;
      const def = hit.skillDef;
      if (!def.multiHit && this.hero.skillHasHit) return;
      if (this.hero.hitFramesTriggered.has(this.hero.frame)) return;

      if (rectsOverlap(hit, this.dummy.getHurtbox())) {
        this.hero.hitFramesTriggered.add(this.hero.frame);
        this.hero.skillHasHit = true;

        this.dummy.receiveHit(def, this.hero, this.vfx, this.audio);
        this.dummy.hp = 9999;
        this.dummy.displayHp = 9999;
        this.hitstopTimer = Math.max(this.hitstopTimer, def.hitstop);
        this.shakeMag = Math.max(this.shakeMag, def.shake);
      }
    }

    _resizeSimCanvas() {
      const c = this.ui.canvas;
      if (!c) return null;
      const rect = c.getBoundingClientRect();
      const cssW = rect.width > 0 ? rect.width : 1280;
      const cssH = rect.height > 0 ? rect.height : 720;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pw = Math.max(1, Math.round(cssW * dpr));
      const ph = Math.max(1, Math.round(cssH * dpr));
      if (c.width !== pw || c.height !== ph) {
        c.width = pw;
        c.height = ph;
      }
      const W = this.cfg.ARENA.WIDTH;
      const H = this.cfg.ARENA.HEIGHT;
      const scale = Math.min(pw / W, ph / H);
      return { pw, ph, scale, offX: (pw - W * scale) / 2, offY: (ph - H * scale) / 2 };
    }

    render() {
      if (!this.openFlag || !this.ctx || !this.hero || !this.dummy) return;
      const ctx = this.ctx;
      const W = this.cfg.ARENA.WIDTH;
      const H = this.cfg.ARENA.HEIGHT;
      const groundY = this.cfg.ARENA.GROUND_Y;
      const vt = this._resizeSimCanvas();

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, vt.pw, vt.ph);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      let sx = 0;
      let sy = 0;
      if (this.shakeMag > 0.2) {
        sx = (Math.random() - 0.5) * this.shakeMag * 2;
        sy = (Math.random() - 0.5) * this.shakeMag * 2;
      }

      ctx.save();
      ctx.setTransform(vt.scale, 0, 0, vt.scale, vt.offX + sx * vt.scale, vt.offY + sy * vt.scale);

      const mapEntry = this.game.mapImages && (this.game.mapImages[this.game.selectedMapId] || this.game.mapImages.colosseum);
      if (mapEntry && mapEntry.loaded && mapEntry.img) {
        ctx.drawImage(mapEntry.img, 0, 0, W, H);
        if (this.game.mapFX) {
          this.game.mapFX.draw(ctx, this.game.selectedMapId, this.game.mapFX.time, 0.25);
        }
        const floorShade = ctx.createLinearGradient(0, groundY - 90, 0, H);
        floorShade.addColorStop(0, 'rgba(10, 12, 24, 0)');
        floorShade.addColorStop(0.65, 'rgba(10, 12, 24, 0.22)');
        floorShade.addColorStop(1, 'rgba(8, 10, 20, 0.42)');
        ctx.fillStyle = floorShade;
        ctx.fillRect(0, groundY - 90, W, H - (groundY - 90));
      } else {
        const sky = ctx.createLinearGradient(0, 0, 0, groundY);
        sky.addColorStop(0, '#0d1022');
        sky.addColorStop(1, '#3b243f');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);
      }

      // Draw range ruler ticks along the ground for clear visual spacing feedback
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.fillStyle = 'rgba(226, 232, 240, 0.55)';
      ctx.font = '700 13px ui-monospace, SFMono-Regular, Consolas, monospace';
      ctx.textAlign = 'center';
      for (let dist = 200; dist <= 800; dist += 200) {
        const rx = 360 + dist;
        if (rx <= W - 40) {
          ctx.beginPath();
          ctx.moveTo(rx, groundY - 8);
          ctx.lineTo(rx, groundY + 12);
          ctx.stroke();
          ctx.fillText(dist + 'px', rx, groundY + 28);
        }
      }
      ctx.restore();

      this.vfx.drawBack(ctx);
      this.vfx.drawAfterimages(ctx);
      this.dummy.draw(ctx, false);
      this.hero.draw(ctx, false);
      this.vfx.drawProjectiles(ctx, this.projectiles);
      this.vfx.drawSkill4FX(ctx, this.hero, this.cfg.SKILLS.skill4);
      this.vfx.drawSkyDropFX(ctx, this.hero);
      this.vfx.drawOkStampFX(ctx, this.hero);
      this.vfx.drawSeriousPunchFX(ctx, this.hero);
      this.vfx.drawDuckStampedeFX(ctx, this.hero);
      if (this.vfx.drawBlizzardFX) this.vfx.drawBlizzardFX(ctx, this.hero);
      if (this.vfx.drawDuckMarchFX) this.vfx.drawDuckMarchFX(ctx, this.hero);
      this.vfx.drawBsodFX(ctx, this.hero);
      this.vfx.drawCarrotMeteorFX(ctx, this.hero);
      if (this.vfx.drawSoryeGeTonFX) this.vfx.drawSoryeGeTonFX(ctx, this.hero);
      if (this.vfx.drawGoalRainFX) this.vfx.drawGoalRainFX(ctx, this.hero);
      if (this.vfx.drawSignStormFX) this.vfx.drawSignStormFX(ctx, this.hero);
      this.vfx.drawTongueHookFX(ctx, this.hero);
      this.vfx.drawLizardSpamFX(ctx, this.hero);
      this.vfx.drawTimeStopOverlay(ctx, this.hero, this.dummy);
      this.vfx.drawFront(ctx);

      ctx.restore();
    }
  }

  window.MemePK.SkillSimulator = SkillSimulator;
})();
