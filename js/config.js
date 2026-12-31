(function (root) {
  root.MemePK = root.MemePK || {};

  const ARENA = {
    WIDTH: 1280,
    HEIGHT: 720,
    GROUND_Y: 602,
    LEFT_BOUND: 95,
    RIGHT_BOUND: 1185,
    SPRITE_SCALE: 0.72,
    MIN_SEPARATION: 78
  };

  const FIGHTER = {
    MAX_HP: 1000,
    MAX_ENERGY: 100,
    START_ENERGY: 30,
    ENERGY_REGEN: 5.5,
    MOVE_SPEED: 390,
    JUMP_VEL: 750,
    DOUBLE_JUMP_VEL: 800,
    GRAVITY: 2150,
    J_COMBO_WINDOW: 0.72,
    HURTBOX: { width: 92, height: 168 },
    BLOCK_DAMAGE_MULT: 0.25,
    BLOCK_KB_MULT: 0.4,
    ENERGY_ON_HIT: 10,
    ENERGY_ON_HURT: 11,
    ENERGY_ON_BLOCK: 7
  };

  const DASH = {
    DISTANCE: 220,
    DURATION: 0.11,
    IFRAMES: 0.15,
    COOLDOWN: 2.0,
    COST: 0
  };

  const DODGE = {
    WINDOW: 0.34,
    COOLDOWN: 3.0,
    POST_IFRAMES: 0.28,
    ENERGY_GAIN: 15,
    BEHIND_OFFSET: 95
  };

  const TAG = {
    TEAM_SIZE: 3,
    COOLDOWN: 3.0,
    SWAP_IFRAMES: 0.28,
    KO_SWAP_IFRAMES: 0.65
  };

  const MATCH = {
    ROUND_TIME: 150,
    ROUNDS_TO_WIN: 2,
    INTRO_DURATION: 1.9,
    ROUND_OVER_DURATION: 2.3,
    P1_SPAWN_X: 340,
    AI_SPAWN_X: 940
  };

  const SKILL_ORDER = ['punch', 'kick', 'skill1', 'skill2', 'skill3', 'skill4'];

  const SKILLS = {
    punch: {
      key: 'punch',
      name: 'Đấm Thường',
      shortName: 'Đấm',
      hotkey: 'J',
      altKey: '',
      anim: 'punch',
      fps: 17,
      damage: 32,
      cost: 0,
      cooldown: 0.30,
      activeFrames: [1, 3],
      multiHit: true,
      lungeFrames: [1, 2],
      lungeSpeed: 155,
      hitbox: { xMin: 25, xMax: 168, yTop: 152, yBottom: 42 },
      kbX: 195,
      kbY: 85,
      stun: 0.24,
      hitstop: 0.035,
      shake: 5,
      blockMult: 0.25,
      energyGain: 10,
      isUltimate: false,
      color: '#ffd84d'
    },
    kick: {
      key: 'kick',
      name: 'Đá Tạt',
      shortName: 'Đá',
      hotkey: 'J→J',
      altKey: '',
      anim: 'kick',
      frameCount: 5,
      fps: 15,
      damage: 42,
      cost: 0,
      cooldown: 0.34,
      activeFrames: [2, 3],
      multiHit: false,
      lungeFrames: [1, 2],
      lungeSpeed: 235,
      hitbox: { xMin: 24, xMax: 192, yTop: 152, yBottom: 32 },
      kbX: 275,
      kbY: 165,
      stun: 0.28,
      hitstop: 0.045,
      shake: 7,
      blockMult: 0.25,
      energyGain: 12,
      isUltimate: false,
      color: '#38bdf8'
    },
    skill1: {
      key: 'skill1',
      name: 'Quất Lưỡi',
      shortName: 'Lưỡi',
      hotkey: 'K',
      altKey: '',
      anim: 'skill1_tongue_strike',
      fps: 15,
      damage: 75,
      cost: 0,
      cooldown: 0.65,
      activeFrames: [2, 3],
      multiHit: false,
      hitbox: { xMin: 45, xMax: 295, yTop: 155, yBottom: 40 },
      kbX: 250,
      kbY: 110,
      stun: 0.28,
      hitstop: 0.045,
      shake: 6,
      blockMult: 0.25,
      energyGain: 12,
      isUltimate: false,
      color: '#ff7fa1'
    },
    skill2: {
      key: 'skill2',
      name: 'Lệ Sầu Xả Lũ',
      shortName: 'Xả Lũ',
      hotkey: 'U',
      altKey: '',
      anim: 'skill2_tear_blast',
      fps: 11,
      damage: 45,
      cost: 20,
      cooldown: 3.2,
      activeFrames: [2, 3, 4],
      multiHit: true,
      hitbox: { xMin: 40, xMax: 335, yTop: 175, yBottom: 10 },
      kbX: 340,
      kbY: 160,
      stun: 0.34,
      hitstop: 0.04,
      shake: 9,
      blockMult: 0.25,
      energyGain: 5,
      isUltimate: false,
      color: '#5ecbff'
    },
    skill3: {
      key: 'skill3',
      name: 'Búa Sấm Nện Đất',
      shortName: 'Búa Sấm',
      hotkey: 'I',
      altKey: '',
      anim: 'skill3_hammer_slam',
      fps: 10,
      damage: 165,
      cost: 35,
      cooldown: 5.0,
      activeFrames: [3, 4],
      multiHit: false,
      lungeFrames: [1, 2],
      lungeSpeed: 310,
      hitbox: { xMin: -105, xMax: 205, yTop: 155, yBottom: -15 },
      kbX: 320,
      kbY: 430,
      stun: 0.50,
      hitstop: 0.085,
      shake: 15,
      blockMult: 0.35,
      energyGain: 8,
      isUltimate: false,
      color: '#73ff95'
    },
    skill4: {
      key: 'skill4',
      name: 'Tia Phẫn Nộ',
      shortName: 'Tia Nộ',
      hotkey: 'O',
      altKey: '',
      anim: 'skill4_rage_beam',
      fps: 8.5,
      damage: 140,
      cost: 75,
      cooldown: 9.0,
      activeFrames: [2, 3],
      multiHit: true,
      hitbox: { xMin: 50, xMax: 560, yTop: 185, yBottom: 25 },
      kbX: 500,
      kbY: 300,
      stun: 0.58,
      hitstop: 0.095,
      shake: 19,
      blockMult: 0.35,
      energyGain: 0,
      isUltimate: true,
      color: '#3dff7d'
    }
  };

  const AI_PRESETS = {
    easy: {
      key: 'easy',
      label: 'Dễ',
      thinkInterval: 0.42,
      blockChance: 0.22,
      skillAggression: 0.38,
      reactionRange: 340
    },
    normal: {
      key: 'normal',
      label: 'Vừa',
      thinkInterval: 0.20,
      blockChance: 0.48,
      skillAggression: 0.65,
      reactionRange: 400
    },
    hard: {
      key: 'hard',
      label: 'Gắt',
      thinkInterval: 0.11,
      blockChance: 0.74,
      skillAggression: 0.88,
      reactionRange: 480
    },
    boss: {
      key: 'boss',
      label: 'Trùm Cuối',
      thinkInterval: 0.08,
      blockChance: 0.84,
      skillAggression: 0.94,
      reactionRange: 540
    }
  };

  root.MemePK.Config = {
    ARENA,
    FIGHTER,
    DASH,
    DODGE,
    TAG,
    MATCH,
    SKILL_ORDER,
    SKILLS,
    AI_PRESETS
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = root.MemePK.Config;
  }
})(typeof window !== 'undefined' ? window : globalThis);
