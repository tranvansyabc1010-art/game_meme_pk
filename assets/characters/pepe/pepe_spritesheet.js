window.PEPE_SPRITESHEET = {
  "character": "pepe",
  "displayName": "Pepe the Frog",
  "image": "pepe_spritesheet.webp",
  "sheetWidth": 3264,
  "sheetHeight": 3400,
  "cellWidth": 544,
  "cellHeight": 340,
  "columns": 6,
  "rows": 10,
  "pivot": { "x": 160, "y": 290 },
  "totalFrames": 46,
  "animations": {
    "idle": {
      "label": "Đứng (Idle)",
      "row": 0,
      "frameCount": 6,
      "fps": 8,
      "loop": true,
      "hotkey": "",
      "frames": [
        { "x": 0, "y": 0, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 544, "y": 0, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 1088, "y": 0, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 1632, "y": 0, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 2176, "y": 0, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 2720, "y": 0, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 }
      ]
    },
    "walk": {
      "label": "Di chuyển (Walk)",
      "row": 1,
      "frameCount": 4,
      "fps": 10,
      "loop": true,
      "hotkey": "A/D",
      "frames": [
        { "x": 0, "y": 340, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 544, "y": 340, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 1088, "y": 340, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 1632, "y": 340, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 }
      ]
    },
    "jump": {
      "label": "Nhảy (Jump)",
      "row": 2,
      "frameCount": 2,
      "fps": 6,
      "loop": false,
      "hotkey": "W / Space",
      "frames": [
        { "x": 0, "y": 680, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 544, "y": 680, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 }
      ]
    },
    "hurt": {
      "label": "Bị đòn (Hurt)",
      "row": 3,
      "frameCount": 2,
      "fps": 8,
      "loop": false,
      "hotkey": "H",
      "frames": [
        { "x": 0, "y": 1020, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 544, "y": 1020, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 }
      ]
    },
    "block": {
      "label": "Đỡ đòn (Block)",
      "row": 4,
      "frameCount": 2,
      "fps": 8,
      "loop": false,
      "hotkey": "S",
      "frames": [
        { "x": 0, "y": 1360, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 544, "y": 1360, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 }
      ]
    },
    "skill1_tongue_strike": {
      "label": "Chiêu 1: Tongue Strike",
      "row": 5,
      "frameCount": 6,
      "fps": 12,
      "loop": false,
      "hotkey": "1 / J",
      "frames": [
        { "x": 0, "y": 1700, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 544, "y": 1700, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 1088, "y": 1700, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 1632, "y": 1700, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 2176, "y": 1700, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 2720, "y": 1700, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 }
      ]
    },
    "skill2_tear_blast": {
      "label": "Chiêu 2: Sad Tear Blast",
      "row": 6,
      "frameCount": 6,
      "fps": 12,
      "loop": false,
      "hotkey": "2 / K",
      "frames": [
        { "x": 0, "y": 2040, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 544, "y": 2040, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 1088, "y": 2040, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 1632, "y": 2040, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 2176, "y": 2040, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 2720, "y": 2040, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 }
      ]
    },
    "skill3_hammer_slam": {
      "label": "Chiêu 3: Hammer Slam",
      "row": 7,
      "frameCount": 6,
      "fps": 11,
      "loop": false,
      "hotkey": "3 / L",
      "frames": [
        { "x": 0, "y": 2380, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 544, "y": 2380, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 1088, "y": 2380, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 1632, "y": 2380, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 2176, "y": 2380, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 2720, "y": 2380, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 }
      ]
    },
    "skill4_rage_beam": {
      "label": "Chiêu 4: Meme Rage Beam",
      "row": 8,
      "frameCount": 6,
      "fps": 12,
      "loop": false,
      "hotkey": "4 / U",
      "frames": [
        { "x": 0, "y": 2720, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 544, "y": 2720, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 1088, "y": 2720, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 1632, "y": 2720, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 2176, "y": 2720, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 2720, "y": 2720, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 }
      ]
    },
    "punch": {
      "label": "Đấm thường (Punch)",
      "row": 9,
      "frameCount": 6,
      "fps": 16,
      "loop": false,
      "hotkey": "F / H",
      "frames": [
        { "x": 0, "y": 3060, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 544, "y": 3060, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 1088, "y": 3060, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 1632, "y": 3060, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 2176, "y": 3060, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 2720, "y": 3060, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 }
      ]
    }
  }
};
