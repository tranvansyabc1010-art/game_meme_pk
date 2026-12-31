'use strict';

const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');

// Load all character spritesheet metadata into globalThis before Characters module
function loadSpritesheetJson(charId) {
  const p = path.join(ROOT_DIR, 'assets', 'characters', charId, charId + '_spritesheet.json');
  const raw = fs.readFileSync(p, 'utf8');
  return JSON.parse(raw);
}

globalThis.PEPE_SPRITESHEET = loadSpritesheetJson('pepe');
globalThis.BEAN_SPRITESHEET = loadSpritesheetJson('bean');
globalThis.PANDA_SPRITESHEET = loadSpritesheetJson('panda');
globalThis.FLORK_SPRITESHEET = loadSpritesheetJson('flork');
globalThis.DOGE_SPRITESHEET = loadSpritesheetJson('doge');
globalThis.DUCK_SPRITESHEET = loadSpritesheetJson('duck');
globalThis.STORK_SPRITESHEET = loadSpritesheetJson('stork');
globalThis.CARROT_SPRITESHEET = loadSpritesheetJson('carrot');
globalThis.LIZARD_SPRITESHEET = loadSpritesheetJson('lizard');
globalThis.BELUGA_SPRITESHEET = loadSpritesheetJson('beluga');
globalThis.YASUO_SPRITESHEET = loadSpritesheetJson('yasuo');
globalThis.REDFAN_SPRITESHEET = loadSpritesheetJson('redfan');
globalThis.BLUEBIRD_SPRITESHEET = loadSpritesheetJson('bluebird');

const Config = require('../js/config.js');
const Characters = require('../js/characters.js');
const Fighter = require('../js/fighter.js');
const AIController = require('../js/ai.js');

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function round1(n) {
  return Math.round(n * 10) / 10;
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

function round3(n) {
  return Math.round(n * 1000) / 1000;
}

class EventRecorderVFX {
  constructor() {
    this.events = [];
  }
  flush() {
    const ev = this.events;
    this.events = [];
    return ev;
  }
  reset() {
    this.events = [];
  }
  triggerUltFlash(color, duration) {
    this.events.push(['ultFlash', color, duration]);
  }
  spawnAfterimage(sideTag, fr, x, y, facing, scale, color) {
    this.events.push(['afterimage', sideTag, fr.x, fr.y, fr.w, fr.h, fr.pivotX, fr.pivotY, round1(x), round1(y), facing, scale, color]);
  }
  spawnDashBurst(x, y, dir, color) {
    this.events.push(['dashBurst', round1(x), round1(y), dir, color]);
  }
  spawnDoubleJumpRing(x, y, color) {
    this.events.push(['doubleJump', round1(x), round1(y), color]);
  }
  spawnHitSpark(x, y, heavy, color) {
    this.events.push(['hitSpark', round1(x), round1(y), !!heavy, color]);
  }
  spawnBlockSpark(x, y) {
    this.events.push(['blockSpark', round1(x), round1(y)]);
  }
  spawnWaterBurst(x, y, facing) {
    this.events.push(['waterBurst', round1(x), round1(y), facing]);
  }
  spawnHammerSlam(x, y, accentColor) {
    this.events.push(['hammerSlam', round1(x), round1(y), accentColor]);
  }
  spawnAuraBurst(x, y, color) {
    this.events.push(['auraBurst', round1(x), round1(y), color]);
  }
  spawnBrickShatter(x, y) {
    this.events.push(['brickShatter', round1(x), round1(y)]);
  }
  spawnBulletImpact(x, y) {
    this.events.push(['bulletImpact', round1(x), round1(y)]);
  }
  spawnBuddhaImpact(x, y, color) {
    this.events.push(['buddhaImpact', round1(x), round1(y), color]);
  }
  spawnOkStampImpact(x, y, color) {
    this.events.push(['okStampImpact', round1(x), round1(y), color]);
  }
  spawnDumbbellImpact(x, y) {
    this.events.push(['dumbbellImpact', round1(x), round1(y)]);
  }
  spawnEggSplat(x, y) {
    this.events.push(['eggSplat', round1(x), round1(y)]);
  }
  spawnFeatherBurst(x, y, facing) {
    this.events.push(['featherBurst', round1(x), round1(y), facing]);
  }
  spawnDuckStampedeImpact(x, y, color) {
    this.events.push(['duckStampedeImpact', round1(x), round1(y), color]);
  }
  spawnKickSlash(x, y, facing, color) {
    this.events.push(['kickSlash', round1(x), round1(y), facing, color]);
  }
  spawnCoffeeSplash(x, y) {
    this.events.push(['coffeeSplash', round1(x), round1(y)]);
  }
  spawnBsodImpact(x, y, color) {
    this.events.push(['bsodImpact', round1(x), round1(y), color]);
  }
  spawnCarrotBurst(x, y) {
    this.events.push(['carrotBurst', round1(x), round1(y)]);
  }
  spawnCarrotMeteorImpact(x, y, color) {
    this.events.push(['carrotMeteorImpact', round1(x), round1(y), color]);
  }
  spawnTailTrapPop(x, y) {
    this.events.push(['tailTrapPop', round1(x), round1(y)]);
  }
  spawnButtonMineBlast(x, y) {
    this.events.push(['buttonMineBlast', round1(x), round1(y)]);
  }
  spawnLizardChaosBurst(x, y, color) {
    this.events.push(['lizardChaosBurst', round1(x), round1(y), color]);
  }
  spawnParryFlash(x, y) {
    this.events.push(['parryFlash', round1(x), round1(y)]);
  }
  spawnPortalBurst(x, y) {
    this.events.push(['portalBurst', round1(x), round1(y)]);
  }
  spawnEnergyDrainFX(fx, fy, tx, ty) {
    this.events.push(['energyDrain', round1(fx), round1(fy), round1(tx), round1(ty)]);
  }
  spawnTimeStopWave(x, y) {
    this.events.push(['timeStopWave', round1(x), round1(y)]);
  }
  spawnTornadoHit(x, y) {
    this.events.push(['tornadoHit', round1(x), round1(y)]);
  }
  spawnDeathMarkPop(x, y) {
    this.events.push(['deathMarkPop', round1(x), round1(y)]);
  }
  spawnSoryeImpact(x, y, color) {
    this.events.push(['soryeImpact', round1(x), round1(y), color]);
  }
  spawnCrossbarSpark(x, y) {
    this.events.push(['crossbarSpark', round1(x), round1(y)]);
  }
  spawnCaveDirtBurst(x, y) {
    this.events.push(['caveDirt', round1(x), round1(y)]);
  }
  spawnRedCardFlash(x, y) {
    this.events.push(['redCardFlash', round1(x), round1(y)]);
  }
  spawnGoalCollapseImpact(x, y, color) {
    this.events.push(['goalCollapse', round1(x), round1(y), color]);
  }
  spawnShieldPop(x, y) {
    this.events.push(['shieldPop', round1(x), round1(y)]);
  }
  spawnVortexHit(x, y) {
    this.events.push(['vortexHit', round1(x), round1(y)]);
  }
  spawnThornBleed(x, y) {
    this.events.push(['thornBleed', round1(x), round1(y)]);
  }
  spawnSignStormImpact(x, y, color) {
    this.events.push(['signStorm', round1(x), round1(y), color]);
  }
  spawnPerfectDodgeFX(x, y) {
    this.events.push(['perfectDodge', round1(x), round1(y)]);
  }
  spawnTagSwitchFX(x, y, color) {
    this.events.push(['tagSwitch', round1(x), round1(y), color]);
  }
  spawnGuardBreakFX(x, y) {
    this.events.push(['guardBreak', round1(x), round1(y)]);
  }
  spawnFloatingText(x, y, text, color, scale) {
    this.events.push(['text', round1(x), round1(y), text, color, scale || 1]);
  }
}

class EventRecorderAudio {
  constructor(vfx) {
    this.vfx = vfx;
  }
  _push(name, arg) {
    if (arg !== undefined) this.vfx.events.push(['sfx', name, arg]);
    else this.vfx.events.push(['sfx', name]);
  }
  playJump() { this._push('playJump'); }
  playDoubleJump() { this._push('playDoubleJump'); }
  playDash() { this._push('playDash'); }
  playPunch() { this._push('playPunch'); }
  playTongue() { this._push('playTongue'); }
  playWater() { this._push('playWater'); }
  playHammerJump() { this._push('playHammerJump'); }
  playHammerSlam() { this._push('playHammerSlam'); }
  playBeamCharge() { this._push('playBeamCharge'); }
  playBeamBlast() { this._push('playBeamBlast'); }
  playHit(heavy) { this._push('playHit', !!heavy); }
  playBlock() { this._push('playBlock'); }
  playRoundStart() { this._push('playRoundStart'); }
  playKO() { this._push('playKO'); }
  playBrickThrow() { this._push('playBrickThrow'); }
  playBrickHit() { this._push('playBrickHit'); }
  playBuddhaCharge() { this._push('playBuddhaCharge'); }
  playBuddhaSlam() { this._push('playBuddhaSlam'); }
  playPanBonk() { this._push('playPanBonk'); }
  playGunShot() { this._push('playGunShot'); }
  playBulletHit() { this._push('playBulletHit'); }
  playFlorkCharge() { this._push('playFlorkCharge'); }
  playFingerSnap() { this._push('playFingerSnap'); }
  playOkStampSlam() { this._push('playOkStampSlam'); }
  playOraBarrage() { this._push('playOraBarrage'); }
  playBonk() { this._push('playBonk'); }
  playDumbbellThrow() { this._push('playDumbbellThrow'); }
  playDumbbellBounce() { this._push('playDumbbellBounce'); }
  playDumbbellHit() { this._push('playDumbbellHit'); }
  playUppercut() { this._push('playUppercut'); }
  playSeriousCharge() { this._push('playSeriousCharge'); }
  playSeriousPunch() { this._push('playSeriousPunch'); }
  playDeflateSqueak() { this._push('playDeflateSqueak'); }
  playDuckPoke() { this._push('playDuckPoke'); }
  playSlipperSlap() { this._push('playSlipperSlap'); }
  playEggThrow() { this._push('playEggThrow'); }
  playEggBounce() { this._push('playEggBounce'); }
  playEggSplat() { this._push('playEggSplat'); }
  playDuckQuack() { this._push('playDuckQuack'); }
  playDuckUltCharge() { this._push('playDuckUltCharge'); }
  playDuckStampede() { this._push('playDuckStampede'); }
  playKick() { this._push('playKick'); }
  playKeySmash() { this._push('playKeySmash'); }
  playMonitorSmash() { this._push('playMonitorSmash'); }
  playCoffeeThrow() { this._push('playCoffeeThrow'); }
  playCoffeeSplash() { this._push('playCoffeeSplash'); }
  playChairDrift() { this._push('playChairDrift'); }
  playBsodCharge() { this._push('playBsodCharge'); }
  playBsodCrash() { this._push('playBsodCrash'); }
  playBurnoutSigh() { this._push('playBurnoutSigh'); }
  playSpearThrust() { this._push('playSpearThrust'); }
  playSpearSpin() { this._push('playSpearSpin'); }
  playCarrotThrow() { this._push('playCarrotThrow'); }
  playCarrotHit() { this._push('playCarrotHit'); }
  playCarrotRocket() { this._push('playCarrotRocket'); }
  playCarrotUltCharge() { this._push('playCarrotUltCharge'); }
  playCarrotMeteorSlam() { this._push('playCarrotMeteorSlam'); }
  playLizardSlap() { this._push('playLizardSlap'); }
  playTailPop() { this._push('playTailPop'); }
  playMineDrop() { this._push('playMineDrop'); }
  playButtonBoom() { this._push('playButtonBoom'); }
  playTongueHook() { this._push('playTongueHook'); }
  playLizardButtonMash() { this._push('playLizardButtonMash'); }
  playLizardVoicePop() { this._push('playLizardVoicePop'); }
  playLizardBoop() { this._push('playLizardBoop'); }
  playCatSlap() { this._push('playCatSlap'); }
  playPoliteParry() { this._push('playPoliteParry'); }
  playPoliteTeleport() { this._push('playPoliteTeleport'); }
  playTeaSip() { this._push('playTeaSip'); }
  playTimeStopCharge() { this._push('playTimeStopCharge'); }
  playTimeStopSnap() { this._push('playTimeStopSnap'); }
  playTimeResume() { this._push('playTimeResume'); }
  playDodgeStance() { this._push('playDodgeStance'); }
  playPerfectDodge() { this._push('playPerfectDodge'); }
  playTagSwitch() { this._push('playTagSwitch'); }
  playGuardBreak() { this._push('playGuardBreak'); }
  playBlizzard() { this._push('playBlizzard'); }
  playCaffeineBoost() { this._push('playCaffeineBoost'); }
  playReflect() { this._push('playReflect'); }
  playKatanaSlash() { this._push('playKatanaSlash'); }
  playTornado() { this._push('playTornado'); }
  playHasagi() { this._push('playHasagi'); }
  playWheelchairRam() { this._push('playWheelchairRam'); }
  playSpiritSlash() { this._push('playSpiritSlash'); }
  playDeathMarkPop() { this._push('playDeathMarkPop'); }
  playMastery7() { this._push('playMastery7'); }
  playSoccerKick() { this._push('playSoccerKick'); }
  playCrossbarClang() { this._push('playCrossbarClang'); }
  playCaveBurrow() { this._push('playCaveBurrow'); }
  playCavePop() { this._push('playCavePop'); }
  playVarWhistle() { this._push('playVarWhistle'); }
  playGoalHorn() { this._push('playGoalHorn'); }
  playSignBonk() { this._push('playSignBonk'); }
  playShieldUp() { this._push('playShieldUp'); }
  playShieldBreak() { this._push('playShieldBreak'); }
  playHatVortex() { this._push('playHatVortex'); }
  playGrassTrap() { this._push('playGrassTrap'); }
  playSignStorm() { this._push('playSignStorm'); }
}

function makeEmptyInputState() {
  return {
    held: { left: false, right: false, block: false },
    queued: { jumpPressed: false, dash: false, dodge: false, tag: null, jCombo: false, skill: null, skillDir: 0 }
  };
}

class RoomSimulation {
  constructor(opts) {
    this.roomCode = opts.roomCode;
    this.onSnapshot = opts.onSnapshot;
    this.onMatchOver = opts.onMatchOver;

    this.cfg = Config;
    this.vfx = new EventRecorderVFX();
    this.audio = new EventRecorderAudio(this.vfx);

    this.p1Name = opts.p1.name;
    this.p2Name = opts.p2.name;

    const p1Ids = Array.isArray(opts.p1.team) && opts.p1.team.length === 3 ? opts.p1.team : [opts.p1.charId, 'beluga', 'lizard'];
    const p2Ids = Array.isArray(opts.p2.team) && opts.p2.team.length === 3 ? opts.p2.team : [opts.p2.charId, 'carrot', 'stork'];

    const makeFighter = (side, charId, idx) => {
      const def = Characters.get(charId);
      const isP2 = side === 'p2';
      return new Fighter({
        id: side,
        name: def.name,
        isAI: isP2,
        tagLabel: isP2 ? opts.p2.name : opts.p1.name,
        charDef: def,
        sheetData: def.getSheet(),
        sheetCanvas: side,
        accentColor: isP2 ? def.rivalAccent : def.accent,
        beamRgb: isP2 ? def.rivalBeamRgb : def.beamRgb
      });
    };

    this.p1Team = p1Ids.map((cid, i) => makeFighter('p1', cid, i));
    this.p2Team = p2Ids.map((cid, i) => makeFighter('p2', cid, i));
    this.p1Idx = 0;
    this.p2Idx = 0;
    this.p1TagCd = 0;
    this.p2TagCd = 0;
    this.p1 = this.p1Team[0];
    this.p2 = this.p2Team[0];

    this.inputs = {
      p1: makeEmptyInputState(),
      p2: makeEmptyInputState()
    };
    this.p2AI = (opts.p2Bot && opts.p2Bot.difficulty)
      ? new AIController(opts.p2Bot.difficulty)
      : (opts.p2Bot ? new AIController('normal') : null);
    this.snapEveryTicks = 2; // 60Hz physics, 30Hz network snapshots
    this._lastTeamSig = '';
    this._needImmediateEmit = false;

    this.projectiles = [];
    this.roundNumber = 1;
    this.p1Wins = 0;
    this.p2Wins = 0;
    this.roundTimer = this.cfg.MATCH.ROUND_TIME;
    this.phase = 'intro';
    this.phaseTimer = this.cfg.MATCH.INTRO_DURATION;
    this.hitstopTimer = 0;
    this.shakeMag = 0;
    this.crowdExcite = 0;
    this.banner = { text: 'HIỆP 1', color: '#ffe26a' };
    this.winnerSide = null;
    this.resultReason = '';

    this.tickCount = 0;
    this._lastEmitTick = 0;
    this.stopped = false;
    this.lastPhaseSent = '';
    this._timer = null;

    this._startRound();
  }

  start() {
    if (this._timer || this.stopped) return;
    const DT = 1 / 60;
    this._accum = 0;
    this._lastNs = process.hrtime.bigint();
    this._timer = setInterval(() => {
      if (this.stopped) return;
      const nowNs = process.hrtime.bigint();
      const elapsed = Math.min(0.1, Number(nowNs - this._lastNs) / 1e9);
      this._lastNs = nowNs;
      this._accum += elapsed;

      let stepped = false;
      let guard = 0;
      this._needImmediateEmit = false;
      this._emittedThisStep = false;
      while (this._accum >= DT && guard < 5 && !this.stopped) {
        this._accum -= DT;
        this.step(DT);
        stepped = true;
        guard++;
      }

      if (stepped && !this.stopped && !this._emittedThisStep && (this._needImmediateEmit || this.tickCount - this._lastEmitTick >= this.snapEveryTicks)) {
        this._emitSnapshot(this._needImmediateEmit);
      }
    }, 16);
    if (this._timer.unref) this._timer.unref();
    // Send initial snapshot immediately
    this._emitSnapshot(true);
  }

  stop() {
    this.stopped = true;
    if (this._timer) {
      clearInterval(this._timer);
      this._timer = null;
    }
  }

  _startRound() {
    this.vfx.reset();
    this.projectiles.length = 0;
    this.p1Team.forEach((f) => f.resetForRound(this.cfg.MATCH.P1_SPAWN_X, 1));
    this.p2Team.forEach((f) => f.resetForRound(this.cfg.MATCH.AI_SPAWN_X, -1));
    this.p1Idx = 0;
    this.p2Idx = 0;
    this.p1TagCd = 0;
    this.p2TagCd = 0;
    this.p1 = this.p1Team[0];
    this.p2 = this.p2Team[0];
    this.inputs.p1 = makeEmptyInputState();
    this.inputs.p2 = makeEmptyInputState();
    if (this.p2AI) this.p2AI.reset();
    this._lastTeamSig = '';

    this.roundTimer = this.cfg.MATCH.ROUND_TIME;
    this.hitstopTimer = 0;
    this.shakeMag = 0;
    this.phase = 'intro';
    this.phaseTimer = this.cfg.MATCH.INTRO_DURATION;
    this.banner = { text: 'HIỆP ' + this.roundNumber, color: '#ffe26a' };
    this.audio.playRoundStart();
  }

  setPlayerInput(side, msg) {
    const slot = this.inputs[side];
    if (!slot || !msg) return;

    if (typeof msg.left === 'boolean') slot.held.left = msg.left;
    if (typeof msg.right === 'boolean') slot.held.right = msg.right;
    if (typeof msg.block === 'boolean') slot.held.block = msg.block;

    if (this.phase !== 'fighting') return;

    if (msg.jumpPressed) slot.queued.jumpPressed = true;
    if (msg.dash) slot.queued.dash = true;
    if (msg.dodge) slot.queued.dodge = true;
    if (typeof msg.tag === 'number' && msg.tag >= -1 && msg.tag < 3) slot.queued.tag = Math.floor(msg.tag);
    if (msg.jCombo) {
      slot.queued.jCombo = true;
      if (msg.skillDir === -1 || msg.skillDir === 1) slot.queued.skillDir = msg.skillDir;
    }
    if (typeof msg.skill === 'string' && Object.prototype.hasOwnProperty.call(this.cfg.SKILLS, msg.skill)) {
      slot.queued.skill = msg.skill;
      if (msg.skillDir === -1 || msg.skillDir === 1) slot.queued.skillDir = msg.skillDir;
    }
  }

  _consumeInput(side) {
    const slot = this.inputs[side];
    const inp = {
      left: slot.held.left,
      right: slot.held.right,
      block: slot.held.block,
      jumpPressed: slot.queued.jumpPressed,
      dash: slot.queued.dash,
      dodge: slot.queued.dodge,
      tag: slot.queued.tag,
      jCombo: slot.queued.jCombo,
      skill: slot.queued.skill,
      skillDir: slot.queued.skillDir
    };
    slot.queued.jumpPressed = false;
    slot.queued.dash = false;
    slot.queued.dodge = false;
    slot.queued.tag = null;
    slot.queued.jCombo = false;
    slot.queued.skill = null;
    slot.queued.skillDir = 0;
    return inp;
  }

  _tryTagSwitch(side, targetIdx, forced) {
    const team = side === 'p1' ? this.p1Team : this.p2Team;
    const curIdx = side === 'p1' ? this.p1Idx : this.p2Idx;
    const curCd = side === 'p1' ? this.p1TagCd : this.p2TagCd;
    const curF = team[curIdx];
    if (!forced && curCd > 0) return false;
    if (!forced && curF && (curF.freezeTimer > 0 || curF.state === 'ko')) return false;

    let nextIdx = -1;
    if (typeof targetIdx === 'number' && targetIdx >= 0 && targetIdx < team.length && targetIdx !== curIdx && team[targetIdx].hp > 0) {
      nextIdx = targetIdx;
    } else {
      for (let off = 1; off < team.length; off++) {
        const cand = (curIdx + off) % team.length;
        if (team[cand].hp > 0) { nextIdx = cand; break; }
      }
    }
    if (nextIdx === -1) return false;

    const prevX = curF ? curF.x : (side === 'p1' ? this.cfg.MATCH.P1_SPAWN_X : this.cfg.MATCH.AI_SPAWN_X);
    const prevY = curF ? Math.min(curF.y, this.cfg.ARENA.GROUND_Y) : this.cfg.ARENA.GROUND_Y;
    const prevFacing = curF ? curF.facing : (side === 'p1' ? 1 : -1);
    const prevEnergy = curF ? curF.energy : this.cfg.FIGHTER.START_ENERGY;

    const nextF = team[nextIdx];
    nextF.x = prevX;
    nextF.y = forced ? this.cfg.ARENA.GROUND_Y : prevY;
    nextF.vx = 0;
    nextF.vy = 0;
    nextF.facing = prevFacing;
    nextF.energy = prevEnergy;
    nextF.state = 'idle';
    nextF.activeSkill = null;
    nextF.setAnim('idle', true);
    nextF.invulnTimer = forced ? this.cfg.TAG.KO_SWAP_IFRAMES : this.cfg.TAG.SWAP_IFRAMES;
    nextF.freezeTimer = 0;
    nextF.confuseTimer = 0;
    nextF.silenceTimer = 0;
    nextF.slowTimer = 0;
    nextF.deathMarkTimer = 0;
    nextF.deathMarkDmg = 0;
    nextF.weakenTimer = 0;
    nextF.weakenMult = 1.0;
    nextF.shieldHp = 0;
    nextF.shieldTimer = 0;
    nextF.dotTimer = 0;
    nextF.dotTickAccum = 0;
    nextF.dotDps = 0;
    nextF.pendingDotKO = false;
    nextF.pendingDeathMarkKO = false;

    if (side === 'p1') {
      this.p1Idx = nextIdx;
      this.p1 = nextF;
      this.p1TagCd = this.cfg.TAG.COOLDOWN;
    } else {
      this.p2Idx = nextIdx;
      this.p2 = nextF;
      this.p2TagCd = this.cfg.TAG.COOLDOWN;
    }

    this.vfx.spawnTagSwitchFX(nextF.x, nextF.y, nextF.accentColor);
    this.vfx.spawnFloatingText(nextF.x, nextF.y - 190, 'ĐỔI: ' + nextF.charDef.name.toUpperCase() + '!', nextF.accentColor, 1.15);
    this.audio.playTagSwitch();
    return true;
  }

  _hasAliveTeammate(side) {
    const team = side === 'p1' ? this.p1Team : this.p2Team;
    return team.some((f) => f.hp > 0);
  }

  _resolvePushbox() {
    if (this.p1.dashTimer > 0 || this.p2.dashTimer > 0) return;
    const p1Def = this.p1.state === 'skill' && this.p1.activeSkill ? this.p1.getSkillDef(this.p1.activeSkill) : null;
    const p2Def = this.p2.state === 'skill' && this.p2.activeSkill ? this.p2.getSkillDef(this.p2.activeSkill) : null;
    if ((p1Def && p1Def.passThrough) || (p2Def && p2Def.passThrough)) return;
    const minSep = this.cfg.ARENA.MIN_SEPARATION;
    const dx = this.p2.x - this.p1.x;
    const absDx = Math.abs(dx);
    const yDiff = Math.abs(this.p2.y - this.p1.y);
    if (absDx < minSep && yDiff < 110) {
      const push = (minSep - absDx) * 0.5;
      const dir = dx >= 0 ? 1 : -1;
      this.p1.x -= dir * push;
      this.p2.x += dir * push;
      this.p1._clampWalls();
      this.p2._clampWalls();
    }
  }

  _pullPendingProjectile(fighter) {
    if (fighter && fighter.pendingClearProj) {
      fighter.pendingClearProj = false;
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        if (!pr.isTrap && pr.ownerId !== fighter.id && Math.abs(pr.x - fighter.x) <= 440) {
          this.vfx.spawnDoubleJumpRing(pr.x, pr.y, '#7dd3fc');
          this.projectiles.splice(i, 1);
        }
      }
    }
    if (fighter && fighter.pendingProjectile) {
      const p = fighter.pendingProjectile;
      fighter.pendingProjectile = null;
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
            p.vy += p.gravity * dt;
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
            this.vfx.spawnCrossbarSpark(p.x, p.y);
            this.audio.playCrossbarClang();
            this.vfx.spawnFloatingText(p.x, p.y - 48, 'DỘI XÀ! 🥅', '#fde047', 1.15);
          }
        }
        if (p.gravity > 0) {
          p.vy += p.gravity * dt;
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

      const attacker = p.ownerId === 'p1' ? this.p1 : this.p2;
      const defender = p.ownerId === 'p1' ? this.p2 : this.p1;
      if (defender.state === 'ko') continue;

      if (p.vortexPull && defender.invulnTimer <= 0 && defender.dodgeWindow <= 0) {
        const vdx = p.x - defender.x;
        const vr = p.vortexRadius || 210;
        if (Math.abs(vdx) <= vr && Math.abs(vdx) > 12) {
          defender.x += Math.sign(vdx) * (p.vortexForce || 420) * dt;
          if (defender._clampWalls) defender._clampWalls();
        }
      }

      if (p.boomerang && p.returning && Math.abs(p.x - attacker.x) < 42) {
        this.projectiles.splice(i, 1);
        continue;
      }

      const pRect = { x: p.x - p.w / 2, y: p.y - p.h / 2, w: p.w, h: p.h };
      if (rectsOverlap(pRect, defender.getHurtbox())) {
        if (!p.isTrap && defender.isReflectingProjectiles && defender.isReflectingProjectiles()) {
          p.ownerId = defender.id;
          p.vx = -p.vx * 1.25;
          p.hitSet = {};
          this.audio.playReflect();
          this.vfx.spawnParryFlash(p.x, p.y);
          this.vfx.spawnFloatingText(defender.x, defender.y - 190, 'PHẢN ĐẠN! 🌪️', '#fb923c', 1.2);
          continue;
        }
        if (p.hitSet && p.hitSet[defender.id]) continue;
        const res = defender.receiveHit(p.skillDef, attacker, this.vfx, this.audio);
        if (res.parried || res.perfectDodged) {
          if (res.parried) this.projectiles.splice(i, 1);
          continue;
        }
        if (res.dodged) continue;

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
          this.vfx.spawnTornadoHit(p.x, p.y);
          this.audio.playTornado();
        } else if (p.kind === 'soccerball') {
          this.vfx.spawnCrossbarSpark(p.x, p.y);
          this.audio.playSoccerKick();
        } else if (p.kind === 'vortexhat') {
          this.vfx.spawnVortexHit(p.x, p.y);
          this.audio.playHatVortex();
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
        this.hitstopTimer = Math.max(this.hitstopTimer, res.blocked ? 0.025 : p.skillDef.hitstop);
        this.shakeMag = Math.max(this.shakeMag, res.blocked ? p.skillDef.shake * 0.45 : p.skillDef.shake);
        this.crowdExcite = Math.min(1, this.crowdExcite + (res.blocked ? 0.2 : 0.55));
        if (p.piercing || p.boomerang) {
          p.hitSet = p.hitSet || {};
          p.hitSet[defender.id] = true;
        } else {
          this.projectiles.splice(i, 1);
        }

        if (res.ko) {
          if (this._hasAliveTeammate(defender.id)) {
            this._tryTagSwitch(defender.id, -1, true);
          } else {
            this._endRound(attacker.id, 'K.O.!');
          }
        }
      }
    }
  }

  _resolveAttack(attacker, defender) {
    if (defender.state === 'ko') return;
    const hit = attacker.getActiveHitbox();
    if (!hit) return;

    const def = hit.skillDef;
    if (def.clearsProjectiles) {
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        if (!pr.isTrap && pr.ownerId !== attacker.id && Math.abs(pr.x - attacker.x) <= 440) {
          this.vfx.spawnDoubleJumpRing(pr.x, pr.y, '#7dd3fc');
          this.projectiles.splice(i, 1);
        }
      }
    }
    if (!def.multiHit && attacker.skillHasHit) return;
    if (attacker.hitFramesTriggered.has(attacker.frame)) return;

    if (rectsOverlap(hit, defender.getHurtbox())) {
      attacker.hitFramesTriggered.add(attacker.frame);
      attacker.skillHasHit = true;

      const res = defender.receiveHit(def, attacker, this.vfx, this.audio);
      if (res.dodged) return;

      this.hitstopTimer = Math.max(this.hitstopTimer, res.blocked ? 0.025 : def.hitstop);
      this.shakeMag = Math.max(this.shakeMag, res.blocked ? def.shake * 0.45 : def.shake);
      this.crowdExcite = Math.min(1, this.crowdExcite + (res.blocked ? 0.2 : 0.55));

      if (res.ko) {
        if (this._hasAliveTeammate(defender.id)) {
          this._tryTagSwitch(defender.id, -1, true);
        } else {
          this._endRound(attacker.id, 'K.O.!');
        }
      }
    }
  }

  _endRound(winnerSide, reasonText) {
    if (this.phase === 'round_over' || this.phase === 'match_over') return;
    if (winnerSide === 'p1') this.p1Wins++;
    else if (winnerSide === 'p2') this.p2Wins++;

    this.phase = 'round_over';
    this.phaseTimer = this.cfg.MATCH.ROUND_OVER_DURATION;
    this.crowdExcite = 1.0;
    this.audio.playKO();
    this.banner = { text: reasonText, color: '#ff4d6d' };
  }

  forfeit(disconnectedSide) {
    if (this.stopped) return;
    const winner = disconnectedSide === 'p1' ? 'p2' : 'p1';
    this.winnerSide = winner;
    this.resultReason = 'disconnect';
    this.phase = 'match_over';
    this.banner = null;
    this.stop();
  }

  step(dt) {
    this.tickCount++;
    this.crowdExcite = Math.max(0, this.crowdExcite - dt * 0.65);
    if (this.shakeMag > 0) this.shakeMag = Math.max(0, this.shakeMag - dt * 36);

    const emptyInput = { left: false, right: false, jumpPressed: false, block: false, dash: false, jCombo: false, skill: null, skillDir: 0 };

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      if (this.vfx.events.length > 0) this._needImmediateEmit = true;
      return;
    }

    if (this.phase === 'intro') {
      this.phaseTimer -= dt;
      this.p1.update(dt, emptyInput, this.p2, this.vfx, this.audio, false);
      this.p2.update(dt, emptyInput, this.p1, this.vfx, this.audio, false);
      if (this.phaseTimer <= 0.72) {
        this.banner = { text: 'CHIẾN!', color: '#3dff7d' };
      }
      if (this.phaseTimer <= 0) {
        this.phase = 'fighting';
        this.banner = null;
      }
    } else if (this.phase === 'fighting') {
      this.roundTimer = Math.max(0, this.roundTimer - dt);
      if (this.p1TagCd > 0) this.p1TagCd = Math.max(0, this.p1TagCd - dt);
      if (this.p2TagCd > 0) this.p2TagCd = Math.max(0, this.p2TagCd - dt);

      const p1Inp = this._consumeInput('p1');
      const p2Inp = this.p2AI ? this.p2AI.getInput(dt, this.p2, this.p1) : this._consumeInput('p2');

      if (p1Inp.tag !== null) this._tryTagSwitch('p1', p1Inp.tag, false);
      if (this.p2AI) {
        if (this.p2.hp < this.p2.maxHp * 0.32 && this.p2TagCd <= 0 && this.p2.state !== 'ko' && Math.random() < dt * 0.45) {
          this._tryTagSwitch('p2', -1, false);
        }
      } else if (p2Inp.tag !== null) {
        this._tryTagSwitch('p2', p2Inp.tag, false);
      }

      this.p1.update(dt, p1Inp, this.p2, this.vfx, this.audio, false);
      this.p2.update(dt, p2Inp, this.p1, this.vfx, this.audio, false);

      if (this.p1.pendingShake > 0) {
        this.shakeMag = Math.max(this.shakeMag, this.p1.pendingShake);
        this.p1.pendingShake = 0;
      }
      if (this.p2.pendingShake > 0) {
        this.shakeMag = Math.max(this.shakeMag, this.p2.pendingShake);
        this.p2.pendingShake = 0;
      }

      if (this.p1.pendingDeathMarkKO) {
        this.p1.pendingDeathMarkKO = false;
        if (this._hasAliveTeammate('p1')) this._tryTagSwitch('p1', -1, true);
        else this._endRound('p2', 'K.O.!');
      }
      if (this.phase === 'fighting' && this.p2.pendingDeathMarkKO) {
        this.p2.pendingDeathMarkKO = false;
        if (this._hasAliveTeammate('p2')) this._tryTagSwitch('p2', -1, true);
        else this._endRound('p1', 'K.O.!');
      }
      if (this.phase === 'fighting' && this.p1.pendingDotKO) {
        this.p1.pendingDotKO = false;
        if (this._hasAliveTeammate('p1')) this._tryTagSwitch('p1', -1, true);
        else this._endRound('p2', 'K.O.!');
      }
      if (this.phase === 'fighting' && this.p2.pendingDotKO) {
        this.p2.pendingDotKO = false;
        if (this._hasAliveTeammate('p2')) this._tryTagSwitch('p2', -1, true);
        else this._endRound('p1', 'K.O.!');
      }

      this._resolvePushbox();
      this._pullPendingProjectile(this.p1);
      this._pullPendingProjectile(this.p2);
      this._updateProjectiles(dt);
      this._resolveAttack(this.p1, this.p2);
      if (this.phase === 'fighting') {
        this._resolveAttack(this.p2, this.p1);
      }

      if (this.phase === 'fighting' && this.roundTimer <= 0) {
        const p1Tot = this.p1Team.reduce((a, f) => a + Math.max(0, f.hp), 0);
        const p2Tot = this.p2Team.reduce((a, f) => a + Math.max(0, f.hp), 0);
        this._endRound(p1Tot >= p2Tot ? 'p1' : 'p2', 'HẾT GIỜ!');
      }
    } else if (this.phase === 'round_over') {
      this.phaseTimer -= dt;
      this.p1.update(dt, emptyInput, this.p2, this.vfx, this.audio, false);
      this.p2.update(dt, emptyInput, this.p1, this.vfx, this.audio, false);

      if (this.phaseTimer <= 0) {
        if (this.p1Wins >= this.cfg.MATCH.ROUNDS_TO_WIN || this.p2Wins >= this.cfg.MATCH.ROUNDS_TO_WIN) {
          this.phase = 'match_over';
          this.banner = null;
          this.winnerSide = this.p1Wins >= this.cfg.MATCH.ROUNDS_TO_WIN ? 'p1' : 'p2';
          this.resultReason = 'ko';
          this._emitSnapshot(true);
          this.stop();
          if (typeof this.onMatchOver === 'function') {
            this.onMatchOver({
              winnerSide: this.winnerSide,
              p1Wins: this.p1Wins,
              p2Wins: this.p2Wins,
              reason: this.resultReason
            });
          }
          return;
        } else {
          this.roundNumber++;
          this._startRound();
          this._emitSnapshot(true);
          return;
        }
      }
    }

    const phaseChanged = this.phase !== this.lastPhaseSent;
    const hasEvents = this.vfx.events.length > 0;
    if (phaseChanged || hasEvents) {
      this._needImmediateEmit = true;
    }
  }

  _serializeFighter(f) {
    const out = {
      x: round1(f.x),
      y: round1(f.y),
      vx: round1(f.vx),
      vy: round1(f.vy),
      facing: f.facing,
      state: f.state,
      anim: f.anim,
      frame: f.frame,
      frameTimer: round3(f.frameTimer),
      hp: Math.ceil(f.hp),
      displayHp: Math.ceil(f.displayHp),
      energy: round1(f.energy)
    };
    if (f.activeSkill) out.activeSkill = f.activeSkill;

    const cd = {};
    let hasCd = false;
    const keys = ['punch', 'kick', 'skill1', 'skill2', 'skill3', 'skill4'];
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (f.cooldowns[k] > 0) {
        cd[k] = round2(f.cooldowns[k]);
        hasCd = true;
      }
    }
    if (hasCd) out.cd = cd;

    if (f.dashCooldown > 0) out.dashCd = round2(f.dashCooldown);
    if (f.dashTimer > 0) out.dashTimer = round2(f.dashTimer);
    if (f.dodgeCooldown > 0) out.dodgeCd = round2(f.dodgeCooldown);
    if (f.dodgeWindow > 0) out.dodgeW = round2(f.dodgeWindow);
    if (f.slowTimer > 0) out.slow = round2(f.slowTimer);
    if (f.silenceTimer > 0) out.silence = round2(f.silenceTimer);
    if (f.speedBuffTimer > 0) out.spdBuff = round2(f.speedBuffTimer);
    if (f.invulnTimer > 0) out.invuln = round2(f.invulnTimer);
    if (f.flashTimer > 0) out.flash = round2(f.flashTimer);
    if (f.confuseTimer > 0) out.confuse = round2(f.confuseTimer);
    if (f.freezeTimer > 0) out.freeze = round2(f.freezeTimer);
    if (f.deathMarkTimer > 0) out.deathMark = round2(f.deathMarkTimer);
    if (f.weakenTimer > 0) out.weaken = round2(f.weakenTimer);
    if (f.shieldHp > 0) out.shield = Math.ceil(f.shieldHp);
    if (f.dotTimer > 0) out.dot = round2(f.dotTimer);
    if (f.comboCount > 0) out.combo = f.comboCount;
    if (f.comboTimer > 0) out.comboT = round2(f.comboTimer);
    if (f.jComboStage > 0) out.jStage = f.jComboStage;
    if (f.jComboTimer > 0) out.jTimer = round2(f.jComboTimer);
    if (f.beamProgress > 0) out.beam = round2(f.beamProgress);
    if (f.activeSkill === 'skill4') out.skyX = round1(f.skyDropX);
    if (f.skyDropProgress > 0) out.skyP = round2(f.skyDropProgress);
    return out;
  }

  buildSnapshot(force) {
    const ev = this.vfx.flush();
    const snap = {
      type: 'state',
      t: this.tickCount,
      phase: this.phase,
      round: this.roundNumber,
      timer: round1(this.roundTimer),
      p1Wins: this.p1Wins,
      p2Wins: this.p2Wins,
      excite: round2(this.crowdExcite),
      p1Idx: this.p1Idx,
      p2Idx: this.p2Idx,
      p1: this._serializeFighter(this.p1),
      p2: this._serializeFighter(this.p2)
    };
    if (this.banner) snap.banner = this.banner;
    if (this.shakeMag > 0.05) snap.shake = round1(this.shakeMag);
    if (this.hitstopTimer > 0) snap.hitstop = round2(this.hitstopTimer);
    if (this.winnerSide) snap.winnerSide = this.winnerSide;
    if (this.p1TagCd > 0) snap.p1TagCd = round2(this.p1TagCd);
    if (this.p2TagCd > 0) snap.p2TagCd = round2(this.p2TagCd);

    const p1TeamStr = this.p1Team.map((f) => f.charDef.id + ':' + Math.ceil(f.hp)).join(',');
    const p2TeamStr = this.p2Team.map((f) => f.charDef.id + ':' + Math.ceil(f.hp)).join(',');
    const teamSig = this.p1Idx + '|' + this.p2Idx + '|' + p1TeamStr + '|' + p2TeamStr;
    if (force || teamSig !== this._lastTeamSig) {
      this._lastTeamSig = teamSig;
      snap.p1Team = this.p1Team.map((f) => ({ id: f.charDef.id, hp: Math.ceil(f.hp), maxHp: f.maxHp }));
      snap.p2Team = this.p2Team.map((f) => ({ id: f.charDef.id, hp: Math.ceil(f.hp), maxHp: f.maxHp }));
    }

    if (this.projectiles.length > 0) {
      snap.proj = this.projectiles.map((p) => ({
        ownerId: p.ownerId,
        kind: p.kind || 'brick',
        x: round1(p.x),
        y: round1(p.y),
        vx: round1(p.vx),
        vy: round1(p.vy || 0),
        gravity: round1(p.gravity || 0),
        w: p.w,
        h: p.h,
        rot: round2(p.rot),
        isTrap: !!p.isTrap,
        armed: !!p.armed
      }));
    }
    if (ev.length > 0) snap.ev = ev;
    return snap;
  }

  _emitSnapshot(force) {
    this.lastPhaseSent = this.phase;
    this._lastEmitTick = this.tickCount;
    this._emittedThisStep = true;
    this._needImmediateEmit = false;
    if (typeof this.onSnapshot === 'function') {
      this.onSnapshot(this.buildSnapshot(force), !!force);
    }
  }
}

module.exports = { RoomSimulation, Characters, Config };
