window.CHARACTER_SHEETS = window.CHARACTER_SHEETS || {};
window.CHARACTER_SHEETS.bluebird = {
  "character": "bluebird",
  "displayName": "Chim Xanh",
  "image": "bluebird_spritesheet.webp",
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
      "hotkey": "L / LL",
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
      "hotkey": "",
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
    "punch": {
      "label": "Đánh thường: Đập Biển & Đá Hoảng",
      "row": 5,
      "frameCount": 6,
      "fps": 16,
      "loop": false,
      "hotkey": "J",
      "frames": [
        { "x": 0, "y": 1700, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 544, "y": 1700, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 1088, "y": 1700, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 1632, "y": 1700, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 2176, "y": 1700, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 2720, "y": 1700, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 }
      ]
    },
    "skill1": {
      "label": "Chiêu 1: Quỳ Gối Tạo Khiên",
      "row": 6,
      "frameCount": 6,
      "fps": 11,
      "loop": false,
      "hotkey": "K",
      "frames": [
        { "x": 0, "y": 2040, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 544, "y": 2040, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 1088, "y": 2040, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 1632, "y": 2040, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 2176, "y": 2040, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 2720, "y": 2040, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 }
      ]
    },
    "skill2": {
      "label": "Chiêu 2: Phi Mũ Xoáy Hút",
      "row": 7,
      "frameCount": 6,
      "fps": 12,
      "loop": false,
      "hotkey": "U",
      "frames": [
        { "x": 0, "y": 2380, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 544, "y": 2380, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 1088, "y": 2380, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 1632, "y": 2380, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 2176, "y": 2380, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 2720, "y": 2380, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 }
      ]
    },
    "skill3": {
      "label": "Chiêu 3: Trải Thảm Cỏ Gai",
      "row": 8,
      "frameCount": 6,
      "fps": 11,
      "loop": false,
      "hotkey": "I",
      "frames": [
        { "x": 0, "y": 2720, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 544, "y": 2720, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 1088, "y": 2720, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 1632, "y": 2720, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 2176, "y": 2720, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 },
        { "x": 2720, "y": 2720, "w": 544, "h": 340, "pivotX": 160, "pivotY": 290 }
      ]
    },
    "skill4": {
      "label": "Chiêu 4: Mưa Biển TÔI BỊ NGU!",
      "row": 9,
      "frameCount": 6,
      "fps": 7,
      "loop": false,
      "hotkey": "O",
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
window.BLUEBIRD_SPRITESHEET = window.CHARACTER_SHEETS.bluebird;
