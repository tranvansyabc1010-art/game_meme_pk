(function (root) {
  root.MemePK = root.MemePK || {};

  class AIController {
    constructor(difficultyKey) {
      this.setDifficulty(difficultyKey || 'normal');
      this.reset();
    }

    setDifficulty(key) {
      const presets = root.MemePK.Config.AI_PRESETS;
      this.preset = presets[key] || presets.normal;
    }

    reset() {
      this.thinkTimer = 0.25;
      this.blockHoldTimer = 0;
      this.moveIntent = 0;
      this.lastEnemyAttackFrame = -1;
    }

    getInput(dt, self, opponent) {
      const input = { left: false, right: false, jumpPressed: false, block: false, dash: false, jCombo: false, skill: null, skillDir: 0 };
      if (!self || !opponent || self.state === 'ko' || opponent.state === 'ko') {
        return input;
      }

      const dx = opponent.x - self.x;
      const dist = Math.abs(dx);
      const dirToEnemy = dx >= 0 ? 1 : -1;
      const cfg = this.preset;

      // Chain Punch (J) -> Kick (J) -> Skill 1 (K) smoothly when close!
      if (self.state === 'skill' && self.activeSkill === 'punch' && self.frame >= 2 && dist <= 270) {
        if (!self.bufferedKick && self.cooldowns.kick <= 0 && Math.random() < Math.min(0.9, cfg.skillAggression + 0.15)) {
          input.skill = 'punch';
          input.skillDir = dirToEnemy;
          return input;
        }
        if (!self.bufferedTongue && self.cooldowns.skill1 <= 0 && Math.random() < cfg.skillAggression * 0.7) {
          input.skill = 'skill1';
          input.skillDir = dirToEnemy;
          return input;
        }
      } else if (self.state === 'skill' && self.activeSkill === 'kick' && self.frame >= 2 && dist <= 270 && self.cooldowns.skill1 <= 0 && !self.bufferedTongue) {
        if (Math.random() < cfg.skillAggression) {
          input.skill = 'skill1';
          input.skillDir = dirToEnemy;
          return input;
        }
      }

      // Ongoing block hold timer
      if (this.blockHoldTimer > 0) {
        this.blockHoldTimer -= dt;
        input.block = true;
        return input;
      }

      // Immediate defensive reflex
      if (opponent.state === 'skill' && self.canAct() && dist <= cfg.reactionRange) {
        if (this.lastEnemyAttackFrame !== opponent.frame && opponent.frame <= 2) {
          this.lastEnemyAttackFrame = opponent.frame;
          const threatRange = opponent.activeSkill === 'skill4' ? 580 : 350;

          if (opponent.activeSkill === 'skill4' && self.canDash() && cfg.key !== 'easy' && Math.random() < cfg.blockChance * 0.55) {
            if (dirToEnemy > 0) input.left = true;
            else input.right = true;
            input.dash = true;
            return input;
          }

          if (self.canDodge && self.canDodge() && cfg.key !== 'easy' && dist <= threatRange && Math.random() < cfg.blockChance * 0.35) {
            input.dodge = true;
            return input;
          }

          if (dist <= threatRange && Math.random() < cfg.blockChance) {
            self.faceToward(opponent.x);
            this.blockHoldTimer = opponent.activeSkill === 'skill4' ? 0.58 : 0.36;
            input.block = true;
            return input;
          }
          if ((opponent.activeSkill === 'skill1' || opponent.activeSkill === 'skill2') && dist > 160 && Math.random() < cfg.blockChance * 0.35) {
            input.jumpPressed = true;
            return input;
          }
        }
      } else if (opponent.state !== 'skill') {
        this.lastEnemyAttackFrame = -1;
      }

      // Periodic tactical decision
      this.thinkTimer -= dt;
      if (this.thinkTimer <= 0) {
        this.thinkTimer = cfg.thinkInterval * (0.75 + Math.random() * 0.5);

        if (self.canAct()) {
          if (dist > 340 && self.canDash() && cfg.key !== 'easy' && Math.random() < 0.28) {
            if (dirToEnemy > 0) input.right = true;
            else input.left = true;
            input.dash = true;
            return input;
          }

          const agg = Math.random() < cfg.skillAggression;
          if (agg) {
            const s4Def = self.getSkillDef('skill4');
            const s3Def = self.getSkillDef('skill3');
            const s2Def = self.getSkillDef('skill2');
            const s4MaxDist = (s4Def && (s4Def.ultimateType === 'skydrop' || s4Def.ultimateType === 'okstamp' || s4Def.ultimateType === 'duckstampede' || s4Def.ultimateType === 'duckmarch' || s4Def.ultimateType === 'bsod' || s4Def.ultimateType === 'carrotmeteor' || s4Def.ultimateType === 'carrotbarrage' || s4Def.ultimateType === 'blizzard' || s4Def.ultimateType === 'lizardspam' || s4Def.ultimateType === 'timestop' || s4Def.ultimateType === 'soryegeton' || s4Def.ultimateType === 'goalrain' || s4Def.ultimateType === 'signstorm'))
              ? 950
              : ((s4Def && s4Def.ultimateType === 'seriouspunch') ? 860 : 520);
            const s3MaxDist = (s3Def && s3Def.pullToAttacker) ? 430 : ((s3Def && s3Def.energyDrain) ? 265 : 340);
            const s2MaxDist = (s2Def && (s2Def.type === 'projectile' || s2Def.teleportBehind || s2Def.burrowAmbush)) ? 950 : 315;

            if (self.canUseSkill('skill4') && dist >= 90 && dist <= s4MaxDist) {
              input.skill = 'skill4';
              input.skillDir = dirToEnemy;
              return input;
            }
            if (self.canUseSkill('skill3') && dist >= 120 && dist <= s3MaxDist && Math.random() < 0.72) {
              input.skill = 'skill3';
              input.skillDir = dirToEnemy;
              return input;
            }
            if (self.canUseSkill('skill2') && dist >= 100 && dist <= s2MaxDist && Math.random() < 0.75) {
              input.skill = 'skill2';
              input.skillDir = dirToEnemy;
              return input;
            }
            if (dist <= 275 && (self.canUseSkill('punch') || self.canUseSkill('skill1')) && Math.random() < 0.85) {
              input.skill = (self.jComboStage === 1 && self.canUseSkill('skill1')) || !self.canUseSkill('punch')
                ? 'skill1'
                : 'punch';
              input.skillDir = dirToEnemy;
              return input;
            }
          }

          if (dist > 250) {
            this.moveIntent = 1;
            if (Math.random() < 0.14 && self.y >= root.MemePK.Config.ARENA.GROUND_Y - 1) {
              input.jumpPressed = true;
            }
          } else if (dist < 130) {
            this.moveIntent = Math.random() < 0.45 ? -1 : 0;
          } else {
            const roll = Math.random();
            if (roll < 0.5) this.moveIntent = 1;
            else if (roll < 0.74) this.moveIntent = -1;
            else this.moveIntent = 0;
          }
        }
      }

      if (this.moveIntent === 1) {
        if (dirToEnemy > 0) input.right = true;
        else input.left = true;
      } else if (this.moveIntent === -1) {
        if (dirToEnemy > 0) input.left = true;
        else input.right = true;
      }

      return input;
    }
  }

  root.MemePK.AI = AIController;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = AIController;
  }
})(typeof window !== 'undefined' ? window : globalThis);
