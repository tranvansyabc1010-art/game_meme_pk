(function (root) {
  root.MemePK = root.MemePK || {};

  class Fighter {
    constructor(opts) {
      this.id = opts.id;
      this.name = opts.name;
      this.isAI = !!opts.isAI;
      this.tagLabel = opts.tagLabel || (this.isAI ? 'AI' : 'P1');
      this.charDef = opts.charDef || null;
      this.sheetData = opts.sheetData;
      this.sheetCanvas = opts.sheetCanvas;
      this.accentColor = opts.accentColor || (this.isAI ? '#c850ff' : '#3ddc84');
      this.beamRgb = opts.beamRgb || (this.isAI ? ['208, 82, 255', '240, 152, 255'] : ['61, 255, 125', '150, 255, 182']);

      this.x = 0;
      this.y = root.MemePK.Config.ARENA.GROUND_Y;
      this.vx = 0;
      this.vy = 0;
      this.facing = this.isAI ? -1 : 1;

      const stats = (opts.charDef && opts.charDef.stats) || {};
      this.maxHp = stats.maxHp || root.MemePK.Config.FIGHTER.MAX_HP;
      this.moveSpeed = stats.moveSpeed || root.MemePK.Config.FIGHTER.MOVE_SPEED;
      this.jumpVel = stats.jumpVel || root.MemePK.Config.FIGHTER.JUMP_VEL;
      this.doubleJumpVel = stats.doubleJumpVel || root.MemePK.Config.FIGHTER.DOUBLE_JUMP_VEL;
      this.dashDistance = stats.dashDistance || root.MemePK.Config.DASH.DISTANCE;

      this.hp = this.maxHp;
      this.displayHp = this.hp;
      this.energy = root.MemePK.Config.FIGHTER.START_ENERGY;

      this.state = 'idle';
      this.activeSkill = null;
      this.anim = 'idle';
      this.frame = 0;
      this.frameTimer = 0;

      this.cooldowns = { punch: 0, kick: 0, skill1: 0, skill2: 0, skill3: 0, skill4: 0 };
      this.hitFramesTriggered = new Set();
      this.skillHasHit = false;

      // Double-jump & J combo state
      this.jumpsRemaining = 2;
      this.jComboStage = 0;
      this.jComboTimer = 0;
      this.bufferedTongue = false;
      this.bufferedKick = false;

      // Dash & beam timers
      this.dashCooldown = 0;
      this.dashTimer = 0;
      this.dashDir = 1;
      this.dashAfterimageAccum = 0;
      this.invulnTimer = 0;
      this.dodgeCooldown = 0;
      this.dodgeWindow = 0;
      this.slowTimer = 0;
      this.silenceTimer = 0;
      this.speedBuffTimer = 0;
      this.deathMarkTimer = 0;
      this.deathMarkDmg = 0;
      this.weakenTimer = 0;
      this.weakenMult = 1.0;
      this.shieldHp = 0;
      this.shieldTimer = 0;
      this.dotTimer = 0;
      this.dotTickAccum = 0;
      this.dotDps = 0;
      this.pendingDotKO = false;
      this.pendingDeathMarkKO = false;
      this.pendingClearProj = false;
      this.beamProgress = 0;
      this.skyDropX = 640;
      this.skyDropProgress = 0;
      this.pendingProjectile = null;

      this.stunTimer = 0;
      this.blockImpactTimer = 0;
      this.flashTimer = 0;
      this.confuseTimer = 0;
      this.freezeTimer = 0;
      this.comboCount = 0;
      this.comboTimer = 0;
      this.pendingShake = 0;
    }

    resetForRound(spawnX, facing) {
      const cfg = root.MemePK.Config;
      this.x = spawnX;
      this.y = cfg.ARENA.GROUND_Y;
      this.vx = 0;
      this.vy = 0;
      this.facing = facing;

      this.hp = this.maxHp;
      this.displayHp = this.hp;
      this.energy = cfg.FIGHTER.START_ENERGY;

      this.state = 'idle';
      this.activeSkill = null;
      this.setAnim('idle', true);

      this.cooldowns = { punch: 0, kick: 0, skill1: 0, skill2: 0, skill3: 0, skill4: 0 };
      this.hitFramesTriggered.clear();
      this.skillHasHit = false;

      this.jumpsRemaining = 2;
      this.jComboStage = 0;
      this.jComboTimer = 0;
      this.bufferedTongue = false;
      this.bufferedKick = false;

      this.dashCooldown = 0;
      this.dashTimer = 0;
      this.dashDir = facing;
      this.dashAfterimageAccum = 0;
      this.invulnTimer = 0;
      this.dodgeCooldown = 0;
      this.dodgeWindow = 0;
      this.slowTimer = 0;
      this.silenceTimer = 0;
      this.speedBuffTimer = 0;
      this.deathMarkTimer = 0;
      this.deathMarkDmg = 0;
      this.weakenTimer = 0;
      this.weakenMult = 1.0;
      this.shieldHp = 0;
      this.shieldTimer = 0;
      this.dotTimer = 0;
      this.dotTickAccum = 0;
      this.dotDps = 0;
      this.pendingDotKO = false;
      this.pendingDeathMarkKO = false;
      this.pendingClearProj = false;
      this.beamProgress = 0;
      this.skyDropX = 640;
      this.skyDropProgress = 0;
      this.pendingProjectile = null;

      this.stunTimer = 0;
      this.blockImpactTimer = 0;
      this.flashTimer = 0;
      this.confuseTimer = 0;
      this.freezeTimer = 0;
      this.comboCount = 0;
      this.comboTimer = 0;
      this.pendingShake = 0;
    }

    setAnim(name, resetFrame) {
      if (this.anim === name && !resetFrame) return;
      this.anim = name;
      this.frame = 0;
      this.frameTimer = 0;
    }

    faceToward(targetX) {
      if (Math.abs(targetX - this.x) > 4) {
        this.facing = targetX >= this.x ? 1 : -1;
      }
    }

    canAct() {
      return this.state === 'idle' || this.state === 'walk' || this.state === 'block' || this.state === 'jump';
    }

    canDash() {
      if (this.state === 'ko' || this.state === 'hurt') return false;
      if (this.dashCooldown > 0 || this.dashTimer > 0) return false;
      return true;
    }

    canDodge() {
      if (this.state === 'ko' || this.freezeTimer > 0) return false;
      if (this.dodgeCooldown > 0 || this.dodgeWindow > 0) return false;
      return true;
    }

    tryDodge(vfx, audio) {
      if (!this.canDodge()) return false;
      const dCfg = root.MemePK.Config.DODGE;
      this.dodgeWindow = dCfg.WINDOW;
      this.dodgeCooldown = dCfg.COOLDOWN;
      this.state = 'idle';
      this.activeSkill = null;
      this.vx = 0;
      this.setAnim('idle', false);
      if (vfx && vfx.spawnDoubleJumpRing) {
        vfx.spawnDoubleJumpRing(this.x, this.y - 72, '#22d3ee');
      }
      if (audio && audio.playDodgeStance) audio.playDodgeStance();
      return true;
    }

    isReflectingProjectiles() {
      if (this.state !== 'skill' || !this.activeSkill) return false;
      const def = this.getSkillDef(this.activeSkill);
      return !!(def && def.reflectsProjectiles && this.frame >= 1 && this.frame <= 3);
    }

    tryDash(dir, vfx, audio) {
      if (!this.canDash()) return false;
      const dashCfg = root.MemePK.Config.DASH;
      const d = (dir === -1 || dir === 1) ? dir : this.facing;

      this.facing = d;
      this.dashDir = d;
      this.dashTimer = dashCfg.DURATION;
      this.invulnTimer = dashCfg.IFRAMES;
      this.dashCooldown = dashCfg.COOLDOWN;
      this.dashAfterimageAccum = 0;
      this.vy = 0;
      this.activeSkill = null;
      this.bufferedTongue = false;
      this.state = 'walk';
      this.setAnim('walk', false);

      const animMeta = this.sheetData.animations[this.anim] || this.sheetData.animations.idle;
      const fr = animMeta.frames[Math.min(this.frame, animMeta.frameCount - 1)];
      vfx.spawnAfterimage(this.sheetCanvas, fr, this.x, this.y, this.facing, root.MemePK.Config.ARENA.SPRITE_SCALE, this.accentColor);
      vfx.spawnDashBurst(this.x, this.y, d, this.accentColor);
      audio.playDash();
      return true;
    }

    getSkillDef(skillKey) {
      const base = root.MemePK.Config.SKILLS[skillKey];
      if (!base) return null;
      const ov = this.charDef && this.charDef.skillOverrides && this.charDef.skillOverrides[skillKey];
      return ov ? Object.assign({}, base, ov) : base;
    }

    canUseSkill(skillKey) {
      const def = this.getSkillDef(skillKey);
      if (!def) return false;
      if (this.state === 'ko' || this.state === 'hurt' || this.state === 'skill') return false;
      if (this.dashTimer > 0) return false;
      if (this.silenceTimer > 0 && (skillKey === 'skill2' || skillKey === 'skill3' || skillKey === 'skill4')) return false;
      if (this.cooldowns[skillKey] > 0) return false;
      if (this.energy < def.cost) return false;
      return true;
    }

    _startSkill(skillKey, vfx, audio, opponent) {
      const def = this.getSkillDef(skillKey);
      if (!def) return false;

      this.energy = Math.max(0, this.energy - def.cost);
      this.cooldowns[skillKey] = def.cooldown;
      this.state = 'skill';
      this.activeSkill = skillKey;
      this.hitFramesTriggered.clear();
      this.skillHasHit = false;
      this.beamProgress = 0;
      this.skyDropProgress = 0;
      this.vx = 0;
      const mappedAnim = (this.charDef && this.charDef.anims && this.charDef.anims[skillKey]) || def.anim;
      this.setAnim(mappedAnim, true);

      if (skillKey === 'punch') {
        this.jComboStage = 1;
        this.jComboTimer = root.MemePK.Config.FIGHTER.J_COMBO_WINDOW + 0.32;
        if (def.sfx === 'ora') audio.playOraBarrage();
        else if (def.sfx === 'duckpoke') audio.playDuckPoke();
        else if (def.sfx === 'keysmash') audio.playKeySmash();
        else if (def.sfx === 'spearthrust') audio.playSpearThrust();
        else if (def.sfx === 'lizardslap') audio.playLizardSlap();
        else if (def.sfx === 'catslap') audio.playCatSlap();
        else if (def.sfx === 'katanaslash' && audio.playKatanaSlash) audio.playKatanaSlash();
        else if (def.sfx === 'signbonk' && audio.playSignBonk) audio.playSignBonk();
        else audio.playPunch();
      } else if (skillKey === 'kick') {
        this.jComboStage = 0;
        this.jComboTimer = 0;
        this.bufferedKick = false;
        audio.playKick();
      } else if (skillKey === 'skill1') {
        if (def.sfx === 'bonk') audio.playBonk();
        else if (def.sfx === 'pan') audio.playPanBonk();
        else if (def.sfx === 'slipper') audio.playSlipperSlap();
        else if (def.sfx === 'monitor') audio.playMonitorSmash();
        else if (def.sfx === 'spearspin') audio.playSpearSpin();
        else if (def.sfx === 'politebow') audio.playPoliteParry();
        else if (def.sfx === 'tornado' && audio.playTornado) audio.playTornado();
        else if (def.sfx === 'soccerkick' && audio.playSoccerKick) audio.playSoccerKick();
        else if (def.sfx === 'shieldup') {
          if (audio.playShieldUp) audio.playShieldUp();
        }
        else audio.playTongue();
      } else if (skillKey === 'skill2') {
        if (def.teleportBehind) audio.playPoliteTeleport();
        else if (def.burrowAmbush && audio.playCaveBurrow) audio.playCaveBurrow();
        else if (def.sfx === 'wheelchairram' && audio.playWheelchairRam) audio.playWheelchairRam();
        else if (def.sfx === 'hatvortex' && audio.playHatVortex) audio.playHatVortex();
        else if (def.type !== 'projectile') audio.playWater();
      } else if (skillKey === 'skill3') {
        if (def.sfx === 'uppercut') audio.playUppercut();
        else if (def.sfx === 'chairdrift') audio.playChairDrift();
        else if (def.sfx === 'carrotrush') audio.playCarrotRocket();
        else if (def.sfx === 'tonguehook') audio.playTongueHook();
        else if (def.sfx === 'teadrain') audio.playTeaSip();
        else if (def.sfx === 'spiritslash' && audio.playSpiritSlash) audio.playSpiritSlash();
        else if (def.sfx === 'varredcard' && audio.playVarWhistle) audio.playVarWhistle();
        else if (def.sfx === 'grasstrap' && audio.playGrassTrap) audio.playGrassTrap();
        else if (def.sfx === 'duckrush') {
          audio.playDuckQuack();
          vfx.spawnFeatherBurst(this.x, this.y, this.facing);
        } else audio.playHammerJump();
      } else if (skillKey === 'skill4') {
        if (def.ultimateType === 'skydrop' || def.ultimateType === 'okstamp' || def.ultimateType === 'duckstampede' || def.ultimateType === 'bsod' || def.ultimateType === 'carrotmeteor' || def.ultimateType === 'lizardspam' || def.ultimateType === 'timestop' || def.ultimateType === 'blizzard' || def.ultimateType === 'duckmarch' || def.ultimateType === 'carrotbarrage' || def.ultimateType === 'soryegeton' || def.ultimateType === 'goalrain' || def.ultimateType === 'signstorm') {
          const arena = root.MemePK.Config.ARENA;
          const targetX = opponent ? opponent.x : (this.x + this.facing * 240);
          this.skyDropX = Math.max(arena.LEFT_BOUND + 60, Math.min(arena.RIGHT_BOUND - 60, targetX));
          if (def.ultimateType === 'okstamp') audio.playFlorkCharge();
          else if (def.ultimateType === 'duckstampede' || def.ultimateType === 'duckmarch') audio.playDuckUltCharge();
          else if (def.ultimateType === 'bsod') audio.playBsodCharge();
          else if (def.ultimateType === 'carrotmeteor' || def.ultimateType === 'carrotbarrage') audio.playCarrotUltCharge();
          else if (def.ultimateType === 'lizardspam') audio.playLizardButtonMash();
          else if (def.ultimateType === 'timestop') audio.playTimeStopCharge();
          else if (def.ultimateType === 'blizzard') audio.playBlizzard();
          else if (def.ultimateType === 'soryegeton' && audio.playMastery7) audio.playMastery7();
          else if (def.ultimateType === 'goalrain' && audio.playVarWhistle) audio.playVarWhistle();
          else if (def.ultimateType === 'signstorm' && audio.playSignStorm) audio.playSignStorm();
          else audio.playBuddhaCharge();
        } else if (def.ultimateType === 'seriouspunch') {
          audio.playSeriousCharge();
        } else {
          audio.playBeamCharge();
        }
        vfx.spawnAuraBurst(this.x, this.y, this.accentColor);
        vfx.triggerUltFlash(this.accentColor, 0.38);
      }
      if (this.charDef && this.charDef.id === 'yasuo') {
        if (vfx && vfx.spawnFloatingText) {
          vfx.spawnFloatingText(this.x, this.y - 188, 'HASAGI!', this.accentColor || '#7dd3fc', 1.25);
        }
        if (skillKey === 'skill1' && audio && audio.playHasagi) audio.playHasagi();
      }
      return true;
    }

    trySkill(skillKey, vfx, audio, opponent) {
      if (!this.canUseSkill(skillKey)) return false;
      return this._startSkill(skillKey, vfx, audio, opponent);
    }

    triggerJCombo(vfx, audio, opponent) {
      const cfg = root.MemePK.Config;
      if (this.state === 'skill' && this.activeSkill === 'punch' && this.frame >= 2) {
        if (this.cooldowns.skill1 <= 0) {
          this.bufferedTongue = true;
          return true;
        }
        return false;
      }
      if (this.jComboStage === 1 && this.jComboTimer > 0 && this.canUseSkill('skill1')) {
        this.jComboStage = 0;
        this.jComboTimer = 0;
        this.bufferedTongue = false;
        return this._startSkill('skill1', vfx, audio, opponent);
      }
      if (this.canUseSkill('punch')) {
        this.jComboStage = 1;
        this.jComboTimer = cfg.FIGHTER.J_COMBO_WINDOW + 0.35;
        this.bufferedTongue = false;
        return this._startSkill('punch', vfx, audio, opponent);
      }
      return false;
    }

    update(dt, input, opponent, vfx, audio, frozen) {
      const cfg = root.MemePK.Config;
      const groundY = cfg.ARENA.GROUND_Y;

      // Trailing HP drain always animates smoothly
      if (this.displayHp > this.hp) {
        this.displayHp = Math.max(this.hp, this.displayHp - 360 * dt);
      } else {
        this.displayHp = this.hp;
      }

      if (frozen) return;

      // Time Stop Freeze lock (Beluga ultimate): locks motion, input & animation!
      if (this.freezeTimer > 0) {
        if (this.flashTimer > 0) this.flashTimer = Math.max(0, this.flashTimer - dt);
        this.freezeTimer = Math.max(0, this.freezeTimer - dt);
        if (this.freezeTimer <= 0 && audio && audio.playTimeResume) {
          audio.playTimeResume();
        }
        return;
      }

      // Cooldown & status timers
      const cdRate = this.speedBuffTimer > 0 ? 1.35 : 1.0;
      for (const k of cfg.SKILL_ORDER) {
        if (this.cooldowns[k] > 0) {
          this.cooldowns[k] = Math.max(0, this.cooldowns[k] - dt * cdRate);
        }
      }
      if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
      if (this.dodgeCooldown > 0) this.dodgeCooldown = Math.max(0, this.dodgeCooldown - dt);
      if (this.dodgeWindow > 0) this.dodgeWindow = Math.max(0, this.dodgeWindow - dt);
      if (this.slowTimer > 0) this.slowTimer = Math.max(0, this.slowTimer - dt);
      if (this.silenceTimer > 0) this.silenceTimer = Math.max(0, this.silenceTimer - dt);
      if (this.speedBuffTimer > 0) this.speedBuffTimer = Math.max(0, this.speedBuffTimer - dt);
      if (this.weakenTimer > 0) {
        this.weakenTimer = Math.max(0, this.weakenTimer - dt);
        if (this.weakenTimer <= 0) this.weakenMult = 1.0;
      }
      if (this.shieldTimer > 0) {
        this.shieldTimer = Math.max(0, this.shieldTimer - dt);
        if (this.shieldTimer <= 0) this.shieldHp = 0;
      }
      if (this.dotTimer > 0 && this.state !== 'ko') {
        this.dotTimer = Math.max(0, this.dotTimer - dt);
        this.dotTickAccum += dt;
        while (this.dotTickAccum >= 0.5) {
          this.dotTickAccum -= 0.5;
          const tickDmg = Math.max(1, Math.round((this.dotDps || 22) * 0.5));
          let rem = tickDmg;
          if (this.shieldHp > 0) {
            const abs = Math.min(this.shieldHp, rem);
            this.shieldHp -= abs;
            rem -= abs;
            if (this.shieldHp <= 0) {
              this.shieldTimer = 0;
              if (vfx && vfx.spawnShieldPop) vfx.spawnShieldPop(this.x, this.y - 88);
              if (audio && audio.playShieldBreak) audio.playShieldBreak();
            }
          }
          if (rem > 0) {
            this.hp = Math.max(0, this.hp - rem);
          }
          if (vfx && vfx.spawnThornBleed) vfx.spawnThornBleed(this.x, this.y - 38);
          vfx.spawnFloatingText(this.x, this.y - 160, '-' + tickDmg + ' 🌿', '#4ade80', 0.85);
          if (this.hp <= 0) {
            this.state = 'ko';
            this.activeSkill = null;
            this.vy = -420;
            this.vx = -this.facing * 260;
            this.pendingDotKO = true;
            break;
          }
        }
        if (this.dotTimer <= 0) {
          this.dotTickAccum = 0;
          this.dotDps = 0;
        }
      }
      if (this.deathMarkTimer > 0 && this.state !== 'ko') {
        this.deathMarkTimer = Math.max(0, this.deathMarkTimer - dt);
        if (this.deathMarkTimer <= 0) {
          const popDmg = this.deathMarkDmg || 78;
          this.deathMarkDmg = 0;
          if (vfx && vfx.spawnDeathMarkPop) vfx.spawnDeathMarkPop(this.x, this.y - 102);
          if (audio && audio.playDeathMarkPop) audio.playDeathMarkPop();
          const res = this.receiveHit({
            damage: popDmg,
            kbX: 220,
            kbY: 320,
            stun: 0.42,
            hitstop: 0.06,
            shake: 14,
            energyGain: 6,
            color: '#ec4899',
            floatingWord: 'NỔ ẤN! 💀',
            isParryCounter: true
          }, opponent || this, vfx, audio);
          this.pendingShake = Math.max(this.pendingShake, 14);
          if (res && res.ko) this.pendingDeathMarkKO = true;
        }
      }
      if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      if (this.flashTimer > 0) this.flashTimer = Math.max(0, this.flashTimer - dt);
      if (this.confuseTimer > 0) {
        this.confuseTimer = Math.max(0, this.confuseTimer - dt);
        input = Object.assign({}, input, {
          left: input.right,
          right: input.left,
          skillDir: -(input.skillDir || 0)
        });
      }
      if (this.blockImpactTimer > 0) this.blockImpactTimer = Math.max(0, this.blockImpactTimer - dt);
      if (this.comboTimer > 0) {
        this.comboTimer -= dt;
        if (this.comboTimer <= 0) this.comboCount = 0;
      }
      if (this.jComboTimer > 0 && !(this.state === 'skill' && this.activeSkill === 'punch')) {
        this.jComboTimer -= dt;
        if (this.jComboTimer <= 0) this.jComboStage = 0;
      }

      // Passive energy regen while alive
      if (this.state !== 'ko') {
        this.energy = Math.min(cfg.FIGHTER.MAX_ENERGY, this.energy + cfg.FIGHTER.ENERGY_REGEN * dt);
      }

      const onGround = this.y >= groundY - 0.5;
      if (onGround && this.vy >= 0) {
        this.jumpsRemaining = 2;
      }

      // Active Blink Dash motion
      if (this.dashTimer > 0 && this.state !== 'ko') {
        const dashCfg = cfg.DASH;
        const speed = this.dashDistance / dashCfg.DURATION;
        this.dashTimer = Math.max(0, this.dashTimer - dt);
        this.x += this.dashDir * speed * dt;
        this.vy = 0;
        this._clampWalls();

        this.dashAfterimageAccum += dt;
        if (this.dashAfterimageAccum >= 0.022) {
          this.dashAfterimageAccum = 0;
          const animMeta = this.sheetData.animations[this.anim] || this.sheetData.animations.idle;
          const fr = animMeta.frames[Math.min(this.frame, animMeta.frameCount - 1)];
          vfx.spawnAfterimage(this.sheetCanvas, fr, this.x, this.y, this.facing, cfg.ARENA.SPRITE_SCALE, this.accentColor);
        }

        if (this.dashTimer <= 0) {
          this.state = onGround ? 'idle' : 'jump';
          this.setAnim(onGround ? 'idle' : 'jump', false);
        }
        return;
      }

      if (this.state === 'ko') {
        this.vx *= 0.88;
        this.vy += cfg.FIGHTER.GRAVITY * dt;
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        if (this.y >= groundY) {
          this.y = groundY;
          this.vy = 0;
          this.vx *= 0.72;
        }
        this.setAnim('hurt', false);
        this.frame = 1;
        this._clampWalls();
        return;
      }

      // Check Q Perfect Dodge input (responsive defensive stance!)
      if (input.dodge && this.canDodge()) {
        this.tryDodge(vfx, audio);
        return;
      }

      // Check instant blink dash input
      if (input.dash && this.canDash()) {
        const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
        this.tryDash(moveDir !== 0 ? moveDir : this.facing, vfx, audio);
        return;
      }

      // Capture J -> J (kick) and J -> K (skill1) cancel buffers while punching/kicking
      if (this.state === 'skill' && this.activeSkill === 'punch') {
        if (input.skill === 'skill1' && this.frame >= 2 && this.cooldowns.skill1 <= 0) {
          this.bufferedTongue = true;
        } else if ((input.skill === 'punch' || input.jCombo) && this.frame >= 2 && this.cooldowns.kick <= 0) {
          this.bufferedKick = true;
        }
      } else if (this.state === 'skill' && this.activeSkill === 'kick') {
        if (input.skill === 'skill1' && this.frame >= 2 && this.cooldowns.skill1 <= 0) {
          this.bufferedTongue = true;
        }
      }

      if (this.state === 'hurt') {
        this.stunTimer -= dt;
        this.vx *= onGround ? 0.86 : 0.96;
        if (this.stunTimer <= 0 && onGround) {
          this.state = 'idle';
          this.vx = 0;
          this.setAnim('idle', true);
        } else {
          this.frame = this.stunTimer > 0.16 ? 0 : 1;
        }
      } else if (this.state === 'skill') {
        const def = this.getSkillDef(this.activeSkill);
        if (def.lungeFrames && def.lungeFrames.indexOf(this.frame) !== -1) {
          this.vx = this.facing * def.lungeSpeed;
        } else if (def.retreatFrames && def.retreatFrames.indexOf(this.frame) !== -1) {
          this.vx = -this.facing * (def.retreatSpeed || 320);
        } else {
          this.vx *= 0.80;
        }

        if (this.activeSkill === 'skill4') {
          if ((def.ultimateType === 'skydrop' || def.ultimateType === 'okstamp' || def.ultimateType === 'duckstampede' || def.ultimateType === 'bsod' || def.ultimateType === 'carrotmeteor') && this.frame === 2) {
            this.skyDropProgress = Math.min(1, this.skyDropProgress + dt * 6.5);
          } else if ((def.ultimateType === 'lizardspam' || def.ultimateType === 'soryegeton' || def.ultimateType === 'goalrain' || def.ultimateType === 'signstorm') && opponent) {
            const arena = root.MemePK.Config.ARENA;
            this.skyDropX = Math.max(arena.LEFT_BOUND + 60, Math.min(arena.RIGHT_BOUND - 60, opponent.x));
          } else if (this.frame === 2 || this.frame === 3) {
            this.beamProgress = Math.min(1, this.beamProgress + dt * 9.5);
          }
        }

        this.frameTimer += dt;
        const frameDur = 1 / def.fps;
        const mappedAnim = (this.charDef && this.charDef.anims && this.charDef.anims[def.key]) || def.anim;
        const animMeta = this.sheetData.animations[mappedAnim] || this.sheetData.animations.idle;
        const totalFrames = (def.key === 'kick' && !this.sheetData.animations.kick) ? (def.frameCount || 5) : animMeta.frameCount;
        while (this.frameTimer >= frameDur) {
          this.frameTimer -= frameDur;
          if (this.activeSkill === 'punch' && this.bufferedTongue && this.frame >= 4 && this.cooldowns.skill1 <= 0) {
            this.bufferedTongue = false;
            this.bufferedKick = false;
            this.jComboStage = 0;
            this.jComboTimer = 0;
            this._startSkill('skill1', vfx, audio, opponent);
            break;
          }
          if (this.activeSkill === 'punch' && this.bufferedKick && this.frame >= 4 && this.cooldowns.kick <= 0) {
            this.bufferedKick = false;
            this._startSkill('kick', vfx, audio, opponent);
            break;
          }
          if (this.activeSkill === 'kick' && this.bufferedTongue && this.frame >= 3 && this.cooldowns.skill1 <= 0) {
            this.bufferedTongue = false;
            this._startSkill('skill1', vfx, audio, opponent);
            break;
          }
          if (this.frame < totalFrames - 1) {
            this.frame++;
            this._onSkillFrameEnter(def.key, this.frame, vfx, audio, opponent);
          } else {
            this.state = onGround ? 'idle' : 'jump';
            this.activeSkill = null;
            this.bufferedTongue = false;
            this.bufferedKick = false;
            this.beamProgress = 0;
            this.skyDropProgress = 0;
            this.vx = 0;
            this.setAnim(onGround ? 'idle' : 'jump', true);
            break;
          }
        }
      } else {
        // Explicit command skill trigger (J1 punch -> J2 kick, K skill1, U skill2, I skill3, O skill4)
        if (input.skill === 'punch' && this.jComboStage === 1 && this.jComboTimer > 0 && this.canUseSkill('kick')) {
          if (input.skillDir === -1 || input.skillDir === 1) this.facing = input.skillDir;
          else if (this.isAI && opponent) this.faceToward(opponent.x);
          this.trySkill('kick', vfx, audio, opponent);
        } else if (input.skill && this.canUseSkill(input.skill)) {
          if (input.skillDir === -1 || input.skillDir === 1) {
            this.facing = input.skillDir;
          } else if (this.isAI && opponent) {
            this.faceToward(opponent.x);
          }
          this.trySkill(input.skill, vfx, audio, opponent);
        } else if (input.jCombo) {
          if (input.skillDir === -1 || input.skillDir === 1) {
            this.facing = input.skillDir;
          } else if (this.isAI && opponent) {
            this.faceToward(opponent.x);
          }
          this.triggerJCombo(vfx, audio, opponent);
        } else {
          const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);

          // Movement-driven Left/Right facing flip (both ground and air!)
          if (moveDir !== 0) {
            this.facing = moveDir > 0 ? 1 : -1;
          }

          // Edge-triggered K jump & K+K higher double-jump
          if (input.jumpPressed && this.jumpsRemaining > 0) {
            if (onGround) {
              this.vy = -this.jumpVel;
              this.y = groundY - 1;
              this.jumpsRemaining = 1;
              this.state = 'jump';
              this.setAnim('jump', true);
              audio.playJump();
            } else {
              this.vy = Math.min(this.vy - 240, -this.doubleJumpVel);
              this.jumpsRemaining = 0;
              this.state = 'jump';
              this.setAnim('jump', false);
              this.frame = 1;
              vfx.spawnDoubleJumpRing(this.x, this.y, this.accentColor);
              audio.playDoubleJump();
            }
          }

          if (input.block && onGround && !input.jumpPressed) {
            this.state = 'block';
            this.vx *= 0.72;
            this.setAnim('block', false);
            this.frame = this.blockImpactTimer > 0 ? 1 : 0;
          } else if (this.y < groundY - 0.5) {
            this.state = 'jump';
            const spdMultA = (this.slowTimer > 0 ? 0.55 : 1.0) * (this.speedBuffTimer > 0 ? 1.35 : 1.0);
            this.vx = moveDir * this.moveSpeed * spdMultA * 0.94;
            this.setAnim('jump', false);
            this.frame = this.vy < -60 ? 1 : 0;
          } else if (moveDir !== 0) {
            this.state = 'walk';
            const spdMultG = (this.slowTimer > 0 ? 0.55 : 1.0) * (this.speedBuffTimer > 0 ? 1.35 : 1.0);
            this.vx = moveDir * this.moveSpeed * spdMultG;
            this.setAnim('walk', false);
          } else {
            this.state = 'idle';
            this.vx = 0;
            this.setAnim('idle', false);
          }
        }
      }

      // Advance loop animations (idle, walk)
      if (this.state === 'idle' || this.state === 'walk') {
        const animMeta = this.sheetData.animations[this.anim];
        this.frameTimer += dt;
        const fps = this.state === 'idle' ? 8 : 11;
        const frameDur = 1 / fps;
        while (this.frameTimer >= frameDur) {
          this.frameTimer -= frameDur;
          this.frame = (this.frame + 1) % animMeta.frameCount;
        }
      }

      // Integrate position & gravity
      this.x += this.vx * dt;
      this.vy += cfg.FIGHTER.GRAVITY * dt;
      this.y += this.vy * dt;
      if (this.y >= groundY) {
        this.y = groundY;
        this.vy = 0;
        this.jumpsRemaining = 2;
      }

      this._clampWalls();
    }

    _onSkillFrameEnter(skillKey, frameIdx, vfx, audio, opponent) {
      const groundY = root.MemePK.Config.ARENA.GROUND_Y;
      const def = this.getSkillDef(skillKey);

      if (skillKey === 'punch' && frameIdx === 2 && def.floatingWord && !(this.charDef && this.charDef.id === 'yasuo')) {
        vfx.spawnFloatingText(this.x + this.facing * 60, this.y - 180, def.floatingWord, '#ffd166', 0.95);
      } else if (skillKey === 'punch' && frameIdx === 3) {
        if (def.sfx === 'ora') audio.playOraBarrage();
        else if (def.sfx === 'duckpoke') audio.playDuckPoke();
        else if (def.sfx === 'keysmash') audio.playKeySmash();
        else if (def.sfx === 'spearthrust') audio.playSpearThrust();
        else if (def.sfx === 'lizardslap') audio.playLizardSlap();
        else if (def.sfx === 'catslap') audio.playCatSlap();
        else if (def.sfx === 'katanaslash' && audio.playKatanaSlash) audio.playKatanaSlash();
        else if (def.sfx === 'signbonk' && audio.playSignBonk) audio.playSignBonk();
        else audio.playPunch();
      } else if (skillKey === 'skill1' && def.shieldGrant > 0 && frameIdx === 1) {
        this.shieldHp = def.shieldGrant;
        this.shieldTimer = def.shieldDuration || 3.5;
        if (vfx && vfx.spawnShieldPop) vfx.spawnShieldPop(this.x, this.y - 88);
        if (audio && audio.playShieldUp) audio.playShieldUp();
        vfx.spawnFloatingText(this.x, this.y - 205, 'KHIÊN +' + def.shieldGrant + '! 🛡️', '#22d3ee', 1.2);
      } else if (skillKey === 'skill1' && def.type === 'projectile' && frameIdx === def.spawnFrame) {
        const pKind = def.projectileKind || 'slipper';
        this.pendingProjectile = {
          ownerId: this.id,
          kind: pKind,
          boomerang: !!def.boomerang,
          originX: this.x + this.facing * 50,
          maxDist: 340,
          returning: false,
          piercing: !!def.piercing,
          wallBounces: def.wallBounces || 0,
          hitSet: {},
          x: this.x + this.facing * 65,
          y: this.y - (pKind === 'tornado' ? 78 : (pKind === 'soccerball' ? 36 : 102)),
          vx: this.facing * def.projSpeed,
          vy: 0,
          gravity: 0,
          bouncesLeft: 0,
          w: def.projW,
          h: def.projH,
          rot: 0,
          skillDef: def
        };
        if (def.clearsProjectiles) this.pendingClearProj = true;
        if (def.sfx === 'slipper') audio.playSlipperSlap();
        else if (def.sfx === 'tornado' && audio.playTornado) audio.playTornado();
        else if (def.sfx === 'soccerkick' && audio.playSoccerKick) audio.playSoccerKick();
      } else if (skillKey === 'skill1' && frameIdx === 3 && def.spawnsTailTrap) {
        this.pendingProjectile = {
          ownerId: this.id,
          kind: 'tailtrap',
          isTrap: true,
          armed: true,
          life: 5.5,
          maxTraps: 1,
          x: this.x + this.facing * 26,
          y: groundY - 14,
          vx: 0,
          vy: 0,
          gravity: 0,
          bouncesLeft: 0,
          w: 54,
          h: 28,
          rot: 0,
          skillDef: {
            damage: 68,
            kbX: 180,
            kbY: 280,
            stun: 0.42,
            hitstop: 0.045,
            shake: 9,
            energyGain: 6,
            color: '#4ade80',
            floatingWord: 'BẪY ĐUÔI!'
          }
        };
        if (def.healAmount > 0 && this.hp < this.maxHp) {
          this.hp = Math.min(this.maxHp, this.hp + def.healAmount);
          vfx.spawnFloatingText(this.x, this.y - 185, '+' + def.healAmount + ' HP', '#4ade80', 1.05);
        }
        audio.playTailPop();
        vfx.spawnTailTrapPop(this.x + this.facing * 20, groundY - 12);
      } else if (skillKey === 'skill2') {
        if (def.burrowAmbush && frameIdx === def.burrowFrame) {
          this.invulnTimer = Math.max(this.invulnTimer, 0.24);
          if (vfx.spawnCaveDirtBurst) vfx.spawnCaveDirtBurst(this.x, groundY);
          if (audio.playCaveBurrow) audio.playCaveBurrow();
        } else if (def.burrowAmbush && frameIdx === def.emergeFrame) {
          const arena = root.MemePK.Config.ARENA;
          if (opponent) {
            this.x = Math.max(arena.LEFT_BOUND + 35, Math.min(arena.RIGHT_BOUND - 35, opponent.x));
            this.facing = opponent.x >= this.x ? 1 : -1;
          }
          this.y = groundY;
          this.vy = 0;
          if (def.healAmount > 0 && this.hp < this.maxHp) {
            this.hp = Math.min(this.maxHp, this.hp + def.healAmount);
            vfx.spawnFloatingText(this.x, this.y - 210, '+' + def.healAmount + ' HP', '#4ade80', 1.0);
          }
          if (vfx.spawnCaveDirtBurst) vfx.spawnCaveDirtBurst(this.x, groundY);
          vfx.spawnFloatingText(this.x, this.y - 185, 'RA HANG!! 🕳️', '#fbbf24', 1.25);
          if (audio.playCavePop) audio.playCavePop();
          this.pendingShake = 10;
        } else if (def.teleportBehind && frameIdx === def.teleportFrame) {
          const arena = root.MemePK.Config.ARENA;
          vfx.spawnPortalBurst(this.x, this.y - 88);
          if (opponent) {
            const behindDir = opponent.facing >= 0 ? -1 : 1;
            let destX = opponent.x + behindDir * 95;
            if (destX < arena.LEFT_BOUND + 30 || destX > arena.RIGHT_BOUND - 30) {
              destX = opponent.x - behindDir * 95;
            }
            this.x = Math.max(arena.LEFT_BOUND + 30, Math.min(arena.RIGHT_BOUND - 30, destX));
            this.y = opponent.y <= groundY ? opponent.y : groundY;
            this.vy = 0;
            this.facing = opponent.x >= this.x ? 1 : -1;
          }
          vfx.spawnPortalBurst(this.x, this.y - 88);
          vfx.spawnFloatingText(this.x, this.y - 185, 'XIN PHÉP Ạ! 👻', '#c084fc', 1.15);
          audio.playPoliteTeleport();
          this.pendingShake = 6;
        } else if (def.type === 'projectile' && ((Array.isArray(def.spawnFrames) && def.spawnFrames.indexOf(frameIdx) !== -1) || frameIdx === def.spawnFrame)) {
          const pKind = def.projectileKind || 'brick';
          this.pendingProjectile = {
            ownerId: this.id,
            kind: pKind,
            isTrap: !!def.isTrap,
            armed: false,
            life: def.trapLife || 0,
            maxTraps: def.maxTraps || 0,
            piercing: !!def.piercing,
            boomerang: !!def.boomerang,
            vortexPull: !!def.vortexPull,
            vortexRadius: def.vortexRadius || 0,
            vortexForce: def.vortexForce || 0,
            originX: this.x + this.facing * 50,
            maxDist: pKind === 'vortexhat' ? 360 : 340,
            returning: false,
            hitSet: {},
            x: this.x + this.facing * 75,
            y: this.y - (pKind === 'dumbbell' ? 132 : (pKind === 'egg' || pKind === 'coffee' ? 116 : (pKind === 'carrot' ? 104 : 108))),
            vx: this.facing * def.projSpeed,
            vy: def.projVy || 0,
            gravity: def.projGravity || 0,
            bouncesLeft: def.projBounces || 0,
            w: def.projW,
            h: def.projH,
            rot: 0,
            skillDef: def
          };
          if (def.speedBuffDuration > 0 && frameIdx === def.spawnFrame) {
            this.speedBuffTimer = Math.max(this.speedBuffTimer, def.speedBuffDuration);
            vfx.spawnFloatingText(this.x, this.y - 188, 'TĂNG TỐC +35%! ☕', '#38bdf8', 1.1);
            if (audio.playCaffeineBoost) audio.playCaffeineBoost();
          }
          if (pKind === 'bullet') audio.playGunShot();
          else if (pKind === 'dumbbell') audio.playDumbbellThrow();
          else if (pKind === 'egg') audio.playEggThrow();
          else if (pKind === 'coffee') audio.playCoffeeThrow();
          else if (pKind === 'carrot') audio.playCarrotThrow();
          else if (pKind === 'buttonmine') audio.playMineDrop();
          else if (pKind === 'vortexhat') { if (audio.playHatVortex) audio.playHatVortex(); }
          else audio.playBrickThrow();
        } else if (def.type !== 'projectile' && frameIdx === 2) {
          vfx.spawnWaterBurst(this.x + this.facing * 75, this.y - 96, this.facing);
        }
      } else if (skillKey === 'skill3' && frameIdx === 1 && def.airLift) {
        this.vy = def.airLift;
        this.y = Math.min(this.y, groundY - 4);
      } else if (skillKey === 'skill3' && frameIdx === 2 && def.sfx === 'grasstrap') {
        if (audio.playGrassTrap) audio.playGrassTrap();
        if (vfx.spawnThornBleed) vfx.spawnThornBleed(this.x + this.facing * 120, groundY - 22);
        this.pendingShake = 7;
      } else if (skillKey === 'skill3' && frameIdx === 2 && def.sfx === 'varredcard') {
        if (audio.playVarWhistle) audio.playVarWhistle();
        if (vfx.spawnRedCardFlash) vfx.spawnRedCardFlash(this.x + this.facing * 95, this.y - 110);
        this.pendingShake = 8;
      } else if (skillKey === 'skill3' && frameIdx === 2 && def.sfx === 'teadrain') {
        audio.playTeaSip();
        vfx.spawnDoubleJumpRing(this.x, this.y - 72, '#2dd4bf');
        this.pendingShake = 6;
      } else if (skillKey === 'skill3' && frameIdx === 2 && def.sfx === 'tonguehook') {
        audio.playTongueHook();
        vfx.spawnHitSpark(this.x + this.facing * 120, this.y - 98, false, '#f472b6');
        this.pendingShake = 7;
      } else if (skillKey === 'skill3' && frameIdx === 3 && def.sfx !== 'tonguehook') {
        if (def.sfx === 'uppercut') {
          audio.playUppercut();
          vfx.spawnHitSpark(this.x + this.facing * 75, this.y - 145, true, '#ff9e2c');
        } else if (def.sfx === 'chairdrift') {
          audio.playMonitorSmash();
          vfx.spawnHitSpark(this.x + this.facing * 82, this.y - 92, true, '#38bdf8');
        } else if (def.sfx === 'carrotrush') {
          audio.playCarrotHit();
          vfx.spawnHitSpark(this.x + this.facing * 84, this.y - 96, true, '#f97316');
        } else if (def.sfx === 'duckrush') {
          audio.playDuckQuack();
          vfx.spawnFeatherBurst(this.x, this.y, this.facing);
          vfx.spawnHitSpark(this.x + this.facing * 80, this.y - 95, true, '#38bdf8');
        } else {
          audio.playHammerSlam();
          const slamCol = (this.charDef && this.charDef.skill3Color) || (this.isAI ? '#d66aff' : '#58ff8a');
          vfx.spawnHammerSlam(this.x + this.facing * 88, groundY, slamCol);
        }
        this.pendingShake = 12;
      } else if (skillKey === 'skill4') {
        if (def.ultimateType === 'blizzard') {
          if (frameIdx === 1) {
            if (audio.playBlizzard) audio.playBlizzard();
            vfx.spawnFloatingText(this.x, this.y - 195, 'BÃO TUYẾT 4 ĐỢT! 🌨️', '#7dd3fc', 1.25);
          }
          this.pendingShake = 11;
        } else if (def.ultimateType === 'duckmarch') {
          if (frameIdx === 2) {
            audio.playDuckStampede();
            vfx.spawnFloatingText(this.x, this.y - 195, 'ĐÀN VỊT ĐỔ BỘ! 🐤', '#fde047', 1.32);
          }
          this.pendingShake = 14;
        } else if (def.ultimateType === 'carrotbarrage') {
          if (frameIdx >= 2 && frameIdx <= 4) {
            audio.playCarrotMeteorSlam();
            const ox = (frameIdx - 3) * 140;
            vfx.spawnCarrotMeteorImpact(this.skyDropX + ox, groundY, def.color);
            if (frameIdx === 2) vfx.spawnFloatingText(this.skyDropX, groundY - 210, 'MƯA 3 THIÊN THẠCH! ☄️', '#f97316', 1.35);
            this.pendingShake = 18;
          }
        } else if (def.ultimateType === 'timestop') {
          if (frameIdx === 2) {
            audio.playTimeStopSnap();
            vfx.spawnTimeStopWave(this.x, this.y - 100);
            vfx.triggerUltFlash('#facc15', 0.35);
            vfx.spawnFloatingText(this.x, this.y - 205, 'DỪNG THỜI GIAN! ⏱️', '#fde047', 1.4);
            this.pendingShake = 18;
          }
        } else if (def.ultimateType === 'lizardspam') {
          if (frameIdx === 1) {
            audio.playLizardButtonMash();
            vfx.spawnFloatingText(this.x + this.facing * 35, this.y - 185, 'LIZARD!', '#ef4444', 1.15);
            this.pendingShake = 8;
          } else if (frameIdx === 2) {
            audio.playLizardVoicePop();
            vfx.spawnLizardChaosBurst(this.skyDropX, groundY, '#22c55e');
            vfx.spawnFloatingText(this.skyDropX, groundY - 195, 'LIZARD! LIZARD!', '#fde047', 1.35);
            this.pendingShake = 14;
          } else if (frameIdx === 3) {
            audio.playLizardButtonMash();
            vfx.spawnLizardChaosBurst(this.skyDropX, groundY, '#ef4444');
            vfx.spawnFloatingText(this.skyDropX, groundY - 210, 'LIZARD!! 🦎🔴', '#4ade80', 1.4);
            this.pendingShake = 16;
          } else if (frameIdx === 4) {
            audio.playLizardBoop();
            vfx.spawnFloatingText(this.x + this.facing * 40, this.y - 175, 'boop ✨ LÚ NÃO!', '#c084fc', 1.25);
            this.pendingShake = 12;
          }
        } else if (def.ultimateType === 'signstorm') {
          if (frameIdx === 1) {
            vfx.spawnFloatingText(this.x, this.y - 195, 'TÔI BỊ NGU!! 🪧', '#fde047', 1.28);
            if (audio.playSignStorm) audio.playSignStorm();
          } else if (frameIdx >= 2 && frameIdx <= 4) {
            if (frameIdx === 2 && audio.playSignBonk) audio.playSignBonk();
            if (vfx.spawnSignStormImpact) vfx.spawnSignStormImpact(this.skyDropX, groundY, def.color);
            if (frameIdx === 2) vfx.spawnFloatingText(this.skyDropX, groundY - 220, 'MƯA BIỂN HIỆU!! 🪧', '#f43f5e', 1.38);
            this.pendingShake = 20;
          } else if (frameIdx === 5) {
            vfx.spawnFloatingText(this.x, this.y - 175, 'ĐAU QUÁ... 😭', '#67e8f9', 1.1);
          }
        } else if (def.ultimateType === 'goalrain') {
          if (frameIdx === 1) {
            vfx.spawnFloatingText(this.x, this.y - 195, 'PHÚT 90+7!! ⏱️', '#fde047', 1.28);
            if (audio.playVarWhistle) audio.playVarWhistle();
          } else if (frameIdx >= 2 && frameIdx <= 4) {
            if (frameIdx === 2 && audio.playGoalHorn) audio.playGoalHorn();
            if (vfx.spawnGoalCollapseImpact) vfx.spawnGoalCollapseImpact(this.skyDropX, groundY, def.color);
            if (frameIdx === 2) vfx.spawnFloatingText(this.skyDropX, groundY - 220, 'SẬP KHUNG THÀNH!! 🏟️', '#ef4444', 1.38);
            this.pendingShake = 20;
          } else if (frameIdx === 5) {
            vfx.spawnFloatingText(this.x, this.y - 175, 'NHUỘM ĐỎ!! 🔴', '#ef4444', 1.15);
          }
        } else if (def.ultimateType === 'soryegeton') {
          if (frameIdx === 1) {
            vfx.spawnFloatingText(this.x, this.y - 195, 'THÔNG THẠO 7! 🏆', '#fde047', 1.28);
            if (audio.playMastery7) audio.playMastery7();
          } else if (frameIdx >= 2 && frameIdx <= 4) {
            if (audio.playKatanaSlash) audio.playKatanaSlash();
            if (vfx.spawnSoryeImpact) vfx.spawnSoryeImpact(this.skyDropX, groundY, def.color);
            if (frameIdx === 2) vfx.spawnFloatingText(this.skyDropX, groundY - 220, 'SORYE GE TON! 🌪️', '#38bdf8', 1.38);
            this.pendingShake = 18;
          } else if (frameIdx === 5) {
            vfx.spawnFloatingText(this.x, this.y - 175, '0/10 RỒI!! ♿', '#cbd5e1', 1.1);
          }
        } else if (def.ultimateType === 'skydrop') {
          if (frameIdx === 2) {
            this.skyDropProgress = 0.05;
          } else if (frameIdx === 3) {
            this.skyDropProgress = 1;
            audio.playBuddhaSlam();
            vfx.spawnBuddhaImpact(this.skyDropX, groundY, this.accentColor);
            this.pendingShake = 20;
          }
        } else if (def.ultimateType === 'carrotmeteor') {
          if (frameIdx === 2) {
            this.skyDropProgress = 0.05;
            vfx.spawnFloatingText(this.x + this.facing * 24, this.y - 175, 'THIÊN THẠCH CÀ RỐT!!', '#f97316', 1.18);
            this.pendingShake = 10;
          } else if (frameIdx === 3) {
            this.skyDropProgress = 1;
            audio.playCarrotMeteorSlam();
            vfx.spawnCarrotMeteorImpact(this.skyDropX, groundY, def.color);
            vfx.spawnFloatingText(this.skyDropX, groundY - 210, 'CÀ RỐT!! 🥕', '#facc15', 1.42);
            this.pendingShake = 24;
          }
        } else if (def.ultimateType === 'bsod') {
          if (frameIdx === 2) {
            this.skyDropProgress = 0.05;
            audio.playBsodCharge();
            vfx.spawnFloatingText(this.x + this.facing * 24, this.y - 175, 'DEADLINE TỚI!!', '#7dd3fc', 1.15);
          } else if (frameIdx === 3) {
            this.skyDropProgress = 1;
            audio.playBsodCrash();
            vfx.spawnBsodImpact(this.skyDropX, groundY, this.accentColor);
            vfx.spawnFloatingText(this.skyDropX, groundY - 210, 'BSOD 404!! 💻', '#38bdf8', 1.4);
            this.pendingShake = 24;
          } else if (frameIdx === 4) {
            audio.playBurnoutSigh();
            vfx.spawnFloatingText(this.x, this.y - 135, 'hết cà phê...', '#cbd5e1', 0.95);
          }
        } else if (def.ultimateType === 'duckstampede') {
          if (frameIdx === 2) {
            this.skyDropProgress = 0.05;
            audio.playDuckQuack();
            vfx.spawnFloatingText(this.x + this.facing * 24, this.y - 175, 'NGẠI QUÁ À~', '#fda4af', 1.1);
          } else if (frameIdx === 3) {
            this.skyDropProgress = 1;
            audio.playDuckStampede();
            vfx.spawnDuckStampedeImpact(this.skyDropX, groundY, this.accentColor);
            vfx.spawnFloatingText(this.skyDropX, groundY - 190, 'QUẠC!! 🐤', '#fde047', 1.4);
            this.pendingShake = 22;
          }
        } else if (def.ultimateType === 'okstamp') {
          if (frameIdx === 2) {
            this.skyDropProgress = 0.05;
            audio.playFingerSnap();
            vfx.spawnFloatingText(this.x + this.facing * 24, this.y - 195, 'TÁCH!', '#ffe066', 1.15);
          } else if (frameIdx === 3) {
            this.skyDropProgress = 1;
            audio.playOkStampSlam();
            vfx.spawnOkStampImpact(this.skyDropX, groundY, this.accentColor);
            vfx.spawnFloatingText(this.skyDropX, groundY - 190, 'OK 👌', '#ff4d6d', 1.4);
            this.pendingShake = 20;
          }
        } else if (def.ultimateType === 'seriouspunch') {
          if (frameIdx === 2) {
            this.beamProgress = 0.08;
            audio.playSeriousPunch();
            vfx.triggerUltFlash('#ff5a36', 0.34);
            vfx.spawnFloatingText(this.x + this.facing * 200, this.y - 210, 'NGHIÊM TÚC!!', '#ff4d4d', 1.45);
            this.pendingShake = 24;
          } else if (frameIdx === 4) {
            audio.playDeflateSqueak();
            vfx.spawnFloatingText(this.x, this.y - 125, 'xì hơi...', '#cbd5e1', 0.95);
          }
        } else if (frameIdx === 2) {
          this.beamProgress = 0.08;
          audio.playBeamBlast();
          vfx.triggerUltFlash(this.accentColor, 0.25);
          this.pendingShake = 9;
        }
      }
    }

    _clampWalls() {
      const arena = root.MemePK.Config.ARENA;
      if (this.x < arena.LEFT_BOUND) this.x = arena.LEFT_BOUND;
      if (this.x > arena.RIGHT_BOUND) this.x = arena.RIGHT_BOUND;
    }

    getHurtbox() {
      const hb = root.MemePK.Config.FIGHTER.HURTBOX;
      return {
        x: this.x - hb.width / 2,
        y: this.y - hb.height,
        w: hb.width,
        h: hb.height
      };
    }

    getActiveHitbox() {
      if (this.state !== 'skill' || !this.activeSkill) return null;
      const def = this.getSkillDef(this.activeSkill);
      if (!def || def.type === 'projectile') return null;
      if (def.activeFrames.indexOf(this.frame) === -1) return null;

      if (def.ultimateType === 'skydrop' || def.ultimateType === 'okstamp' || def.ultimateType === 'duckstampede' || def.ultimateType === 'duckmarch' || def.ultimateType === 'bsod' || def.ultimateType === 'carrotmeteor' || def.ultimateType === 'carrotbarrage' || def.ultimateType === 'blizzard' || def.ultimateType === 'lizardspam' || def.ultimateType === 'timestop' || def.ultimateType === 'soryegeton' || def.ultimateType === 'goalrain' || def.ultimateType === 'signstorm') {
        const groundY = root.MemePK.Config.ARENA.GROUND_Y;
        const r = def.aoeRadius || 155;
        return {
          x: this.skyDropX - r,
          y: groundY - 260,
          w: r * 2,
          h: 275,
          skillDef: def
        };
      }

      const box = def.hitbox;
      const x1 = this.x + this.facing * box.xMin;
      const x2 = this.x + this.facing * box.xMax;
      const minX = Math.min(x1, x2);
      const maxX = Math.max(x1, x2);
      return {
        x: minX,
        y: this.y - box.yTop,
        w: maxX - minX,
        h: box.yTop - box.yBottom,
        skillDef: def
      };
    }

    receiveHit(skillDef, attacker, vfx, audio) {
      const cfg = root.MemePK.Config;

      // Universal Q Perfect Dodge: negate damage + phantom blink BEHIND attacker!
      if (this.dodgeWindow > 0 && !skillDef.isParryCounter) {
        this.dodgeWindow = 0;
        this.invulnTimer = cfg.DODGE.POST_IFRAMES;
        this.energy = Math.min(cfg.FIGHTER.MAX_ENERGY, this.energy + cfg.DODGE.ENERGY_GAIN);
        if (vfx && vfx.spawnPerfectDodgeFX) vfx.spawnPerfectDodgeFX(this.x, this.y - 88);
        if (attacker) {
          const arena = cfg.ARENA;
          const behindDir = attacker.facing >= 0 ? -1 : 1;
          let destX = attacker.x + behindDir * cfg.DODGE.BEHIND_OFFSET;
          if (destX < arena.LEFT_BOUND + 30 || destX > arena.RIGHT_BOUND - 30) {
            destX = attacker.x - behindDir * cfg.DODGE.BEHIND_OFFSET;
          }
          this.x = Math.max(arena.LEFT_BOUND + 30, Math.min(arena.RIGHT_BOUND - 30, destX));
          this.facing = attacker.x >= this.x ? 1 : -1;
          this.y = Math.min(this.y, cfg.ARENA.GROUND_Y);
          this.vy = 0;
          if (vfx && vfx.spawnPerfectDodgeFX) vfx.spawnPerfectDodgeFX(this.x, this.y - 88);
        }
        vfx.spawnFloatingText(this.x, this.y - 190, 'NÉ HOÀN HẢO! ⚡', '#22d3ee', 1.25);
        if (audio && audio.playPerfectDodge) audio.playPerfectDodge();
        this.pendingShake = 8;
        return { dodged: true, perfectDodged: true, blocked: false, ko: false, damage: 0 };
      }

      if (this.invulnTimer > 0) {
        vfx.spawnFloatingText(this.x, this.y - 175, 'NÉ!', '#7dffde', 0.92);
        return { dodged: true, blocked: false, ko: false, damage: 0 };
      }

      // Gentleman Parry Counter check (Beluga skill1 frames 1-2, guarded against recursion)
      if (!skillDef.isParryCounter && this.state === 'skill' && this.activeSkill === 'skill1') {
        const myDef = this.getSkillDef('skill1');
        if (myDef && myDef.parryFrames && myDef.parryFrames.indexOf(this.frame) !== -1) {
          this.frame = 3;
          this.frameTimer = 0;
          this.skillHasHit = true;
          this.energy = Math.min(cfg.FIGHTER.MAX_ENERGY, this.energy + (myDef.parryEnergyGain || 20));
          audio.playPoliteParry();
          vfx.spawnParryFlash(this.x + this.facing * 35, this.y - 98);
          vfx.spawnFloatingText(this.x, this.y - 195, 'PHẢN ĐÒN LỊCH SỰ! 🎩', '#fde047', 1.32);
          this.pendingShake = 14;
          if (attacker && attacker.state !== 'ko' && Math.abs(attacker.x - this.x) <= 270) {
            attacker.receiveHit({
              damage: myDef.parryDamage || 115,
              kbX: 340,
              kbY: 260,
              stun: 0.48,
              hitstop: 0.08,
              shake: 14,
              energyGain: 10,
              color: '#fde047',
              isParryCounter: true
            }, this, vfx, audio);
          }
          return { dodged: true, parried: true, blocked: false, ko: false, damage: 0 };
        }
      }

      let isBlocking = this.state === 'block' && (this.y >= cfg.ARENA.GROUND_Y - 10);
      if (isBlocking && skillDef.guardBreak) {
        isBlocking = false;
        if (vfx && vfx.spawnGuardBreakFX) vfx.spawnGuardBreakFX(this.x, this.y - 96);
        if (audio && audio.playGuardBreak) audio.playGuardBreak();
        vfx.spawnFloatingText(this.x, this.y - 208, 'PHÁ KHIÊN! 💥', '#ef4444', 1.3);
      }
      const hitX = Math.max(this.x - 40, Math.min(this.x + 40, attacker.x));
      const hitY = this.y - 98;
      const kbDir = attacker.x <= this.x ? 1 : -1;

      const vulnMult = this.weakenTimer > 0 ? this.weakenMult : 1.0;

      if (isBlocking) {
        const mult = skillDef.blockMult || cfg.FIGHTER.BLOCK_DAMAGE_MULT;
        const dmg = Math.max(1, Math.round(skillDef.damage * mult * vulnMult));
        this.hp = Math.max(0, this.hp - dmg);
        this.energy = Math.min(cfg.FIGHTER.MAX_ENERGY, this.energy + cfg.FIGHTER.ENERGY_ON_BLOCK);
        attacker.energy = Math.min(cfg.FIGHTER.MAX_ENERGY, attacker.energy + Math.round((skillDef.energyGain || cfg.FIGHTER.ENERGY_ON_HIT) * 0.5));
        this.vx = kbDir * skillDef.kbX * cfg.FIGHTER.BLOCK_KB_MULT;
        this.blockImpactTimer = 0.22;
        this.frame = 1;
        if (skillDef.slowDuration > 0) {
        this.slowTimer = Math.max(this.slowTimer, skillDef.slowDuration);
        vfx.spawnFloatingText(this.x, this.y - 220, 'LÀM CHẬM! ❄️', '#7dd3fc', 1.08);
      }
      if (skillDef.silenceDuration > 0) {
        this.silenceTimer = Math.max(this.silenceTimer, skillDef.silenceDuration);
        vfx.spawnFloatingText(this.x, this.y - 235, 'KHÓA CHIÊU! 🔇', '#e879f9', 1.15);
      }
      if (skillDef.freezeDuration > 0) {
          this.freezeTimer = Math.max(this.freezeTimer, 1.1);
          vfx.spawnFloatingText(this.x, this.y - 198, 'ĐÓNG BĂNG 1.1s!', '#fde047', 1.1);
        }

        vfx.spawnBlockSpark(hitX - kbDir * 16, hitY);
        vfx.spawnFloatingText(this.x, this.y - 165, 'ĐỠ! -' + dmg, '#7ae1ff', 0.85);
        audio.playBlock();

        if (this.hp <= 0) {
          this.state = 'ko';
          this.activeSkill = null;
          this.bufferedTongue = false;
          this.jComboStage = 0;
          this.vy = -420;
          this.vx = kbDir * 320;
          return { dodged: false, blocked: true, ko: true, damage: dmg };
        }
        return { dodged: false, blocked: true, ko: false, damage: dmg };
      }

      // Full hit (check Super Armor!)
      let hasSuperArmor = false;
      if (this.state === 'skill' && this.activeSkill) {
        const myDef = this.getSkillDef(this.activeSkill);
        if (myDef && myDef.superArmor) hasSuperArmor = true;
      }
      const rawDmg = hasSuperArmor ? Math.max(1, Math.round(skillDef.damage * 0.75)) : skillDef.damage;
      const dmg = Math.max(1, Math.round(rawDmg * vulnMult));
      let hpDmg = dmg;
      if (this.shieldHp > 0) {
        const absorbed = Math.min(this.shieldHp, hpDmg);
        this.shieldHp -= absorbed;
        hpDmg -= absorbed;
        this.energy = Math.min(cfg.FIGHTER.MAX_ENERGY, this.energy + 8);
        if (this.shieldHp <= 0) {
          this.shieldTimer = 0;
          if (vfx && vfx.spawnShieldPop) vfx.spawnShieldPop(this.x, this.y - 88);
          if (audio && audio.playShieldBreak) audio.playShieldBreak();
          vfx.spawnFloatingText(this.x, this.y - 220, 'VỠ KHIÊN! 💔', '#fde047', 1.2);
        } else {
          vfx.spawnFloatingText(this.x, this.y - 210, 'KHIÊN -' + absorbed, '#22d3ee', 0.95);
        }
      }
      this.hp = Math.max(0, this.hp - hpDmg);
      this.energy = Math.min(cfg.FIGHTER.MAX_ENERGY, this.energy + cfg.FIGHTER.ENERGY_ON_HURT);
      attacker.energy = Math.min(cfg.FIGHTER.MAX_ENERGY, attacker.energy + (skillDef.energyGain || cfg.FIGHTER.ENERGY_ON_HIT));

      attacker.comboCount++;
      attacker.comboTimer = 1.6;

      if (hasSuperArmor && this.hp > 0) {
        this.flashTimer = 0.12;
        vfx.spawnFloatingText(this.x, this.y - 190, 'SIÊU GIÁP! -' + dmg, '#fbbf24', 1.05);
        audio.playHit(false);
        return { dodged: false, blocked: false, ko: false, damage: dmg };
      }

      this.state = 'hurt';
      this.activeSkill = null;
      this.bufferedTongue = false;
      this.jComboStage = 0;
      this.beamProgress = 0;
      this.setAnim('hurt', true);
      this.stunTimer = skillDef.stun;
      this.flashTimer = 0.14;
      if (skillDef.energyDrain > 0) {
        const stolen = Math.min(this.energy, skillDef.energyDrain);
        this.energy = Math.max(0, this.energy - stolen);
        attacker.energy = Math.min(cfg.FIGHTER.MAX_ENERGY, attacker.energy + stolen);
        if (skillDef.healOnHit > 0 && attacker.hp < attacker.maxHp) {
          attacker.hp = Math.min(attacker.maxHp, attacker.hp + skillDef.healOnHit);
          vfx.spawnFloatingText(attacker.x, attacker.y - 188, '+' + skillDef.healOnHit + ' HP', '#4ade80', 1.05);
        }
        vfx.spawnEnergyDrainFX(this.x, this.y - 96, attacker.x + attacker.facing * 26, attacker.y - 102);
        if (stolen > 0) {
          vfx.spawnFloatingText(this.x, this.y - 205, '-' + Math.round(stolen) + ' NỘ ☕', '#2dd4bf', 1.2);
        }
      }
      if (skillDef.slowDuration > 0) {
        this.slowTimer = Math.max(this.slowTimer, skillDef.slowDuration);
        vfx.spawnFloatingText(this.x, this.y - 220, 'LÀM CHẬM! ❄️', '#7dd3fc', 1.08);
      }
      if (skillDef.silenceDuration > 0) {
        this.silenceTimer = Math.max(this.silenceTimer, skillDef.silenceDuration);
        vfx.spawnFloatingText(this.x, this.y - 235, 'KHÓA CHIÊU! 🔇', '#e879f9', 1.15);
      }
      if (skillDef.deathMarkDuration > 0) {
        this.deathMarkTimer = skillDef.deathMarkDuration;
        this.deathMarkDmg = skillDef.deathMarkDamage || 78;
        vfx.spawnFloatingText(this.x, this.y - 225, 'DẤU ẤN TỬ THẦN! 😈', '#ec4899', 1.15);
      }
      if (skillDef.weakenDuration > 0) {
        this.weakenTimer = Math.max(this.weakenTimer, skillDef.weakenDuration);
        this.weakenMult = skillDef.weakenMult || 1.35;
        vfx.spawnFloatingText(this.x, this.y - 230, 'THẺ ĐỎ +35% DMG! 🟥', '#ef4444', 1.18);
      }
      if (skillDef.dotDuration > 0) {
        this.dotTimer = Math.max(this.dotTimer, skillDef.dotDuration);
        this.dotDps = skillDef.dotDps || 22;
        this.dotTickAccum = 0;
        vfx.spawnFloatingText(this.x, this.y - 232, 'XUẤT HUYẾT 🌿', '#4ade80', 1.15);
      }
      if (skillDef.freezeDuration > 0) {
        this.freezeTimer = Math.max(this.freezeTimer, skillDef.freezeDuration);
        vfx.spawnFloatingText(this.x, this.y - 210, 'ĐÓNG BĂNG! ⏱️', '#fde047', 1.32);
      }
      if (this.freezeTimer > 0 && !skillDef.freezeDuration) {
        this.vx = 0;
        this.vy = 0;
      } else if (skillDef.pullToAttacker) {
        const pullTargetX = attacker.x + attacker.facing * 92;
        this.x = this.x + (pullTargetX - this.x) * 0.62;
        this._clampWalls();
        this.vx = -kbDir * 520;
        vfx.spawnFloatingText(this.x, this.y - 205, 'CHỤP KÉO!', '#f472b6', 1.2);
      } else {
        this.vx = kbDir * skillDef.kbX;
      }
      if (skillDef.confuseDuration > 0 && attacker.frame >= 4) {
        const already = this.confuseTimer >= 2.2;
        this.confuseTimer = Math.max(this.confuseTimer, skillDef.confuseDuration);
        if (!already) {
          vfx.spawnFloatingText(this.x, this.y - 215, 'NGƯỢC PHÍM! 😵', '#c084fc', 1.28);
        }
      }
      if (!(this.freezeTimer > 0 && !skillDef.freezeDuration) && (skillDef.kbY > 180 || this.y < cfg.ARENA.GROUND_Y - 2)) {
        this.vy = -skillDef.kbY;
      }

      const isHeavy = skillDef.isUltimate || skillDef.damage >= 120;
      vfx.spawnHitSpark(hitX, hitY, isHeavy, skillDef.isUltimate ? attacker.accentColor : skillDef.color);
      const label = skillDef.isUltimate ? ('-' + dmg + '!') : ('-' + dmg);
      const textCol = skillDef.isUltimate ? '#ffe85c' : (isHeavy ? '#ff9d47' : '#ffffff');
      vfx.spawnFloatingText(this.x, this.y - 175, label, textCol, isHeavy ? 1.25 : 1.0);
      if (skillDef.floatingWord === 'HASAGI!' || skillDef.floatingWord === 'BONK!' || skillDef.floatingWord === 'BỐP!' || skillDef.floatingWord === 'VỠ MÀN!' || skillDef.floatingWord === 'XOÁY!' || skillDef.floatingWord === 'RỤNG ĐUÔI!' || skillDef.floatingWord === 'BẪY ĐUÔI!' || skillDef.floatingWord === 'KÉO LẠI!!' || skillDef.floatingWord === 'XIN LỖI Ạ!' || skillDef.floatingWord === 'À HÚ! 🙂' || skillDef.floatingWord === 'MỜI TRÀ ☕') {
        vfx.spawnFloatingText(this.x, this.y - 200, skillDef.floatingWord, skillDef.color || '#fde047', 1.3);
      }
      audio.playHit(isHeavy);

      if (this.hp <= 0) {
        this.state = 'ko';
        this.vy = -520;
        this.vx = kbDir * Math.max(320, skillDef.kbX * 0.9);
        return { dodged: false, blocked: false, ko: true, damage: dmg };
      }
      return { dodged: false, blocked: false, ko: false, damage: dmg };
    }

    getKickPose(frameIdx) {
      const list = this.charDef && this.charDef.kickPoses;
      if (Array.isArray(list) && list.length > 0) {
        return list[Math.max(0, Math.min(list.length - 1, frameIdx))];
      }
      const fallback = [
        { anim: 'walk', frame: 0, rot: -0.10, liftY: 2,  sx: 1.00, sy: 0.96 },
        { anim: 'jump', frame: 0, rot: -0.22, liftY: 12, sx: 0.98, sy: 1.03 },
        { anim: 'walk', frame: 2, rot: -0.36, liftY: 18, sx: 1.06, sy: 0.96 },
        { anim: 'walk', frame: 2, rot: -0.40, liftY: 16, sx: 1.08, sy: 0.94 },
        { anim: 'walk', frame: 3, rot: -0.10, liftY: 3,  sx: 1.00, sy: 1.00 }
      ];
      return fallback[Math.max(0, Math.min(fallback.length - 1, frameIdx))];
    }

    draw(ctx, showDebug) {
      const cfg = root.MemePK.Config;
      const groundY = cfg.ARENA.GROUND_Y;
      const scale = cfg.ARENA.SPRITE_SCALE;
      const isSynthKick = this.state === 'skill' && this.activeSkill === 'kick' && !this.sheetData.animations.kick;
      let pose = null;
      let animMeta;
      let fr;
      if (isSynthKick) {
        pose = this.getKickPose(this.frame);
        animMeta = this.sheetData.animations[pose.anim] || this.sheetData.animations.walk || this.sheetData.animations.idle;
        fr = animMeta.frames[Math.min(pose.frame, animMeta.frameCount - 1)];
      } else {
        animMeta = this.sheetData.animations[this.anim] || this.sheetData.animations.idle;
        fr = animMeta.frames[Math.min(this.frame, animMeta.frameCount - 1)];
      }

      const heightRatio = Math.max(0, Math.min(1, (groundY - this.y) / 360));
      const shadowScale = Math.max(0.38, 1 - heightRatio * 0.62);

      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
      ctx.beginPath();
      ctx.ellipse(this.x, groundY + 4, 46 * shadowScale, 10 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = this.accentColor;
      ctx.globalAlpha = 0.45 * shadowScale;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(this.x, groundY + 4, 50 * shadowScale, 11 * shadowScale, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.scale(this.facing, 1);
      if (pose) {
        ctx.translate(0, -pose.liftY);
        ctx.rotate(pose.rot);
        ctx.scale(pose.sx, pose.sy);
      }

      const dw = fr.w * scale;
      const dh = fr.h * scale;
      const ox = fr.pivotX * scale;
      const oy = fr.pivotY * scale;

      if (this.flashTimer > 0) {
        ctx.filter = 'brightness(1.85)';
      } else if (this.dashTimer > 0) {
        ctx.globalAlpha = 0.85;
        ctx.filter = 'brightness(1.35)';
      }
      ctx.drawImage(this.sheetCanvas, fr.x, fr.y, fr.w, fr.h, -ox, -oy, dw, dh);
      ctx.restore();

      if (this.state !== 'ko') {
        const tagY = this.y - 168;
        ctx.save();
        ctx.font = '800 13px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = this.accentColor;
        ctx.strokeStyle = 'rgba(8, 12, 20, 0.9)';
        ctx.lineWidth = 4;
        const label = this.tagLabel;
        ctx.strokeText(label, this.x, tagY);
        ctx.fillText(label, this.x, tagY);
        ctx.beginPath();
        ctx.moveTo(this.x - 5, tagY + 5);
        ctx.lineTo(this.x + 5, tagY + 5);
        ctx.lineTo(this.x, tagY + 12);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      if (this.confuseTimer > 0 && this.state !== 'ko') {
        const now = (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.006;
        ctx.save();
        ctx.font = '900 18px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (let i = 0; i < 3; i++) {
          const ang = now + (Math.PI * 2 * i) / 3;
          const ox = this.x + Math.cos(ang) * 30;
          const oy = this.y - 190 + Math.sin(ang) * 8;
          ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#e879f9';
          ctx.strokeStyle = '#3b0764';
          ctx.lineWidth = 4;
          ctx.strokeText('?', ox, oy);
          ctx.fillText('?', ox, oy);
        }
        ctx.restore();
      }
      if (this.dodgeWindow > 0 && this.state !== 'ko') {
        ctx.save();
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 4;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.ellipse(this.x, this.y - 84, 54, 78, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      if (this.slowTimer > 0 && this.state !== 'ko') {
        ctx.save();
        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(this.x, groundY + 4, 56, 13, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      if (this.speedBuffTimer > 0 && this.state !== 'ko') {
        ctx.save();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3.5;
        ctx.globalAlpha = 0.7;
        ctx.beginPath();
        ctx.ellipse(this.x, this.y - 80, 56, 82, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      if (this.silenceTimer > 0 && this.state !== 'ko') {
        ctx.save();
        ctx.font = '900 20px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🔇', this.x, this.y - 208);
        ctx.restore();
      }
      if (this.deathMarkTimer > 0 && this.state !== 'ko') {
        const pulse = 1 + 0.14 * Math.sin(((typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.014));
        ctx.save();
        ctx.translate(this.x, this.y - 210);
        ctx.scale(pulse, pulse);
        ctx.strokeStyle = '#ec4899';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(-14, -14); ctx.lineTo(14, 14);
        ctx.moveTo(14, -14); ctx.lineTo(-14, 14);
        ctx.stroke();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 20, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, this.deathMarkTimer / 1.2));
        ctx.stroke();
        ctx.restore();
      }
      if (this.weakenTimer > 0 && this.state !== 'ko') {
        const bob = Math.sin((typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.012) * 3;
        ctx.save();
        ctx.translate(this.x + 28, this.y - 208 + bob);
        ctx.fillStyle = '#ef4444';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(-9, -12, 18, 24, 3); ctx.fill(); ctx.stroke();
        ctx.font = '900 10px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fde047';
        ctx.fillText('+35%', 0, -16);
        ctx.restore();
      }
      if (this.shieldHp > 0 && this.state !== 'ko') {
        const pulse = 1 + 0.04 * Math.sin(((typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.01));
        ctx.save();
        ctx.strokeStyle = '#22d3ee';
        ctx.fillStyle = 'rgba(34, 211, 238, 0.14)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(this.x, this.y - 84, 66 * pulse, 90 * pulse, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.font = '900 13px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 4;
        ctx.strokeText('🛡️ ' + Math.ceil(this.shieldHp), this.x, this.y - 188);
        ctx.fillStyle = '#67e8f9';
        ctx.fillText('🛡️ ' + Math.ceil(this.shieldHp), this.x, this.y - 188);
        ctx.restore();
      }
      if (this.dotTimer > 0 && this.state !== 'ko') {
        ctx.save();
        ctx.font = '900 15px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🌿 ' + this.dotTimer.toFixed(1) + 's', this.x - 28, this.y - 208);
        ctx.restore();
      }

      if (showDebug) {
        const hurt = this.getHurtbox();
        ctx.save();
        ctx.strokeStyle = this.invulnTimer > 0 ? 'rgba(90, 255, 220, 0.9)' : 'rgba(61, 220, 132, 0.85)';
        ctx.fillStyle = this.invulnTimer > 0 ? 'rgba(90, 255, 220, 0.2)' : 'rgba(61, 220, 132, 0.14)';
        ctx.lineWidth = 2;
        ctx.fillRect(hurt.x, hurt.y, hurt.w, hurt.h);
        ctx.strokeRect(hurt.x, hurt.y, hurt.w, hurt.h);

        const hit = this.getActiveHitbox();
        if (hit) {
          ctx.strokeStyle = 'rgba(255, 77, 109, 0.95)';
          ctx.fillStyle = 'rgba(255, 77, 109, 0.22)';
          ctx.fillRect(hit.x, hit.y, hit.w, hit.h);
          ctx.strokeRect(hit.x, hit.y, hit.w, hit.h);
        }
        ctx.restore();
      }
    }
  }

  root.MemePK.Fighter = Fighter;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = root.MemePK.Fighter;
  }
})(typeof window !== 'undefined' ? window : globalThis);
