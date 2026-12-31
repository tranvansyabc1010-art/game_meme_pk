(function () {
  window.MemePK = window.MemePK || {};

  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function createTintedSheet(img) {
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const cx = c.getContext('2d');
    if ('filter' in cx) {
      cx.filter = 'hue-rotate(140deg) saturate(1.3) contrast(1.06)';
    }
    cx.drawImage(img, 0, 0);
    return c;
  }

  class MemePKGame {
    constructor() {
      this.cfg = window.MemePK.Config;
      this.chars = window.MemePK.Characters;
      this.maps = window.MemePK.Maps;
      this.mapFX = window.MemePK.MapFX ? new window.MemePK.MapFX() : null;
      this.audio = window.MemePK.Audio;
      this.vfx = new window.MemePK.VFX();
      this.aiBrain = new window.MemePK.AI('normal');
      this.net = window.MemePK.NetClient ? new window.MemePK.NetClient() : null;
      this.simulator = null;

      this.canvas = document.getElementById('arenaCanvas');
      this.ctx = this.canvas.getContext('2d');

      this.mapImages = {};
      this.selectedMapId = 'colosseum';
      this.mapCards = {};

      // High-level UI flow state
      this.mode = 'ai';       // 'ai' | 'online'
      this.screen = 'title';  // 'title' | 'mode' | 'online' | 'charselect' | 'playing'
      this.phase = 'loading'; // 'loading' | 'menu' | 'intro' | 'fighting' | 'round_over' | 'match_over'
      this.paused = false;
      this.difficulty = 'normal';

      this.p1CharId = 'doge';
      this.aiCharId = 'flork';
      this.p1TeamIds = ['doge', 'beluga', 'lizard'];
      this.aiTeamIds = ['flork', 'carrot', 'stork'];
      this.activeSlotIdx = 0;
      this.pickingSide = 'p1'; // 'p1' | 'ai' (for Vs-AI char select)
      this.inspectedCharId = 'doge';

      // Live character select preview state
      this.previewAnim = 'idle';
      this.previewFrame = 0;
      this.previewTimer = 0;
      this.previewOneShot = false;
      this.rosterCards = {};

      // Online room state
      this.mySide = 'p1';
      this.onlineNames = { p1: 'P1', p2: 'P2' };
      this.roomState = null;
      this.isSearching = false;
      this.onlineMatchEnded = false;
      this.onlineOpponentLeft = false;
      this.lastSentHeld = { left: false, right: false, block: false };
      this.heldHeartbeat = 0;

      try {
        this.playerName = localStorage.getItem('memepk_player_name') || '';
      } catch (_) {
        this.playerName = '';
      }

      this.assets = {};
      this.projectiles = [];

      this.roundNumber = 1;
      this.p1Wins = 0;
      this.aiWins = 0;
      this.roundTimer = this.cfg.MATCH.ROUND_TIME;
      this.phaseTimer = 0;
      this.hitstopTimer = 0;
      this.shakeMag = 0;
      this.crowdExcite = 0;
      this.elapsed = 0;

      this.keys = new Set();
      this.queuedJump = false;
      this.queuedJ = false;
      this.queuedSkill = null;
      this.queuedSkillDir = 0;
      this.queuedDash = false;
      this.queuedDodge = false;
      this.queuedTag = null;
      this.lastFrameTime = performance.now();

      this.p1Team = [];
      this.aiTeam = [];
      this.p1Idx = 0;
      this.aiIdx = 0;
      this.p1TagCd = 0;
      this.aiTagCd = 0;
      this.p1 = null;
      this.ai = null;

      this.crowd = [];
      for (let i = 0; i < 42; i++) {
        this.crowd.push({
          x: (i / 41) * 1280 + (Math.random() - 0.5) * 18,
          w: 22 + Math.random() * 16,
          h: 40 + Math.random() * 34,
          phase: Math.random() * Math.PI * 2,
          speed: 2.5 + Math.random() * 2.5,
          shade: i % 3 === 0 ? '#182236' : (i % 2 === 0 ? '#121b2c' : '#0f1625')
        });
      }

      this._bindDOM();
      this._resizeCanvas();
      window.addEventListener('resize', () => this._resizeCanvas());
      document.addEventListener('fullscreenchange', () => this._resizeCanvas());
      this._bindNet();
      this._loadAssets();
    }

    _resizeCanvas() {
      const c = this.canvas;
      if (!c) return;
      const rect = c.getBoundingClientRect();
      const cssW = rect.width > 0 ? rect.width : (window.innerWidth || 1280);
      const cssH = rect.height > 0 ? rect.height : (window.innerHeight || 720);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pw = Math.max(1, Math.round(cssW * dpr));
      const ph = Math.max(1, Math.round(cssH * dpr));
      if (c.width !== pw || c.height !== ph) {
        c.width = pw;
        c.height = ph;
      }

      const lw = this.cfg.ARENA.WIDTH;
      const lh = this.cfg.ARENA.HEIGHT;
      const bgScale = Math.max(pw / lw, ph / lh);
      const worldScale = Math.min(pw / lw, ph / lh);
      this.viewTransform = {
        pw,
        ph,
        dpr,
        bgScale,
        bgOffX: (pw - lw * bgScale) / 2,
        bgOffY: ph - lh * bgScale,
        worldScale,
        worldOffX: (pw - lw * worldScale) / 2,
        worldOffY: ph - lh * worldScale
      };
    }

    _getHeldHorizDir() {
      const left = this.keys.has('a') || this.keys.has('arrowleft');
      const right = this.keys.has('d') || this.keys.has('arrowright');
      return (right ? 1 : 0) - (left ? 1 : 0);
    }

    _getLocalFighter() {
      return (this.mode === 'online' && this.mySide === 'p2') ? this.ai : this.p1;
    }

    _getPlayerName() {
      const val = this.ui.playerNameInput ? this.ui.playerNameInput.value.trim() : this.playerName;
      return val.slice(0, 18);
    }

    _bindDOM() {
      this.ui = {
        arenaShell: document.getElementById('arenaShell'),
        fightHud: document.getElementById('fightHud'),
        skillBar: document.getElementById('skillBar'),
        dockEnergyFill: document.getElementById('dockEnergyFill'),
        dockEnergyText: document.getElementById('dockEnergyText'),
        p1NameText: document.getElementById('p1NameText'),
        p1HpFill: document.getElementById('p1HpFill'),
        p1HpTrail: document.getElementById('p1HpTrail'),
        p1HpText: document.getElementById('p1HpText'),
        p1EnergyFill: document.getElementById('p1EnergyFill'),
        p1EnergyText: document.getElementById('p1EnergyText'),
        p1WinsDots: document.getElementById('p1WinsDots'),
        p1Bench: document.getElementById('p1Bench'),
        p1Combo: document.getElementById('p1Combo'),

        aiNameText: document.getElementById('aiNameText'),
        aiHpFill: document.getElementById('aiHpFill'),
        aiHpTrail: document.getElementById('aiHpTrail'),
        aiHpText: document.getElementById('aiHpText'),
        aiEnergyFill: document.getElementById('aiEnergyFill'),
        aiEnergyText: document.getElementById('aiEnergyText'),
        aiWinsDots: document.getElementById('aiWinsDots'),
        aiBench: document.getElementById('aiBench'),
        aiCombo: document.getElementById('aiCombo'),

        timerNum: document.getElementById('timerNum'),
        roundLabel: document.getElementById('roundLabel'),
        centerBanner: document.getElementById('centerBanner'),
        errorBox: document.getElementById('errorBox'),

        // Floating utility controls
        pingBadge: document.getElementById('pingBadge'),
        btnMute: document.getElementById('btnMute'),
        btnPause: document.getElementById('btnPause'),
        btnTopSim: document.getElementById('btnTopSim'),
        btnTopHelp: document.getElementById('btnTopHelp'),
        btnFullscreen: document.getElementById('btnFullscreen'),
        btnTopHome: document.getElementById('btnTopHome'),

        // Screens
        titleScreen: document.getElementById('titleScreen'),
        titleNetBadge: document.getElementById('titleNetBadge'),
        btnTitleStart: document.getElementById('btnTitleStart'),
        btnTitleSound: document.getElementById('btnTitleSound'),
        btnTitleHelp: document.getElementById('btnTitleHelp'),

        modeScreen: document.getElementById('modeScreen'),
        btnModeOnline: document.getElementById('btnModeOnline'),
        btnModeAI: document.getElementById('btnModeAI'),
        btnModeBack: document.getElementById('btnModeBack'),
        btnModeHelp: document.getElementById('btnModeHelp'),

        onlineScreen: document.getElementById('onlineScreen'),
        netStatus: document.getElementById('netStatus'),
        playerNameInput: document.getElementById('playerNameInput'),
        btnQuickMatch: document.getElementById('btnQuickMatch'),
        searchingBox: document.getElementById('searchingBox'),
        searchingText: document.getElementById('searchingText'),
        btnCancelMatch: document.getElementById('btnCancelMatch'),
        btnCreateRoom: document.getElementById('btnCreateRoom'),
        roomCodeInput: document.getElementById('roomCodeInput'),
        btnJoinRoom: document.getElementById('btnJoinRoom'),
        onlineError: document.getElementById('onlineError'),
        btnOnlineBack: document.getElementById('btnOnlineBack'),

        // 2-Column Character Select Screen
        charSelectScreen: document.getElementById('charSelectScreen'),
        csAIBar: document.getElementById('csAIBar'),
        csOnlineBar: document.getElementById('csOnlineBar'),
        btnPickSideP1: document.getElementById('btnPickSideP1'),
        btnPickSideAI: document.getElementById('btnPickSideAI'),
        diffBtns: document.querySelectorAll('.diff-btn'),

        lobbyRoomCode: document.getElementById('lobbyRoomCode'),
        btnCopyCode: document.getElementById('btnCopyCode'),
        lobbyP1Name: document.getElementById('lobbyP1Name'),
        lobbyP1Char: document.getElementById('lobbyP1Char'),
        lobbyP1Ready: document.getElementById('lobbyP1Ready'),
        lobbyP2Name: document.getElementById('lobbyP2Name'),
        lobbyP2Char: document.getElementById('lobbyP2Char'),
        lobbyP2Ready: document.getElementById('lobbyP2Ready'),

        csLeftCard: document.getElementById('csLeftCard'),
        charPreviewCanvas: document.getElementById('charPreviewCanvas'),
        csCharName: document.getElementById('csCharName'),
        csCharRole: document.getElementById('csCharRole'),
        csCharBio: document.getElementById('csCharBio'),
        csTeamBar: document.getElementById('csTeamBar'),
        csRosterGrid: document.getElementById('csRosterGrid'),
        csStatHpBar: document.getElementById('csStatHpBar'),
        csStatHpVal: document.getElementById('csStatHpVal'),
        csStatSpdBar: document.getElementById('csStatSpdBar'),
        csStatSpdVal: document.getElementById('csStatSpdVal'),
        csStatDashBar: document.getElementById('csStatDashBar'),
        csStatDashVal: document.getElementById('csStatDashVal'),
        csStatPwrBar: document.getElementById('csStatPwrBar'),
        csStatRangeVal: document.getElementById('csStatRangeVal'),
        csMapGrid: document.getElementById('csMapGrid'),
        csSkillsList: document.getElementById('csSkillsList'),
        btnOpenSkillSim: document.getElementById('btnOpenSkillSim'),
        btnCharBack: document.getElementById('btnCharBack'),
        btnCharStart: document.getElementById('btnCharStart'),
        csStatusText: document.getElementById('csStatusText'),
        csReadyLabel: document.getElementById('csReadyLabel'),

        // Modals
        helpOverlay: document.getElementById('helpOverlay'),
        btnCloseHelp: document.getElementById('btnCloseHelp'),
        pauseOverlay: document.getElementById('pauseOverlay'),
        btnResume: document.getElementById('btnResume'),
        btnPauseRestart: document.getElementById('btnPauseRestart'),
        btnPauseExit: document.getElementById('btnPauseExit'),

        resultOverlay: document.getElementById('resultOverlay'),
        resultTitle: document.getElementById('resultTitle'),
        resultSub: document.getElementById('resultSub'),
        aiResultControls: document.getElementById('aiResultControls'),
        btnRematch: document.getElementById('btnRematch'),
        btnBackMenu: document.getElementById('btnBackMenu'),
        onlineResultControls: document.getElementById('onlineResultControls'),
        onlineRematchStatus: document.getElementById('onlineRematchStatus'),
        btnOnlineRematch: document.getElementById('btnOnlineRematch'),
        btnOnlineLobby: document.getElementById('btnOnlineLobby'),
        btnOnlineLeave: document.getElementById('btnOnlineLeave'),

        skillButtons: {},
        dashButton: null,
        dodgeButton: null,
        tagButton: null
      };

      this.previewCtx = this.ui.charPreviewCanvas ? this.ui.charPreviewCanvas.getContext('2d') : null;

      // Sound helper
      const toggleSound = () => {
        const muted = this.audio.toggleMute();
        this.ui.btnMute.textContent = muted ? '🔇' : '🔊';
        this.ui.btnMute.classList.toggle('active', !muted);
        this.ui.btnTitleSound.style.opacity = muted ? '0.5' : '1';
      };

      // Fullscreen toggle
      if (this.ui.btnFullscreen) {
        this.ui.btnFullscreen.addEventListener('click', () => {
          const doc = document;
          const el = this.ui.arenaShell || document.documentElement;
          if (!doc.fullscreenElement) {
            if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
          } else if (doc.exitFullscreen) {
            doc.exitFullscreen().catch(() => {});
          }
        });
      }

      // Title Screen
      this.ui.btnTitleStart.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playPunch();
        this._goToScreen('mode');
      });
      this.ui.btnTitleSound.addEventListener('click', toggleSound);
      this.ui.btnTitleHelp.addEventListener('click', () => this.ui.helpOverlay.classList.add('show'));

      // Mode Select Screen
      this.ui.btnModeOnline.addEventListener('click', () => {
        this.audio.unlock();
        this.mode = 'online';
        if (this.net && !this.net.connected) this.net.connect(this._getPlayerName());
        this._showOnlineError('');
        this._goToScreen('online');
      });
      this.ui.btnModeAI.addEventListener('click', () => {
        this.audio.unlock();
        this.mode = 'ai';
        this.pickingSide = 'p1';
        this.inspectedCharId = this.p1CharId;
        this._goToScreen('charselect');
        this._syncCharSelectUI();
      });
      this.ui.btnModeBack.addEventListener('click', () => this._goToScreen('title'));
      this.ui.btnModeHelp.addEventListener('click', () => this.ui.helpOverlay.classList.add('show'));

      // Help Overlay & Simulator Buttons
      this.ui.btnTopHelp.addEventListener('click', () => this.ui.helpOverlay.classList.add('show'));
      this.ui.btnCloseHelp.addEventListener('click', () => this.ui.helpOverlay.classList.remove('show'));

      const openSim = (charId, skillKey) => {
        this.audio.unlock();
        if (this.simulator) {
          this.simulator.open(charId || this.inspectedCharId || this.p1CharId, skillKey);
        }
      };
      if (this.ui.btnTopSim) {
        this.ui.btnTopSim.addEventListener('click', () => openSim(this.inspectedCharId || this.p1CharId));
      }
      if (this.ui.btnOpenSkillSim) {
        this.ui.btnOpenSkillSim.addEventListener('click', () => openSim(this.inspectedCharId || this.p1CharId));
      }

      // Top Home Button
      this.ui.btnTopHome.addEventListener('click', () => {
        if (this.simulator && this.simulator.isOpen()) this.simulator.close();
        if (this.mode === 'online' && this.roomState && this.net) {
          this.net.leaveRoom();
          this.roomState = null;
        }
        this.isSearching = false;
        this.paused = false;
        this.mode = 'ai';
        this.phase = 'menu';
        this._goToScreen('title');
      });

      // Online Hub
      if (this.ui.playerNameInput) {
        this.ui.playerNameInput.value = this.playerName;
        this.ui.playerNameInput.addEventListener('input', () => {
          this.playerName = this.ui.playerNameInput.value.trim().slice(0, 18);
          try { localStorage.setItem('memepk_player_name', this.playerName); } catch (_) {}
        });
        this.ui.playerNameInput.addEventListener('change', () => {
          if (this.net && this.net.connected) this.net.setName(this._getPlayerName());
        });
      }

      this.ui.btnQuickMatch.addEventListener('click', () => {
        this.audio.unlock();
        if (!this._ensureNetReady()) return;
        this._showOnlineError('');
        this.net.quickMatch(this._getPlayerName());
      });
      this.ui.btnCancelMatch.addEventListener('click', () => {
        if (this.net) this.net.cancelMatch();
      });
      this.ui.btnCreateRoom.addEventListener('click', () => {
        this.audio.unlock();
        if (!this._ensureNetReady()) return;
        this._showOnlineError('');
        this.net.createRoom(this._getPlayerName(), this.p1TeamIds[0], this.selectedMapId, this.p1TeamIds);
      });
      this.ui.btnJoinRoom.addEventListener('click', () => {
        this.audio.unlock();
        if (!this._ensureNetReady()) return;
        const code = this.ui.roomCodeInput.value.trim().toUpperCase();
        if (!code) {
          this._showOnlineError('Vui lòng nhập mã phòng!');
          return;
        }
        this._showOnlineError('');
        this.net.joinRoom(code, this._getPlayerName(), this.p1TeamIds[0], this.p1TeamIds);
      });
      this.ui.roomCodeInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          this.ui.btnJoinRoom.click();
        }
      });
      this.ui.btnOnlineBack.addEventListener('click', () => {
        if (this.isSearching && this.net) this.net.cancelMatch();
        this.isSearching = false;
        this._goToScreen('mode');
      });

      // Character Select Screen
      this.ui.btnPickSideP1.addEventListener('click', () => {
        this.pickingSide = 'p1';
        this.activeSlotIdx = 0;
        this.inspectedCharId = this.p1TeamIds[0] || this.p1CharId;
        this._resetPreviewAnim('idle', false);
        this._syncCharSelectUI();
      });
      this.ui.btnPickSideAI.addEventListener('click', () => {
        this.pickingSide = 'ai';
        this.activeSlotIdx = 0;
        this.inspectedCharId = this.aiTeamIds[0] || this.aiCharId;
        this._resetPreviewAnim('idle', false);
        this._syncCharSelectUI();
      });

      this.ui.diffBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          this.difficulty = btn.dataset.diff;
          this.aiBrain.setDifficulty(this.difficulty);
          this.ui.diffBtns.forEach(b => b.classList.toggle('active', b.dataset.diff === this.difficulty));
        });
      });

      this.ui.btnCopyCode.addEventListener('click', () => {
        const code = this.ui.lobbyRoomCode.textContent.trim();
        if (!code || code === '-----') return;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(code).catch(() => {});
        }
        const orig = this.ui.btnCopyCode.textContent;
        this.ui.btnCopyCode.textContent = '✅ OK';
        setTimeout(() => { this.ui.btnCopyCode.textContent = orig; }, 1200);
      });

      this.ui.btnCharBack.addEventListener('click', () => {
        if (this.mode === 'online') {
          if (this.net) this.net.leaveRoom();
          this.roomState = null;
          this.isSearching = false;
          this._goToScreen('online');
        } else {
          this._goToScreen('mode');
        }
      });

      this.ui.btnCharStart.addEventListener('click', () => {
        this.audio.unlock();
        if (this.mode === 'online') {
          if (!this.net || !this.roomState) return;
          const me = this.mySide === 'p2' ? this.roomState.p2 : this.roomState.p1;
          this.net.setReady(!(me && me.ready));
        } else {
          this.startNewMatch();
        }
      });

      // Pause & Result Overlays
      this.ui.btnResume.addEventListener('click', () => this.togglePause());
      this.ui.btnPause.addEventListener('click', () => this.togglePause());
      this.ui.btnPauseRestart.addEventListener('click', () => {
        this.paused = false;
        this.startNewMatch();
      });
      this.ui.btnPauseExit.addEventListener('click', () => {
        this.paused = false;
        this.phase = 'menu';
        this._goToScreen('mode');
      });

      this.ui.btnRematch.addEventListener('click', () => {
        this.audio.unlock();
        this.mode = 'ai';
        this.startNewMatch();
      });
      this.ui.btnBackMenu.addEventListener('click', () => {
        this.mode = 'ai';
        this.phase = 'menu';
        this.paused = false;
        this._goToScreen('charselect');
        this._syncCharSelectUI();
      });

      this.ui.btnOnlineRematch.addEventListener('click', () => {
        this.audio.unlock();
        if (!this.net || this.onlineOpponentLeft) return;
        this.ui.btnOnlineRematch.disabled = true;
        this.ui.onlineRematchStatus.textContent = 'Đang chờ đối thủ bấm Tái đấu...';
        this.net.requestRematch();
      });
      this.ui.btnOnlineLobby.addEventListener('click', () => {
        this.mode = 'online';
        this.phase = 'menu';
        this.onlineMatchEnded = false;
        this.onlineOpponentLeft = false;
        if (this.roomState) this.roomState.status = 'lobby';
        if (this.net && this.roomState) this.net.backToLobby();
        this._goToScreen('charselect');
        this._syncCharSelectUI();
      });
      this.ui.btnOnlineLeave.addEventListener('click', () => {
        if (this.net) this.net.leaveRoom();
        this.mode = 'online';
        this.roomState = null;
        this.isSearching = false;
        this.onlineMatchEnded = false;
        this.onlineOpponentLeft = false;
        this.phase = 'menu';
        this._goToScreen('online');
      });

      // Mute button
      this.ui.btnMute.addEventListener('click', toggleSound);

      // LoL-Style In-Arena Skill Dock (6 Icon Slots)
      ['punch', 'skill1', 'skill2', 'skill3', 'skill4'].forEach(k => {
        const btn = document.getElementById('btn_' + k);
        this.ui.skillButtons[k] = {
          btn,
          iconEl: btn.querySelector('.lol-icon'),
          cdSweep: btn.querySelector('.lol-cd-sweep'),
          cdText: btn.querySelector('.lol-cd-text'),
          tipEl: btn.querySelector('.lol-tip')
        };
        btn.addEventListener('click', () => {
          this.audio.unlock();
          if (this.phase === 'fighting' && !this.paused) {
            const dir = this._getHeldHorizDir();
            if (this.mode === 'online') this.net.sendInput({ skill: k, skillDir: dir });
            else { this.queuedSkill = k; this.queuedSkillDir = dir; }
          }
        });
      });

      const dashBtn = document.getElementById('btn_dash');
      this.ui.dashButton = {
        btn: dashBtn,
        cdSweep: dashBtn.querySelector('.lol-cd-sweep'),
        cdText: dashBtn.querySelector('.lol-cd-text')
      };
      if (window.MemePK.SkillIcons) {
        const dashIcon = dashBtn.querySelector('.lol-icon');
        if (dashIcon) dashIcon.innerHTML = window.MemePK.SkillIcons.getUtility('dash');
      }
      dashBtn.addEventListener('click', () => {
        this.audio.unlock();
        if (this.phase === 'fighting' && !this.paused) {
          if (this.mode === 'online') this.net.sendInput({ dash: true });
          else this.queuedDash = true;
        }
      });

      const dodgeBtn = document.getElementById('btn_dodge');
      if (dodgeBtn) {
        this.ui.dodgeButton = {
          btn: dodgeBtn,
          cdSweep: dodgeBtn.querySelector('.lol-cd-sweep'),
          cdText: dodgeBtn.querySelector('.lol-cd-text')
        };
        if (window.MemePK.SkillIcons) {
          const dodgeIcon = dodgeBtn.querySelector('.lol-icon');
          if (dodgeIcon) dodgeIcon.innerHTML = window.MemePK.SkillIcons.getUtility('dodge');
        }
        dodgeBtn.addEventListener('click', () => {
          this.audio.unlock();
          if (this.phase === 'fighting' && !this.paused) {
            if (this.mode === 'online') this.net.sendInput({ dodge: true });
            else this.queuedDodge = true;
          }
        });
      }

      const tagBtn = document.getElementById('btn_tag');
      if (tagBtn) {
        this.ui.tagButton = {
          btn: tagBtn,
          cdSweep: tagBtn.querySelector('.lol-cd-sweep'),
          cdText: tagBtn.querySelector('.lol-cd-text')
        };
        if (window.MemePK.SkillIcons) {
          const tagIcon = tagBtn.querySelector('.lol-icon');
          if (tagIcon) tagIcon.innerHTML = window.MemePK.SkillIcons.getUtility('tag');
        }
        tagBtn.addEventListener('click', () => {
          this.audio.unlock();
          if (this.phase === 'fighting' && !this.paused) {
            if (this.mode === 'online') this.net.sendInput({ tag: -1 });
            else this.queuedTag = -1;
          }
        });
      }

      // Keyboard controls
      window.addEventListener('keydown', e => {
        const tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
        if (tag === 'input' || tag === 'textarea') return;

        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'Tab'].indexOf(e.key) !== -1) {
          e.preventDefault();
        }
        this.audio.unlock();
        const k = e.key.toLowerCase();
        this.keys.add(k);

        if (this.simulator && this.simulator.isOpen()) {
          if (!e.repeat) this.simulator.handleKeyDown(k);
          return;
        }
        if (this.mode === 'ai' && k === 'p' && !e.repeat && (this.phase === 'fighting' || this.phase === 'intro')) {
          this.togglePause();
          return;
        }
        if (k === 'escape' && !e.repeat && this.ui.helpOverlay.classList.contains('show')) {
          this.ui.helpOverlay.classList.remove('show');
          return;
        }

        if (this.phase === 'fighting' && !this.paused && !e.repeat) {
          if (this.mode === 'online' && (k === 'a' || k === 'd' || k === 's' || k === 'arrowleft' || k === 'arrowright' || k === 'arrowdown')) {
            this._syncOnlineHeld(false);
          }
          const localF = this._getLocalFighter();
          const dir = this._getHeldHorizDir();
          const triggerDirectSkill = (skillKey) => {
            const def = localF.getSkillDef(skillKey);
            if (!def) return;
            if (localF.silenceTimer > 0 && (skillKey === 'skill2' || skillKey === 'skill3' || skillKey === 'skill4')) {
              this.vfx.spawnFloatingText(localF.x, localF.y - 190, 'Đang bị khóa chiêu! 🔇', '#e879f9', 0.95);
              return;
            }
            if (localF.energy < def.cost) {
              this.vfx.spawnFloatingText(localF.x, localF.y - 190, 'Cần ' + def.cost + ' Nộ!', '#ffd166', 0.95);
              return;
            }
            if (localF.cooldowns[skillKey] > 0) {
              this.vfx.spawnFloatingText(localF.x, localF.y - 190, 'Đang hồi!', '#ffd166', 0.9);
              return;
            }
            if (this.mode === 'online') this.net.sendInput({ skill: skillKey, skillDir: dir });
            else { this.queuedSkill = skillKey; this.queuedSkillDir = dir; }
          };

          if (k === 'l' || k === 'w' || k === 'arrowup' || k === ' ') {
            if (this.mode === 'online') this.net.sendInput({ jumpPressed: true });
            else this.queuedJump = true;
          } else if (k === 'shift' || k === 'e') {
            if (this.mode === 'online') this.net.sendInput({ dash: true });
            else this.queuedDash = true;
          } else if (k === 'q') {
            if (localF.dodgeCooldown > 0) {
              this.vfx.spawnFloatingText(localF.x, localF.y - 190, 'Hồi né ' + localF.dodgeCooldown.toFixed(1) + 's!', '#67e8f9', 0.9);
            } else if (this.mode === 'online') {
              this.net.sendInput({ dodge: true });
            } else {
              this.queuedDodge = true;
            }
          } else if (k === 'c' || k === 'tab') {
            const myTagCd = (this.mode === 'online' && this.mySide === 'p2') ? this.aiTagCd : this.p1TagCd;
            if (myTagCd > 0) {
              this.vfx.spawnFloatingText(localF.x, localF.y - 190, 'Hồi đổi ' + myTagCd.toFixed(1) + 's!', '#fde047', 0.9);
            } else if (this.mode === 'online') {
              this.net.sendInput({ tag: -1 });
            } else {
              this.queuedTag = -1;
            }
          } else if (k === '1' || k === '2' || k === '3') {
            const slotIdx = parseInt(k, 10) - 1;
            const myTagCd = (this.mode === 'online' && this.mySide === 'p2') ? this.aiTagCd : this.p1TagCd;
            if (myTagCd > 0) {
              this.vfx.spawnFloatingText(localF.x, localF.y - 190, 'Hồi đổi ' + myTagCd.toFixed(1) + 's!', '#fde047', 0.9);
            } else if (this.mode === 'online') {
              this.net.sendInput({ tag: slotIdx });
            } else {
              this.queuedTag = slotIdx;
            }
          } else if (k === 'j') {
            if (this.mode === 'online') this.net.sendInput({ skill: 'punch', skillDir: dir });
            else { this.queuedSkill = 'punch'; this.queuedSkillDir = dir; }
          } else if (k === 'k') {
            if (localF.cooldowns.skill1 > 0) {
              this.vfx.spawnFloatingText(localF.x, localF.y - 190, 'Đang hồi!', '#ffd166', 0.9);
            } else if (this.mode === 'online') {
              this.net.sendInput({ skill: 'skill1', skillDir: dir });
            } else {
              this.queuedSkill = 'skill1';
              this.queuedSkillDir = dir;
            }
          } else if (k === 'u') {
            triggerDirectSkill('skill2');
          } else if (k === 'i') {
            triggerDirectSkill('skill3');
          } else if (k === 'o') {
            triggerDirectSkill('skill4');
          }
        }
      });

      window.addEventListener('keyup', e => {
        this.keys.delete(e.key.toLowerCase());
        if (this.mode === 'online' && this.screen === 'playing' && this.phase === 'fighting') {
          this._syncOnlineHeld(false);
        }
      });
      window.addEventListener('blur', () => {
        this.keys.clear();
        if (this.mode === 'online' && this.screen === 'playing' && this.phase === 'fighting') {
          this._syncOnlineHeld(true);
        }
      });
    }

    _goToScreen(screen) {
      this.screen = screen;
      if (screen !== 'playing') {
        this.phase = 'menu';
      }
      this._syncOverlays();
    }

    _syncOverlays() {
      const inMatch = this.screen === 'playing';
      const showFightHud = inMatch && (this.phase === 'intro' || this.phase === 'fighting' || this.phase === 'round_over' || this.phase === 'match_over');

      this.ui.titleScreen.classList.toggle('show', this.screen === 'title');
      this.ui.modeScreen.classList.toggle('show', this.screen === 'mode');
      this.ui.onlineScreen.classList.toggle('show', this.screen === 'online');
      this.ui.charSelectScreen.classList.toggle('show', this.screen === 'charselect');

      this.ui.pauseOverlay.classList.toggle('show', this.paused && this.mode === 'ai' && inMatch);
      this.ui.resultOverlay.classList.toggle('show', this.phase === 'match_over' && inMatch);
      if (this.ui.arenaShell) this.ui.arenaShell.classList.toggle('in-match', inMatch);

      if (this.ui.fightHud) this.ui.fightHud.style.opacity = showFightHud ? '1' : '0';

      if (this.ui.aiResultControls && this.ui.onlineResultControls) {
        this.ui.aiResultControls.style.display = this.mode === 'ai' ? 'flex' : 'none';
        this.ui.onlineResultControls.style.display = this.mode === 'online' ? 'flex' : 'none';
      }
      if (this.ui.btnPause) {
        this.ui.btnPause.style.display = (this.mode === 'online' && inMatch) ? 'none' : 'inline-flex';
      }
      if (!inMatch || this.phase === 'match_over') {
        this._hideBanner();
      }
    }

    _buildRosterCards() {
      const grid = this.ui.csRosterGrid;
      if (!grid) return;
      grid.innerHTML = '';
      this.rosterCards = {};

      this.chars.LIST.forEach(def => {
        const asset = this.assets[def.id];
        if (!asset) return;

        const btn = document.createElement('button');
        btn.className = 'cs-roster-card';
        btn.style.setProperty('--card-accent', def.accent);
        btn.dataset.char = def.id;

        const thumb = document.createElement('canvas');
        thumb.width = 96;
        thumb.height = 96;
        const tctx = thumb.getContext('2d');
        const idleMeta = asset.data.animations.idle;
        const fr = idleMeta.frames[0];
        // Proportional centered square crop so every fighter stays un-squashed & unclipped
        const drawThumb = () => tctx.drawImage(asset.img, fr.x + 48, fr.y + 76, 224, 224, 0, 0, 96, 96);
        drawThumb();

        const nm = document.createElement('span');
        nm.className = 'cs-roster-name';
        nm.textContent = def.icon + ' ' + def.name;

        const tag = document.createElement('span');
        tag.className = 'cs-roster-tag';
        tag.style.display = 'none';

        btn.appendChild(thumb);
        btn.appendChild(nm);
        btn.appendChild(tag);

        btn.addEventListener('click', () => {
          this.audio.unlock();
          this.inspectedCharId = def.id;
          this._resetPreviewAnim('idle', false);

          if (this.mode === 'online') {
            if (this.net && this.net.connected && Array.isArray(this.net.supportedChars) && this.net.supportedChars.indexOf(def.id) === -1) {
              this._syncCharSelectUI();
              if (this.ui.csStatusText) {
                this.ui.csStatusText.style.color = '#fca5a5';
                this.ui.csStatusText.textContent = '⚠️ Server đang chạy bản cũ — hãy tắt & chạy lại start_server.bat để chọn ' + def.name + '!';
              }
              return;
            }
            if (this.roomState) {
              const me = this.mySide === 'p2' ? this.roomState.p2 : this.roomState.p1;
              if (me) {
                if (!Array.isArray(me.team) || me.team.length !== 3) {
                  me.team = this.p1TeamIds.slice();
                }
                me.team[this.activeSlotIdx] = def.id;
                if (this.activeSlotIdx === 0) me.charId = def.id;
                me.ready = false;
              }
            }
            if (this.net && this.roomState) this.net.selectChar(def.id, this.activeSlotIdx);
            this.p1TeamIds[this.activeSlotIdx] = def.id;
            this.p1CharId = this.p1TeamIds[0];
            this.activeSlotIdx = (this.activeSlotIdx + 1) % 3;
          } else {
            if (this.pickingSide === 'p1') {
              this.p1TeamIds[this.activeSlotIdx] = def.id;
              this.p1CharId = this.p1TeamIds[0];
            } else {
              this.aiTeamIds[this.activeSlotIdx] = def.id;
              this.aiCharId = this.aiTeamIds[0];
            }
            this.activeSlotIdx = (this.activeSlotIdx + 1) % 3;
            this._rebuildFighters();
          }
          this._syncCharSelectUI();
        });

        grid.appendChild(btn);
        this.rosterCards[def.id] = { btn, tag, drawThumb };
      });
    }

    _resetPreviewAnim(animName, oneShot) {
      this.previewAnim = animName || 'idle';
      this.previewFrame = 0;
      this.previewTimer = 0;
      this.previewOneShot = !!oneShot;
    }

    _renderTeamBar() {
      const bar = this.ui.csTeamBar;
      if (!bar) return;
      bar.innerHTML = '';

      let activeTeam = this.pickingSide === 'p1' ? this.p1TeamIds : this.aiTeamIds;
      if (this.mode === 'online' && this.roomState) {
        const me = this.mySide === 'p2' ? this.roomState.p2 : this.roomState.p1;
        if (me && Array.isArray(me.team) && me.team.length === 3) {
          activeTeam = me.team;
        }
      }

      for (let i = 0; i < 3; i++) {
        const cid = activeTeam[i] || 'doge';
        const def = this.chars.get(cid);
        const slotBtn = document.createElement('button');
        slotBtn.type = 'button';
        slotBtn.className = 'cs-team-slot' + (i === this.activeSlotIdx ? ' editing' : '');
        slotBtn.innerHTML = '<span class="cs-team-num">' + (i + 1) + '</span>'
          + '<span class="cs-team-name">' + (def ? (def.icon + ' ' + def.name) : cid) + '</span>';
        slotBtn.addEventListener('click', () => {
          this.audio.unlock();
          this.activeSlotIdx = i;
          this.inspectedCharId = cid;
          this._resetPreviewAnim('idle', false);
          this._syncCharSelectUI();
        });
        bar.appendChild(slotBtn);
      }
    }

    _syncCharSelectUI() {
      const isOnline = this.mode === 'online';
      this.ui.csAIBar.style.display = isOnline ? 'none' : 'flex';
      this.ui.csOnlineBar.style.display = isOnline ? 'flex' : 'none';

      let inspectedId = this.inspectedCharId;

      if (isOnline && this.roomState) {
        const r = this.roomState;
        this.ui.lobbyRoomCode.textContent = r.code;
        const renderSlot = (slot, nameEl, charEl, readyEl, isMe) => {
          if (!slot) {
            nameEl.textContent = 'Đang chờ...';
            charEl.textContent = '❓';
            readyEl.textContent = 'CHỜ';
            readyEl.className = 'lobby-ready-badge';
          } else {
            const tm = Array.isArray(slot.team) && slot.team.length === 3 ? slot.team : [slot.charId];
            const icons = tm.map(cid => {
              const d = this.chars.get(cid);
              return d ? d.icon : '❓';
            }).join(' ');
            const def = this.chars.get(slot.charId);
            nameEl.textContent = slot.name + (isMe ? ' (BẠN)' : '');
            charEl.textContent = icons + (def ? (' ' + def.name) : '');
            readyEl.textContent = slot.ready ? 'SẴN SÀNG' : 'CHƯA';
            readyEl.className = 'lobby-ready-badge' + (slot.ready ? ' is-ready' : '');
          }
        };
        renderSlot(r.p1, this.ui.lobbyP1Name, this.ui.lobbyP1Char, this.ui.lobbyP1Ready, this.mySide === 'p1');
        renderSlot(r.p2, this.ui.lobbyP2Name, this.ui.lobbyP2Char, this.ui.lobbyP2Ready, this.mySide === 'p2');

        const me = this.mySide === 'p2' ? r.p2 : r.p1;
        if (me) {
          const myTeam = Array.isArray(me.team) && me.team.length === 3 ? me.team : [me.charId];
          inspectedId = myTeam[this.activeSlotIdx] || me.charId;
        }
        this.inspectedCharId = inspectedId;

        const hasBoth = !!(r.p1 && r.p2);
        this.ui.btnCharStart.disabled = !hasBoth;
        this.ui.csReadyLabel.style.display = 'inline-flex';
        this.ui.csReadyLabel.textContent = (me && me.ready) ? '✓ ĐÃ SẴN SÀNG (Bấm lại để hủy)' : 'Bấm BẮT ĐẦU để Sẵn sàng';
        this.ui.csStatusText.style.color = '';
        this.ui.csStatusText.textContent = !hasBoth
          ? 'Gửi mã phòng cho bạn bè để vào PK!'
          : ((r.p1.ready && r.p2.ready) ? 'Bắt đầu trận đấu!' : 'Cả 2 chọn đủ 3 tướng & bấm Bắt đầu!');
        if (this.net && this.net.connected && (!this.net.supportedChars || this.net.supportedChars.length < this.chars.LIST.length)) {
          this.ui.csStatusText.style.color = '#fde047';
          this.ui.csStatusText.textContent = '⚠️ Server đang chạy bản cũ (chưa đủ ' + this.chars.LIST.length + ' tướng) — hãy khởi động lại server!';
        }
      } else {
        const p1Icons = this.p1TeamIds.map(id => (this.chars.get(id) || {}).icon || '').join('');
        const aiIcons = this.aiTeamIds.map(id => (this.chars.get(id) || {}).icon || '').join('');
        this.ui.btnPickSideP1.textContent = 'Bạn (P1): ' + p1Icons;
        this.ui.btnPickSideAI.textContent = 'Đối thủ (AI): ' + aiIcons;
        this.ui.btnPickSideP1.classList.toggle('active', this.pickingSide === 'p1');
        this.ui.btnPickSideAI.classList.toggle('active', this.pickingSide === 'ai');
        this.ui.btnCharStart.disabled = false;
        this.ui.csReadyLabel.style.display = 'none';
        this.ui.csStatusText.style.color = '';
        this.ui.csStatusText.textContent = p1Icons + '  VS  ' + aiIcons + ' • AI: ' + this.cfg.AI_PRESETS[this.difficulty].label;
      }

      this._renderTeamBar();

      // Highlight roster cards & show team slot badges
      let myOnlineTeam = null;
      if (isOnline && this.roomState) {
        const me = this.mySide === 'p2' ? this.roomState.p2 : this.roomState.p1;
        if (me && Array.isArray(me.team)) myOnlineTeam = me.team;
      }
      Object.keys(this.rosterCards).forEach(cid => {
        const { btn, tag } = this.rosterCards[cid];
        btn.classList.toggle('selected', cid === inspectedId);

        if (isOnline) {
          const slots = [];
          if (myOnlineTeam) {
            myOnlineTeam.forEach((id, idx) => { if (id === cid) slots.push(idx + 1); });
          }
          if (slots.length) {
            tag.style.display = 'block';
            tag.className = 'cs-roster-tag';
            tag.textContent = '#' + slots.join(',');
          } else {
            tag.style.display = 'none';
          }
        } else {
          const p1Slots = [];
          const aiSlots = [];
          this.p1TeamIds.forEach((id, idx) => { if (id === cid) p1Slots.push(idx + 1); });
          this.aiTeamIds.forEach((id, idx) => { if (id === cid) aiSlots.push(idx + 1); });
          if (p1Slots.length && aiSlots.length) {
            tag.style.display = 'block';
            tag.className = 'cs-roster-tag';
            tag.textContent = 'P' + p1Slots.join('') + '/A' + aiSlots.join('');
          } else if (p1Slots.length) {
            tag.style.display = 'block';
            tag.className = 'cs-roster-tag';
            tag.textContent = 'P1 #' + p1Slots.join(',');
          } else if (aiSlots.length) {
            tag.style.display = 'block';
            tag.className = 'cs-roster-tag ai';
            tag.textContent = 'AI #' + aiSlots.join(',');
          } else {
            tag.style.display = 'none';
          }
        }
      });

      // Populate Left Showcase identity & Right Stat Bars + Skill chips
      const def = this.chars.get(inspectedId);
      if (!def) return;

      this.ui.csLeftCard.style.setProperty('--cs-accent', def.accent);
      this.ui.csLeftCard.style.setProperty('--cs-glow', def.accent + '44');
      this.ui.csCharName.textContent = def.icon + ' ' + def.name;
      this.ui.csCharRole.textContent = def.role;
      this.ui.csCharBio.textContent = def.bio;

      const st = def.stats || { maxHp: 1000, moveSpeed: 390, dashDistance: 220 };
      this.ui.csStatHpBar.style.width = Math.min(100, Math.round((st.maxHp / 1200) * 100)) + '%';
      this.ui.csStatHpVal.textContent = String(st.maxHp);
      this.ui.csStatSpdBar.style.width = Math.min(100, Math.round((st.moveSpeed / 480) * 100)) + '%';
      this.ui.csStatSpdVal.textContent = String(st.moveSpeed);
      this.ui.csStatDashBar.style.width = Math.min(100, Math.round((st.dashDistance / 300) * 100)) + '%';
      this.ui.csStatDashVal.textContent = st.dashDistance + 'px';
      this.ui.csStatPwrBar.style.width = Math.min(100, def.powerScore || 80) + '%';
      this.ui.csStatRangeVal.textContent = def.rangeLabel || 'Trung';

      this.ui.csSkillsList.innerHTML = '';
      const skillIconLib = window.MemePK.SkillIcons;
      const previewSkills = (def.skillList || []).slice();
      previewSkills.push({
        key: 'Q',
        skillKey: 'dodge',
        anim: 'idle',
        name: 'Né Đòn Hoàn Hảo',
        range: 'Sau lưng',
        desc: 'Dùng đúng lúc đòn đánh / đạn bay tới: miễn 100% sát thương, hồi +15 Nộ và dịch chuyển ngay ra sau lưng đối phương!'
      });

      previewSkills.forEach((sk, idx) => {
        const isUlt = sk.skillKey === 'skill4';
        const isDodge = sk.skillKey === 'dodge';
        const skCfg = (!isDodge && this.cfg.SKILLS[sk.skillKey])
          ? Object.assign({}, this.cfg.SKILLS[sk.skillKey], (def.skillOverrides && def.skillOverrides[sk.skillKey]) || {})
          : null;
        const costVal = isDodge ? 0 : (skCfg ? skCfg.cost : 0);
        const cdVal = isDodge ? this.cfg.DODGE.COOLDOWN : (skCfg ? skCfg.cooldown : 0);
        const dmgVal = isDodge ? 0 : (skCfg ? skCfg.damage : 0);
        const alignCls = idx <= 1 ? ' align-left' : (idx >= 4 ? ' align-right' : '');

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cs-skill-icon-btn' + (isUlt ? ' ult' : '') + (isDodge ? ' dodge' : '') + alignCls;
        const svgMarkup = skillIconLib
          ? (isDodge ? skillIconLib.getUtility('dodge') : skillIconLib.get(def.id, sk.skillKey))
          : '';
        const metaLine = isDodge
          ? ('Cửa sổ: 0.34s • Hồi: ' + cdVal.toFixed(1) + 's • +15 Nộ')
          : ('Sát thương: ' + dmgVal + ' • ' + (costVal > 0 ? (costVal + ' Nộ') : 'Miễn phí') + ' • Hồi: ' + cdVal.toFixed(1) + 's');

        btn.innerHTML =
          '<span class="cs-skill-svg-wrap">' + svgMarkup + '</span>' +
          (costVal > 0 ? '<span class="cs-skill-cost">' + costVal + '</span>' : '') +
          '<span class="cs-skill-kbd">' + sk.key + '</span>' +
          '<span class="cs-skill-popover">' +
            '<span class="cs-pop-head"><strong>[' + sk.key + '] ' + sk.name + '</strong><span class="cs-pop-range">' + sk.range + '</span></span>' +
            '<span class="cs-pop-meta">' + metaLine + '</span>' +
            '<span class="cs-pop-desc">' + (sk.desc || '') + '</span>' +
            '<span class="cs-pop-hint">Bấm để mở Mô phỏng trực tiếp trên sân ▶</span>' +
          '</span>';

        btn.addEventListener('click', () => {
          this.audio.unlock();
          this._resetPreviewAnim(sk.anim, !isDodge);
          if (this.simulator) {
            this.simulator.open(def.id, sk.skillKey);
          }
        });
        this.ui.csSkillsList.appendChild(btn);
      });
    }

    _updateAndDrawCharPreview(dt) {
      if (this.screen !== 'charselect' || !this.previewCtx) return;
      const asset = this.assets[this.inspectedCharId];
      if (!asset) return;

      const animMeta = asset.data.animations[this.previewAnim] || asset.data.animations.idle;
      const fps = this.previewAnim === 'idle' ? 8 : (animMeta.fps || 11);
      this.previewTimer += dt;
      const dur = 1 / Math.max(1, fps);
      while (this.previewTimer >= dur) {
        this.previewTimer -= dur;
        if (this.previewFrame < animMeta.frameCount - 1) {
          this.previewFrame++;
        } else if (this.previewOneShot) {
          this._resetPreviewAnim('idle', false);
          break;
        } else {
          this.previewFrame = 0;
        }
      }

      const pCanvas = this.ui.charPreviewCanvas;
      const pctx = this.previewCtx;
      const logicalW = 380;
      const logicalH = 310;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pw = Math.round(logicalW * dpr);
      const ph = Math.round(logicalH * dpr);
      if (pCanvas.width !== pw || pCanvas.height !== ph) {
        pCanvas.width = pw;
        pCanvas.height = ph;
      }
      pctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      pctx.imageSmoothingEnabled = true;
      pctx.imageSmoothingQuality = 'high';
      pctx.clearRect(0, 0, logicalW, logicalH);

      const cx = logicalW * 0.44;
      const groundY = logicalH - 34;

      // Glowing pedestal ring
      pctx.save();
      const grad = pctx.createRadialGradient(cx, groundY, 10, cx, groundY, 118);
      grad.addColorStop(0, asset.def.accent + '66');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      pctx.fillStyle = grad;
      pctx.beginPath();
      pctx.ellipse(cx, groundY, 118, 28, 0, 0, Math.PI * 2);
      pctx.fill();

      pctx.strokeStyle = asset.def.accent;
      pctx.lineWidth = 3;
      pctx.globalAlpha = 0.72;
      pctx.beginPath();
      pctx.ellipse(cx, groundY, 82, 16, 0, 0, Math.PI * 2);
      pctx.stroke();
      pctx.restore();

      const fr = animMeta.frames[Math.min(this.previewFrame, animMeta.frameCount - 1)];
      const scale = 1.05;
      pctx.drawImage(
        asset.img,
        fr.x, fr.y, fr.w, fr.h,
        cx - fr.pivotX * scale,
        groundY - fr.pivotY * scale,
        fr.w * scale,
        fr.h * scale
      );
    }

    _showOnlineError(msg) {
      if (!this.ui.onlineError) return;
      this.ui.onlineError.textContent = msg || '';
      this.ui.onlineError.style.display = msg ? 'block' : 'none';
    }

    _ensureNetReady() {
      if (!this.net || !this.net.connected) {
        this._showOnlineError(this.net ? this.net.offlineHint() : 'Chưa kết nối được máy chủ!');
        if (this.net) this.net.connect(this._getPlayerName());
        return false;
      }
      return true;
    }

    _syncNetStatusUI() {
      if (!this.net) return;
      if (this.net.connected) {
        const cnt = this.net.onlineCount || 1;
        this.ui.netStatus.className = 'net-status connected';
        this.ui.netStatus.textContent = '🟢 Đã kết nối • ' + cnt + ' người đang online';
        this.ui.titleNetBadge.className = 'title-badge online';
        this.ui.titleNetBadge.textContent = '🟢 Online • ' + cnt + ' người đang trực tuyến';
        if (this.ui.pingBadge) {
          this.ui.pingBadge.style.display = 'inline-flex';
          this.ui.pingBadge.textContent = '📶 ' + (this.net.pingMs ? this.net.pingMs + 'ms' : '--ms');
        }
      } else {
        this.ui.netStatus.className = 'net-status offline';
        this.ui.netStatus.textContent = '🔴 ' + this.net.offlineHint();
        this.ui.titleNetBadge.className = 'title-badge';
        this.ui.titleNetBadge.textContent = '⚡ Sẵn sàng đấu AI • Đang kết nối PK Online...';
        if (this.ui.pingBadge) this.ui.pingBadge.style.display = 'none';
      }
    }

    _syncOnlineHub() {
      this.ui.searchingBox.style.display = this.isSearching ? 'flex' : 'none';
      this.ui.btnQuickMatch.style.display = this.isSearching ? 'none' : 'inline-flex';
    }

    _bindNet() {
      if (!this.net) return;

      this.net.on('connected', () => {
        this._showOnlineError('');
        this._syncNetStatusUI();
      });
      this.net.on('disconnected', () => {
        this.isSearching = false;
        this._syncNetStatusUI();
        this._syncOnlineHub();
      });
      this.net.on('connect_failed', () => this._syncNetStatusUI());
      this.net.on('welcome', () => this._syncNetStatusUI());
      this.net.on('stats', () => this._syncNetStatusUI());
      this.net.on('pong', () => this._syncNetStatusUI());

      this.net.on('error_msg', (msg) => {
        const text = msg.message || 'Có lỗi xảy ra!';
        this._showOnlineError(text);
        if (this.screen === 'charselect' && this.ui.csStatusText) {
          this.ui.csStatusText.style.color = '#fca5a5';
          this.ui.csStatusText.textContent = '⚠️ ' + text;
        }
      });

      this.net.on('queue_status', (msg) => {
        this.isSearching = !!msg.waiting;
        if (this.ui.searchingText) {
          this.ui.searchingText.textContent = 'Đang tìm đối thủ...' +
            (msg.botAfterSec ? ' (sau ' + msg.botAfterSec + 's chưa có ai sẽ đấu với BOT)' : '');
        }
        this._syncOnlineHub();
      });

      this.net.on('room_joined', (msg) => {
        this.isSearching = false;
        this.mode = 'online';
        this.mySide = msg.yourSide || 'p1';
        this.roomState = msg.room;
        if (msg.room && msg.room.mapId) this.selectedMapId = msg.room.mapId;
        this._showOnlineError('');
        this._syncOnlineHub();
        const me = this.mySide === 'p2' ? msg.room.p2 : msg.room.p1;
        this.inspectedCharId = me ? me.charId : 'flork';
        this._resetPreviewAnim('idle', false);
        this._goToScreen('charselect');
        this._syncCharSelectUI();
      });

      this.net.on('room_state', (msg) => {
        this.roomState = msg.room;
        if (msg.room && msg.room.mapId) {
          this.selectedMapId = msg.room.mapId;
          this._syncMapCardsUI();
        }
        if (this.screen === 'charselect' && this.mode === 'online') {
          this._syncCharSelectUI();
        }
      });

      this.net.on('match_start', (msg) => {
        this._startOnlineMatch(msg);
      });

      this.net.on('state', (snap) => {
        if (this.mode !== 'online') return;
        this._applyOnlineSnapshot(snap);
      });

      this.net.on('rematch_status', (msg) => {
        if (this.mode !== 'online' || this.onlineOpponentLeft) return;
        const otherWants = this.mySide === 'p1' ? msg.p2 : msg.p1;
        const iWant = this.mySide === 'p1' ? msg.p1 : msg.p2;
        if (otherWants && !iWant) {
          this.ui.onlineRematchStatus.textContent = '🔥 Đối thủ muốn tái đấu! Bấm Tái đấu ngay...';
        } else if (iWant && !otherWants) {
          this.ui.onlineRematchStatus.textContent = 'Đang chờ đối thủ bấm Tái đấu...';
        }
      });

      this.net.on('opponent_left', (msg) => {
        if (this.mode !== 'online') return;
        if (this.screen !== 'playing') {
          this._showOnlineError(msg.reason || 'Đối thủ đã rời phòng');
          return;
        }
        this.onlineOpponentLeft = true;
        this.onlineMatchEnded = true;
        this.phase = 'match_over';
        this.ui.resultTitle.textContent = 'CHIẾN THẮNG! 🏆';
        this.ui.resultTitle.style.color = '#3dff7d';
        this.ui.resultSub.textContent = (msg.reason || 'Đối thủ đã thoát') + ' • Bạn giành chiến thắng!';
        this.ui.onlineRematchStatus.textContent = 'Đối thủ không còn trong phòng.';
        this.ui.btnOnlineRematch.disabled = true;
        this._syncOverlays();
      });

      this.net.connect(this._getPlayerName());
    }

    _startOnlineMatch(msg) {
      this.mode = 'online';
      this.screen = 'playing';
      this.mySide = msg.yourSide || 'p1';
      if (msg.mapId) this.selectedMapId = msg.mapId;
      this.p1CharId = msg.p1.charId;
      this.aiCharId = msg.p2.charId;
      this.p1TeamIds = (Array.isArray(msg.p1.team) && msg.p1.team.length === 3)
        ? msg.p1.team.slice()
        : [msg.p1.charId, 'beluga', 'lizard'];
      this.aiTeamIds = (Array.isArray(msg.p2.team) && msg.p2.team.length === 3)
        ? msg.p2.team.slice()
        : [msg.p2.charId, 'carrot', 'stork'];
      this.onlineNames = { p1: msg.p1.name, p2: msg.p2.name };
      this.onlineMatchEnded = false;
      this.onlineOpponentLeft = false;
      this.paused = false;
      this.lastSentHeld = { left: false, right: false, block: false };
      this.heldHeartbeat = 0;
      this.projectiles.length = 0;
      this.vfx.reset();

      this._rebuildFighters();
      this.p1.targetX = this.p1.x;
      this.p1.targetY = this.p1.y;
      this.p1.targetVx = 0;
      this.p1.targetVy = 0;
      this.ai.targetX = this.ai.x;
      this.ai.targetY = this.ai.y;
      this.ai.targetVx = 0;
      this.ai.targetVy = 0;

      this.roundNumber = 1;
      this.p1Wins = 0;
      this.aiWins = 0;
      this.roundTimer = this.cfg.MATCH.ROUND_TIME;
      this.phase = 'intro';
      this.ui.btnOnlineRematch.disabled = false;
      this.ui.onlineRematchStatus.textContent = 'Cả 2 cùng bấm Tái đấu để đánh tiếp!';
      this._showBanner('HIỆP 1', '#ffe26a');
      this._syncOverlays();
      this._updateHUD();
    }

    _applyOnlineSnapshot(snap) {
      this.roundNumber = snap.round;
      this.roundTimer = snap.timer;
      this.p1Wins = snap.p1Wins;
      this.aiWins = snap.p2Wins;
      this.crowdExcite = Math.max(this.crowdExcite, snap.excite || 0);
      if ((snap.shake || 0) > this.shakeMag) this.shakeMag = snap.shake || 0;
      this.hitstopTimer = snap.hitstop || 0;

      if (snap.banner && snap.banner.text) {
        this._showBanner(snap.banner.text, snap.banner.color);
      } else {
        this._hideBanner();
      }

      // Sync 3v3 bench & active fighter swaps
      let swapped = false;
      if (typeof snap.p1Idx === 'number' && this.p1Team[snap.p1Idx]) {
        if (this.p1Idx !== snap.p1Idx) {
          this.p1Idx = snap.p1Idx;
          this.p1 = this.p1Team[this.p1Idx];
          if (snap.p1) { this.p1.x = snap.p1.x; this.p1.y = snap.p1.y; }
          swapped = true;
        }
      }
      if (typeof snap.p2Idx === 'number' && this.aiTeam[snap.p2Idx]) {
        if (this.aiIdx !== snap.p2Idx) {
          this.aiIdx = snap.p2Idx;
          this.ai = this.aiTeam[this.aiIdx];
          if (snap.p2) { this.ai.x = snap.p2.x; this.ai.y = snap.p2.y; }
          swapped = true;
        }
      }
      this.p1TagCd = snap.p1TagCd || 0;
      this.aiTagCd = snap.p2TagCd || 0;
      if (Array.isArray(snap.p1Team)) {
        snap.p1Team.forEach((m, i) => {
          if (this.p1Team[i]) {
            this.p1Team[i].hp = m.hp;
            this.p1Team[i].maxHp = m.maxHp;
          }
        });
      }
      if (Array.isArray(snap.p2Team)) {
        snap.p2Team.forEach((m, i) => {
          if (this.aiTeam[i]) {
            this.aiTeam[i].hp = m.hp;
            this.aiTeam[i].maxHp = m.maxHp;
          }
        });
      }
      if (swapped) this._syncActiveDock();

      const applyFighter = (f, s) => {
        if (!f || !s) return;
        const cd = s.cd || {};
        if (typeof f.targetX !== 'number' || Math.abs(s.x - f.x) > 180 || Math.abs(s.y - f.y) > 180) {
          f.x = s.x;
          f.y = s.y;
        }
        f.targetX = s.x;
        f.targetY = s.y;
        f.targetVx = s.vx || 0;
        f.targetVy = s.vy || 0;
        f.facing = s.facing;
        f.state = s.state;
        f.activeSkill = s.activeSkill || null;
        f.anim = s.anim;
        f.frame = s.frame;
        f.frameTimer = s.frameTimer || 0;
        f.hp = s.hp;
        f.displayHp = s.displayHp;
        f.energy = s.energy;
        f.cooldowns.punch = cd.punch || 0;
        f.cooldowns.kick = cd.kick || 0;
        f.cooldowns.skill1 = cd.skill1 || 0;
        f.cooldowns.skill2 = cd.skill2 || 0;
        f.cooldowns.skill3 = cd.skill3 || 0;
        f.cooldowns.skill4 = cd.skill4 || 0;
        f.dashCooldown = s.dashCd || 0;
        f.dashTimer = s.dashTimer || 0;
        f.dodgeCooldown = s.dodgeCd || 0;
        f.dodgeWindow = s.dodgeW || 0;
        f.slowTimer = s.slow || 0;
        f.silenceTimer = s.silence || 0;
        f.speedBuffTimer = s.spdBuff || 0;
        f.invulnTimer = s.invuln || 0;
        f.flashTimer = s.flash || 0;
        f.confuseTimer = s.confuse || 0;
        f.freezeTimer = s.freeze || 0;
        f.deathMarkTimer = s.deathMark || 0;
        f.weakenTimer = s.weaken || 0;
        f.weakenMult = (s.weaken || 0) > 0 ? 1.35 : 1.0;
        f.shieldHp = s.shield || 0;
        f.dotTimer = s.dot || 0;
        f.comboCount = s.combo || 0;
        f.comboTimer = s.comboT || 0;
        f.jComboStage = s.jStage || 0;
        f.jComboTimer = s.jTimer || 0;
        f.beamProgress = s.beam || 0;
        if (typeof s.skyX === 'number') f.skyDropX = s.skyX;
        f.skyDropProgress = s.skyP || 0;
      };

      applyFighter(this.p1, snap.p1);
      applyFighter(this.ai, snap.p2);
      this.projectiles = Array.isArray(snap.proj) ? snap.proj.map((p) => Object.assign({}, p)) : [];

      if (Array.isArray(snap.ev)) {
        for (let i = 0; i < snap.ev.length; i++) this._replayEvent(snap.ev[i]);
      }

      this.phase = snap.phase;
      if (snap.phase === 'match_over' && !this.onlineMatchEnded) {
        this.onlineMatchEnded = true;
        const iWon = snap.winnerSide === this.mySide;
        this.ui.resultTitle.textContent = iWon ? 'CHIẾN THẮNG! 🏆' : 'THẤT BẠI! 💀';
        this.ui.resultTitle.style.color = iWon ? '#3dff7d' : '#ff5b6b';
        this.ui.resultSub.textContent =
          this.onlineNames.p1 + ' vs ' + this.onlineNames.p2 + ' • Tỉ số: ' + this.p1Wins + ' - ' + this.aiWins;
        this.ui.btnOnlineRematch.disabled = false;
        this.ui.onlineRematchStatus.textContent = 'Cả 2 cùng bấm Tái đấu để đánh tiếp!';
        this._syncOverlays();
        this._updateHUD();
      }
    }

    _replayEvent(e) {
      if (!e || !e.length) return;
      const type = e[0];
      switch (type) {
        case 'ultFlash': this.vfx.triggerUltFlash(e[1], e[2]); break;
        case 'afterimage': {
          const sheet = e[1] === 'p2' ? this.ai.sheetCanvas : this.p1.sheetCanvas;
          const fr = { x: e[2], y: e[3], w: e[4], h: e[5], pivotX: e[6], pivotY: e[7] };
          this.vfx.spawnAfterimage(sheet, fr, e[8], e[9], e[10], e[11], e[12]);
          break;
        }
        case 'dashBurst': this.vfx.spawnDashBurst(e[1], e[2], e[3], e[4]); break;
        case 'doubleJump': this.vfx.spawnDoubleJumpRing(e[1], e[2], e[3]); break;
        case 'hitSpark': this.vfx.spawnHitSpark(e[1], e[2], e[3], e[4]); break;
        case 'blockSpark': this.vfx.spawnBlockSpark(e[1], e[2]); break;
        case 'waterBurst': this.vfx.spawnWaterBurst(e[1], e[2], e[3]); break;
        case 'hammerSlam': this.vfx.spawnHammerSlam(e[1], e[2], e[3]); break;
        case 'auraBurst': this.vfx.spawnAuraBurst(e[1], e[2], e[3]); break;
        case 'brickShatter': this.vfx.spawnBrickShatter(e[1], e[2]); break;
        case 'bulletImpact': this.vfx.spawnBulletImpact(e[1], e[2]); break;
        case 'buddhaImpact': this.vfx.spawnBuddhaImpact(e[1], e[2], e[3]); break;
        case 'okStampImpact': this.vfx.spawnOkStampImpact(e[1], e[2], e[3]); break;
        case 'dumbbellImpact': this.vfx.spawnDumbbellImpact(e[1], e[2]); break;
        case 'eggSplat': this.vfx.spawnEggSplat(e[1], e[2]); break;
        case 'featherBurst': this.vfx.spawnFeatherBurst(e[1], e[2], e[3]); break;
        case 'duckStampedeImpact': this.vfx.spawnDuckStampedeImpact(e[1], e[2], e[3]); break;
        case 'coffeeSplash': this.vfx.spawnCoffeeSplash(e[1], e[2]); break;
        case 'bsodImpact': this.vfx.spawnBsodImpact(e[1], e[2], e[3]); break;
        case 'carrotBurst': this.vfx.spawnCarrotBurst(e[1], e[2]); break;
        case 'carrotMeteorImpact': this.vfx.spawnCarrotMeteorImpact(e[1], e[2], e[3]); break;
        case 'tailTrapPop': this.vfx.spawnTailTrapPop(e[1], e[2]); break;
        case 'buttonMineBlast': this.vfx.spawnButtonMineBlast(e[1], e[2]); break;
        case 'lizardChaosBurst': this.vfx.spawnLizardChaosBurst(e[1], e[2], e[3]); break;
        case 'parryFlash': this.vfx.spawnParryFlash(e[1], e[2]); break;
        case 'portalBurst': this.vfx.spawnPortalBurst(e[1], e[2]); break;
        case 'energyDrain': this.vfx.spawnEnergyDrainFX(e[1], e[2], e[3], e[4]); break;
        case 'timeStopWave': this.vfx.spawnTimeStopWave(e[1], e[2]); break;
        case 'tornadoHit': if (this.vfx.spawnTornadoHit) this.vfx.spawnTornadoHit(e[1], e[2]); break;
        case 'deathMarkPop': if (this.vfx.spawnDeathMarkPop) this.vfx.spawnDeathMarkPop(e[1], e[2]); break;
        case 'soryeImpact': if (this.vfx.spawnSoryeImpact) this.vfx.spawnSoryeImpact(e[1], e[2], e[3]); break;
        case 'crossbarSpark': if (this.vfx.spawnCrossbarSpark) this.vfx.spawnCrossbarSpark(e[1], e[2]); break;
        case 'caveDirt': if (this.vfx.spawnCaveDirtBurst) this.vfx.spawnCaveDirtBurst(e[1], e[2]); break;
        case 'redCardFlash': if (this.vfx.spawnRedCardFlash) this.vfx.spawnRedCardFlash(e[1], e[2]); break;
        case 'goalCollapse': if (this.vfx.spawnGoalCollapseImpact) this.vfx.spawnGoalCollapseImpact(e[1], e[2], e[3]); break;
        case 'shieldPop': if (this.vfx.spawnShieldPop) this.vfx.spawnShieldPop(e[1], e[2]); break;
        case 'vortexHit': if (this.vfx.spawnVortexHit) this.vfx.spawnVortexHit(e[1], e[2]); break;
        case 'thornBleed': if (this.vfx.spawnThornBleed) this.vfx.spawnThornBleed(e[1], e[2]); break;
        case 'signStorm': if (this.vfx.spawnSignStormImpact) this.vfx.spawnSignStormImpact(e[1], e[2], e[3]); break;
        case 'perfectDodge': if (this.vfx.spawnPerfectDodgeFX) this.vfx.spawnPerfectDodgeFX(e[1], e[2]); break;
        case 'tagSwitch': if (this.vfx.spawnTagSwitchFX) this.vfx.spawnTagSwitchFX(e[1], e[2], e[3]); break;
        case 'guardBreak': if (this.vfx.spawnGuardBreakFX) this.vfx.spawnGuardBreakFX(e[1], e[2]); break;
        case 'text': this.vfx.spawnFloatingText(e[1], e[2], e[3], e[4], e[5]); break;
        case 'sfx': {
          const fn = e[1];
          if (typeof this.audio[fn] === 'function') {
            if (e.length > 2) this.audio[fn](e[2]);
            else this.audio[fn]();
          }
          break;
        }
      }
    }

    setMap(mapId, fromNetwork) {
      if (!this.maps || !this.maps.MAP[mapId]) return;
      this.selectedMapId = mapId;
      this._syncMapCardsUI();
      if (!fromNetwork && this.mode === 'online' && this.net && this.roomState) {
        this.net.selectMap(mapId);
      }
      if (this.simulator && this.simulator.syncMapTabs) {
        this.simulator.syncMapTabs();
      }
    }

    _buildMapCards() {
      const grid = this.ui.csMapGrid;
      if (!grid || !this.maps) return;
      grid.innerHTML = '';
      this.mapCards = {};

      this.maps.LIST.forEach(m => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cs-map-card';
        btn.style.setProperty('--map-accent', m.accent);
        btn.title = m.name + ' — ' + m.desc;

        const img = document.createElement('img');
        img.src = m.image;
        img.alt = m.name;

        const lbl = document.createElement('span');
        lbl.className = 'cs-map-label';
        lbl.textContent = m.icon + ' ' + m.name;

        btn.appendChild(img);
        btn.appendChild(lbl);
        btn.addEventListener('click', () => {
          this.audio.unlock();
          this.setMap(m.id, false);
        });
        grid.appendChild(btn);
        this.mapCards[m.id] = btn;
      });
      this._syncMapCardsUI();
    }

    _syncMapCardsUI() {
      Object.keys(this.mapCards).forEach(mid => {
        this.mapCards[mid].classList.toggle('selected', mid === this.selectedMapId);
      });
    }

    _loadAssets() {
      // Preload all arena maps
      if (this.maps) {
        this.maps.LIST.forEach(m => {
          const img = new Image();
          img.onload = () => { this.mapImages[m.id] = { img, loaded: true }; };
          img.onerror = () => { this.mapImages[m.id] = { img: null, loaded: false }; };
          img.src = m.image;
        });
      }

      // Only the default teams block startup; the other fighters stream in afterwards.
      // Every asset entry exists right away: canvas draws nothing for an image still loading.
      const list = this.chars.LIST;
      const firstIds = new Set(this.p1TeamIds.concat(this.aiTeamIds));
      const first = list.filter(def => firstIds.has(def.id));
      const rest = list.filter(def => !firstIds.has(def.id));
      let loaded = 0;
      let failed = false;

      const showError = (text) => {
        this.ui.errorBox.style.display = 'block';
        this.ui.errorBox.textContent = text;
      };

      const loadSheet = (def, onReady) => {
        const asset = this.assets[def.id];
        asset.img.onload = () => {
          asset.ready = true;
          this._onSheetReady(def.id);
          if (onReady) onReady();
        };
        asset.img.onerror = () => {
          showError('Không tải được ảnh spritesheet: ' + def.folder + asset.data.image);
          // Drawing a broken <img> throws, so swap in a blank canvas
          const broken = asset.img;
          asset.img = document.createElement('canvas');
          this.p1Team.concat(this.aiTeam).forEach(f => {
            if (f.sheetCanvas === broken) f.sheetCanvas = asset.img;
          });
        };
        asset.img.src = def.folder + asset.data.image;
      };

      list.forEach(def => {
        const data = def.getSheet();
        if (!data) {
          failed = true;
          showError('Không tìm thấy dữ liệu spritesheet cho nhân vật: ' + def.name);
          return;
        }
        this.assets[def.id] = { def: def, data: data, img: new Image(), ready: false, tinted: null };
      });
      if (failed) return;

      first.forEach(def => loadSheet(def, () => {
        loaded++;
        if (loaded < first.length) {
          if (this.ui.titleNetBadge) {
            this.ui.titleNetBadge.textContent = '⏳ Đang tải tướng ' + loaded + ' / ' + first.length + '...';
          }
          return;
        }
        this._buildRosterCards();
        this._buildMapCards();
        this._rebuildFighters();
        if (window.MemePK.SkillSimulator) {
          this.simulator = new window.MemePK.SkillSimulator(this);
        }
        this._syncCharSelectUI();
        this.phase = 'menu';
        this.screen = 'title';
        this._syncNetStatusUI();
        this._syncOverlays();
        this.lastFrameTime = performance.now();
        requestAnimationFrame(t => this._loop(t));
        rest.forEach(d => loadSheet(d));
      }));
    }

    _onSheetReady(charId) {
      const card = this.rosterCards[charId];
      if (card) card.drawThumb();
      // Mirror-match fighters built before the sheet arrived still need their tinted copy
      this.aiTeam.forEach(f => {
        if (f.isMirror && f.charDef.id === charId) f.sheetCanvas = this._getTintedSheet(this.assets[charId]);
      });
    }

    _getTintedSheet(asset) {
      if (!asset) return null;
      if (!asset.ready) return asset.img;
      if (!asset.tinted) asset.tinted = createTintedSheet(asset.img);
      return asset.tinted;
    }

    _rebuildFighters() {
      const isOnline = this.mode === 'online';
      const p1Tag = isOnline ? (this.mySide === 'p1' ? 'BẠN' : this.onlineNames.p1) : 'P1';
      const p2Tag = isOnline ? (this.mySide === 'p2' ? 'BẠN' : this.onlineNames.p2) : 'AI';
      const p1Ids = (Array.isArray(this.p1TeamIds) && this.p1TeamIds.length === 3) ? this.p1TeamIds : [this.p1CharId, 'beluga', 'lizard'];
      const p2Ids = (Array.isArray(this.aiTeamIds) && this.aiTeamIds.length === 3) ? this.aiTeamIds : [this.aiCharId, 'carrot', 'stork'];

      if (!this.assets[p1Ids[0]] || !this.assets[p2Ids[0]]) return;

      this.p1Team = p1Ids.map((cid) => {
        const asset = this.assets[cid] || this.assets[p1Ids[0]];
        const f = new window.MemePK.Fighter({
          id: 'p1',
          name: isOnline ? this.onlineNames.p1 : asset.def.name,
          isAI: false,
          tagLabel: p1Tag,
          charDef: asset.def,
          sheetData: asset.data,
          sheetCanvas: asset.img,
          accentColor: asset.def.accent,
          beamRgb: asset.def.beamRgb
        });
        f.resetForRound(this.cfg.MATCH.P1_SPAWN_X, 1);
        return f;
      });

      this.aiTeam = p2Ids.map((cid, idx) => {
        const asset = this.assets[cid] || this.assets[p2Ids[0]];
        const mirror = p1Ids[idx] === cid;
        const f = new window.MemePK.Fighter({
          id: 'ai',
          name: isOnline ? this.onlineNames.p2 : ((mirror ? 'Dark ' : '') + asset.def.name),
          isAI: !isOnline,
          tagLabel: p2Tag,
          charDef: asset.def,
          sheetData: asset.data,
          sheetCanvas: mirror ? this._getTintedSheet(asset) : asset.img,
          accentColor: mirror ? asset.def.rivalAccent : asset.def.accent,
          beamRgb: mirror ? asset.def.rivalBeamRgb : asset.def.beamRgb
        });
        f.isMirror = mirror;
        f.resetForRound(this.cfg.MATCH.AI_SPAWN_X, -1);
        return f;
      });

      this.p1Idx = 0;
      this.aiIdx = 0;
      this.p1TagCd = 0;
      this.aiTagCd = 0;
      this.p1 = this.p1Team[0];
      this.ai = this.aiTeam[0];
      this.p1CharId = p1Ids[0];
      this.aiCharId = p2Ids[0];
      this._syncActiveDock();
    }

    _syncActiveDock() {
      if (!this.p1 || !this.ai) return;
      const isOnline = this.mode === 'online';
      const p1Def = this.p1.charDef;
      const aiDef = this.ai.charDef;
      const mirror = p1Def.id === aiDef.id;

      if (isOnline) {
        this.ui.p1NameText.textContent = p1Def.icon + ' ' + this.onlineNames.p1.toUpperCase() + (this.mySide === 'p1' ? ' (BẠN)' : '');
        this.ui.aiNameText.textContent = aiDef.icon + ' ' + this.onlineNames.p2.toUpperCase() + (this.mySide === 'p2' ? ' (BẠN)' : '');
      } else {
        this.ui.p1NameText.textContent = p1Def.icon + ' ' + p1Def.name.toUpperCase() + ' (BẠN)';
        this.ui.aiNameText.textContent = aiDef.icon + ' ' + (mirror ? 'DARK ' : '') + aiDef.name.toUpperCase() + ' (AI)';
      }
      this.ui.p1NameText.style.color = this.p1.accentColor;
      this.ui.aiNameText.style.color = this.ai.accentColor;

      const lf = this._getLocalFighter();
      const localDef = lf.charDef;
      const lbls = localDef.labels || {};
      const icons = localDef.icons || { punch: '👊', skill1: '🏏', skill2: '⚡', skill3: '🔥', skill4: '💥' };
      const skillEntries = localDef.skillList || [];
      const skillIconLib = window.MemePK.SkillIcons;
      ['punch', 'skill1', 'skill2', 'skill3', 'skill4'].forEach(k => {
        const ui = this.ui.skillButtons[k];
        if (!ui) return;
        if (ui.iconEl) {
          if (skillIconLib) {
            ui.iconEl.innerHTML = skillIconLib.get(localDef.id, k);
            ui.iconEl.dataset.iconKey = localDef.id + ':' + k;
          } else {
            ui.iconEl.textContent = icons[k] || '⚡';
          }
        }
        const meta = skillEntries.find(s => s.skillKey === k);
        if (ui.tipEl) {
          const skDef = lf.getSkillDef(k);
          ui.tipEl.textContent = (lbls[k] || k) + (skDef ? ' • ' + skDef.damage + ' dmg' + (skDef.cost > 0 ? ' • ' + skDef.cost + ' Nộ' : '') : '') + (meta ? ' (' + meta.range + ')' : '');
        }
      });
    }

    _tryTagSwitch(side, targetIdx, forced) {
      const team = side === 'p1' ? this.p1Team : this.aiTeam;
      const curIdx = side === 'p1' ? this.p1Idx : this.aiIdx;
      const curCd = side === 'p1' ? this.p1TagCd : this.aiTagCd;
      const curF = team[curIdx];
      if (!team.length || (!forced && curCd > 0)) return false;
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
        this.aiIdx = nextIdx;
        this.ai = nextF;
        this.aiTagCd = this.cfg.TAG.COOLDOWN;
      }

      if (this.vfx.spawnTagSwitchFX) this.vfx.spawnTagSwitchFX(nextF.x, nextF.y, nextF.accentColor);
      this.vfx.spawnFloatingText(nextF.x, nextF.y - 190, 'ĐỔI: ' + nextF.charDef.name.toUpperCase() + '!', nextF.accentColor, 1.15);
      if (this.audio.playTagSwitch) this.audio.playTagSwitch();
      this._syncActiveDock();
      return true;
    }

    _hasAliveTeammate(side) {
      const team = side === 'p1' ? this.p1Team : this.aiTeam;
      return team.some(f => f.hp > 0);
    }

    _renderBench() {
      const renderSide = (el, team, activeIdx, side, clickable) => {
        if (!el || !team || !team.length) return;
        const sig = team.map((f, i) => f.charDef.id + ':' + Math.ceil(f.hp) + ':' + (i === activeIdx ? 1 : 0)).join('|') + ':' + (clickable ? 1 : 0);
        if (el.dataset.sig === sig) return;
        el.dataset.sig = sig;
        el.innerHTML = '';
        team.forEach((f, i) => {
          const pill = document.createElement('button');
          pill.type = 'button';
          const isKo = f.hp <= 0;
          const isActive = i === activeIdx;
          pill.className = 'bench-pill' + (isActive ? ' active' : '') + (isKo ? ' ko' : '') + (clickable && !isActive && !isKo ? ' clickable' : '');
          const pct = Math.max(0, Math.min(100, (f.hp / Math.max(1, f.maxHp)) * 100));
          pill.innerHTML = '<span>' + f.charDef.icon + '</span><span>' + (i + 1) + '</span>'
            + '<span class="bench-hp-bar" style="width:' + pct.toFixed(1) + '%;"></span>';
          pill.title = f.charDef.name + ' (' + Math.ceil(f.hp) + '/' + f.maxHp + ' HP)';
          if (clickable && !isActive && !isKo) {
            pill.addEventListener('click', () => {
              this.audio.unlock();
              if (this.phase !== 'fighting' || this.paused) return;
              if (this.mode === 'online') this.net.sendInput({ tag: i });
              else this.queuedTag = i;
            });
          }
          el.appendChild(pill);
        });
      };

      const isOnline = this.mode === 'online';
      renderSide(this.ui.p1Bench, this.p1Team, this.p1Idx, 'p1', !isOnline || this.mySide === 'p1');
      renderSide(this.ui.aiBench, this.aiTeam, this.aiIdx, 'ai', isOnline && this.mySide === 'p2');
    }

    togglePause() {
      if (this.mode === 'online' || this.screen !== 'playing') return;
      if (this.phase !== 'fighting' && this.phase !== 'intro') return;
      this.paused = !this.paused;
      this._syncOverlays();
    }

    startNewMatch() {
      this.screen = 'playing';
      this._rebuildFighters();
      this.roundNumber = 1;
      this.p1Wins = 0;
      this.aiWins = 0;
      this.paused = false;
      this.startRound();
    }

    startRound() {
      this.vfx.reset();
      this.projectiles.length = 0;
      this.aiBrain.setDifficulty(this.difficulty);
      this.aiBrain.reset();
      this.p1Team.forEach(f => f.resetForRound(this.cfg.MATCH.P1_SPAWN_X, 1));
      this.aiTeam.forEach(f => f.resetForRound(this.cfg.MATCH.AI_SPAWN_X, -1));
      this.p1Idx = 0;
      this.aiIdx = 0;
      this.p1TagCd = 0;
      this.aiTagCd = 0;
      this.p1 = this.p1Team[0];
      this.ai = this.aiTeam[0];
      this._syncActiveDock();

      this.roundTimer = this.cfg.MATCH.ROUND_TIME;
      this.hitstopTimer = 0;
      this.shakeMag = 0;
      this.queuedJump = false;
      this.queuedJ = false;
      this.queuedSkill = null;
      this.queuedSkillDir = 0;
      this.queuedDash = false;
      this.queuedDodge = false;
      this.queuedTag = null;
      this.phase = 'intro';
      this.phaseTimer = this.cfg.MATCH.INTRO_DURATION;
      this.audio.playRoundStart();
      this._showBanner('HIỆP ' + this.roundNumber, '#ffe26a');
      this._syncOverlays();
      this._updateHUD();
    }

    _showBanner(text, color) {
      this.ui.centerBanner.textContent = text;
      this.ui.centerBanner.style.color = color || '#ffffff';
      this.ui.centerBanner.classList.add('show');
    }

    _hideBanner() {
      this.ui.centerBanner.classList.remove('show');
    }

    _getPlayerInput() {
      const inp = {
        left: this.keys.has('a') || this.keys.has('arrowleft'),
        right: this.keys.has('d') || this.keys.has('arrowright'),
        jumpPressed: this.queuedJump,
        block: this.keys.has('s') || this.keys.has('arrowdown'),
        dash: this.queuedDash,
        dodge: this.queuedDodge,
        tag: this.queuedTag,
        jCombo: this.queuedJ,
        skill: this.queuedSkill,
        skillDir: this.queuedSkillDir
      };
      this.queuedJump = false;
      this.queuedJ = false;
      this.queuedSkill = null;
      this.queuedSkillDir = 0;
      this.queuedDash = false;
      this.queuedDodge = false;
      this.queuedTag = null;
      return inp;
    }

    _resolvePushbox() {
      if (this.p1.dashTimer > 0 || this.ai.dashTimer > 0) return;
      const p1Def = this.p1.state === 'skill' && this.p1.activeSkill ? this.p1.getSkillDef(this.p1.activeSkill) : null;
      const aiDef = this.ai.state === 'skill' && this.ai.activeSkill ? this.ai.getSkillDef(this.ai.activeSkill) : null;
      if ((p1Def && p1Def.passThrough) || (aiDef && aiDef.passThrough)) return;
      const minSep = this.cfg.ARENA.MIN_SEPARATION;
      const dx = this.ai.x - this.p1.x;
      const absDx = Math.abs(dx);
      const yDiff = Math.abs(this.ai.y - this.p1.y);
      if (absDx < minSep && yDiff < 110) {
        const push = (minSep - absDx) * 0.5;
        const dir = dx >= 0 ? 1 : -1;
        this.p1.x -= dir * push;
        this.ai.x += dir * push;
        this.p1._clampWalls();
        this.ai._clampWalls();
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

    _endRound(winnerId, reasonText) {
      if (this.phase === 'round_over' || this.phase === 'match_over') return;
      if (winnerId === 'p1') this.p1Wins++;
      else if (winnerId === 'ai') this.aiWins++;

      this.phase = 'round_over';
      this.phaseTimer = this.cfg.MATCH.ROUND_OVER_DURATION;
      this.crowdExcite = 1.0;
      this.audio.playKO();
      this._showBanner(reasonText, '#ff4d6d');
      this._updateHUD();
    }

    _loop(now) {
      const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
      this.lastFrameTime = now;

      if (this.simulator && this.simulator.isOpen()) {
        this.simulator.update(dt);
        this.simulator.render();
      } else {
        if (!this.paused) this._update(dt);
        this._updateAndDrawCharPreview(dt);
        this._render();
      }

      requestAnimationFrame(t => this._loop(t));
    }

    _syncOnlineHeld(force) {
      if (!this.net || !this.net.connected) return;
      const left = this.keys.has('a') || this.keys.has('arrowleft');
      const right = this.keys.has('d') || this.keys.has('arrowright');
      const block = this.keys.has('s') || this.keys.has('arrowdown');
      if (force || left !== this.lastSentHeld.left || right !== this.lastSentHeld.right || block !== this.lastSentHeld.block) {
        this.lastSentHeld = { left, right, block };
        this.heldHeartbeat = 0;
        this.net.sendInput({ left, right, block });
      }
    }

    _update(dt) {
      this.elapsed += dt;
      this.crowdExcite = Math.max(0, this.crowdExcite - dt * 0.65);
      if (this.shakeMag > 0) this.shakeMag = Math.max(0, this.shakeMag - dt * 36);
      if (this.mapFX) this.mapFX.update(dt, this.selectedMapId, this.crowdExcite);

      // Always keep online movement keys synced even during hitstop!
      if (this.mode === 'online' && this.screen === 'playing' && this.phase === 'fighting') {
        this.heldHeartbeat += dt;
        this._syncOnlineHeld(this.heldHeartbeat >= 0.12);
      }

      if (this.hitstopTimer > 0) {
        this.hitstopTimer -= dt;
        this.vfx.update(dt * 0.25);
        return;
      }

      this.vfx.update(dt);
      const emptyInput = { left: false, right: false, jumpPressed: false, block: false, dash: false, jCombo: false, skill: null, skillDir: 0 };

      if (this.mode === 'online' && this.screen === 'playing') {
        const alpha = 1 - Math.exp(-24 * dt);
        const lb = this.cfg.ARENA.LEFT_BOUND;
        const rb = this.cfg.ARENA.RIGHT_BOUND;
        const groundY = this.cfg.ARENA.GROUND_Y;
        const smoothFighter = (f) => {
          if (!f || typeof f.targetX !== 'number') return;
          if (this.hitstopTimer <= 0 && (f.state === 'walk' || f.state === 'jump' || f.state === 'hurt' || f.dashTimer > 0)) {
            f.targetX = Math.max(lb, Math.min(rb, f.targetX + (f.targetVx || 0) * dt));
            f.targetY = Math.min(groundY, f.targetY + (f.targetVy || 0) * dt);
          }
          const dx = f.targetX - f.x;
          const dy = f.targetY - f.y;
          f.x = Math.abs(dx) < 0.8 ? f.targetX : (f.x + dx * alpha);
          f.y = Math.abs(dy) < 0.8 ? f.targetY : (f.y + dy * alpha);

          // Advance idle/walk loop locally between 30Hz snapshots for smooth 60fps animation
          if ((f.state === 'idle' || f.state === 'walk') && f.sheetData && f.sheetData.animations[f.anim]) {
            const animMeta = f.sheetData.animations[f.anim];
            const fps = f.state === 'idle' ? 8 : 11;
            const frameDur = 1 / fps;
            f.frameTimer = (f.frameTimer || 0) + dt;
            while (f.frameTimer >= frameDur) {
              f.frameTimer -= frameDur;
              f.frame = (f.frame + 1) % animMeta.frameCount;
            }
          }
        };
        smoothFighter(this.p1);
        smoothFighter(this.ai);
        for (let i = 0; i < this.projectiles.length; i++) {
          const p = this.projectiles[i];
          if (p.isTrap && p.armed) continue;
          p.x += p.vx * dt;
          if (p.gravity > 0) {
            p.vy = (p.vy || 0) + p.gravity * dt;
            p.y += p.vy * dt;
          }
          p.rot += (p.vx >= 0 ? 1 : -1) * 14 * dt;
        }
        this._updateHUD();
        return;
      }

      if (this.screen !== 'playing') {
        if (this.p1 && this.ai) {
          this.p1.update(dt, emptyInput, this.ai, this.vfx, this.audio, false);
          this.ai.update(dt, emptyInput, this.p1, this.vfx, this.audio, false);
        }
        return;
      }

      if (this.phase === 'intro') {
        this.phaseTimer -= dt;
        this.p1.update(dt, emptyInput, this.ai, this.vfx, this.audio, false);
        this.ai.update(dt, emptyInput, this.p1, this.vfx, this.audio, false);
        if (this.phaseTimer <= 0.72) this._showBanner('CHIẾN!', '#3dff7d');
        if (this.phaseTimer <= 0) {
          this.phase = 'fighting';
          this._hideBanner();
        }
        this._updateHUD();
        return;
      }

      if (this.phase === 'fighting') {
        this.roundTimer = Math.max(0, this.roundTimer - dt);
        if (this.p1TagCd > 0) this.p1TagCd = Math.max(0, this.p1TagCd - dt);
        if (this.aiTagCd > 0) this.aiTagCd = Math.max(0, this.aiTagCd - dt);
        const p1Inp = this._getPlayerInput();
        const aiInp = this.aiBrain.getInput(dt, this.ai, this.p1);

        if (p1Inp.tag !== null && p1Inp.tag !== undefined) this._tryTagSwitch('p1', p1Inp.tag, false);
        if (this.ai.hp < this.ai.maxHp * 0.32 && this.aiTagCd <= 0 && this.ai.state !== 'ko' && Math.random() < dt * 0.45) {
          this._tryTagSwitch('ai', -1, false);
        }

        this.p1.update(dt, p1Inp, this.ai, this.vfx, this.audio, false);
        this.ai.update(dt, aiInp, this.p1, this.vfx, this.audio, false);

        if (this.p1.pendingShake > 0) { this.shakeMag = Math.max(this.shakeMag, this.p1.pendingShake); this.p1.pendingShake = 0; }
        if (this.ai.pendingShake > 0) { this.shakeMag = Math.max(this.shakeMag, this.ai.pendingShake); this.ai.pendingShake = 0; }

        if (this.p1.pendingDeathMarkKO) {
          this.p1.pendingDeathMarkKO = false;
          if (this._hasAliveTeammate('p1')) this._tryTagSwitch('p1', -1, true);
          else this._endRound('ai', 'K.O.!');
        }
        if (this.phase === 'fighting' && this.ai.pendingDeathMarkKO) {
          this.ai.pendingDeathMarkKO = false;
          if (this._hasAliveTeammate('ai')) this._tryTagSwitch('ai', -1, true);
          else this._endRound('p1', 'K.O.!');
        }
        if (this.phase === 'fighting' && this.p1.pendingDotKO) {
          this.p1.pendingDotKO = false;
          if (this._hasAliveTeammate('p1')) this._tryTagSwitch('p1', -1, true);
          else this._endRound('ai', 'K.O.!');
        }
        if (this.phase === 'fighting' && this.ai.pendingDotKO) {
          this.ai.pendingDotKO = false;
          if (this._hasAliveTeammate('ai')) this._tryTagSwitch('ai', -1, true);
          else this._endRound('p1', 'K.O.!');
        }

        this._resolvePushbox();
        this._pullPendingProjectile(this.p1);
        this._pullPendingProjectile(this.ai);
        this._updateProjectiles(dt);
        this._resolveAttack(this.p1, this.ai);
        if (this.phase === 'fighting') this._resolveAttack(this.ai, this.p1);

        if (this.phase === 'fighting' && this.roundTimer <= 0) {
          const p1Tot = this.p1Team.reduce((a, f) => a + Math.max(0, f.hp), 0);
          const aiTot = this.aiTeam.reduce((a, f) => a + Math.max(0, f.hp), 0);
          this._endRound(p1Tot >= aiTot ? 'p1' : 'ai', 'HẾT GIỜ!');
        }
        this._updateHUD();
        return;
      }

      if (this.phase === 'round_over') {
        this.phaseTimer -= dt;
        this.p1.update(dt, emptyInput, this.ai, this.vfx, this.audio, false);
        this.ai.update(dt, emptyInput, this.p1, this.vfx, this.audio, false);
        this._updateHUD();

        if (this.phaseTimer <= 0) {
          if (this.p1Wins >= this.cfg.MATCH.ROUNDS_TO_WIN || this.aiWins >= this.cfg.MATCH.ROUNDS_TO_WIN) {
            this.phase = 'match_over';
            const playerWon = this.p1Wins >= this.cfg.MATCH.ROUNDS_TO_WIN;
            this.ui.resultTitle.textContent = playerWon ? 'CHIẾN THẮNG! 🏆' : 'THẤT BẠI! 💀';
            this.ui.resultTitle.style.color = playerWon ? '#3dff7d' : '#ff5b6b';
            this.ui.resultSub.textContent =
              this.p1.name + ' vs ' + this.ai.name + ' • Tỉ số: ' + this.p1Wins + ' - ' + this.aiWins + ' • AI: ' + this.cfg.AI_PRESETS[this.difficulty].label;
            this._syncOverlays();
          } else {
            this.roundNumber++;
            this.startRound();
          }
        }
        return;
      }

      if (this.phase === 'match_over') {
        this.p1.update(dt, emptyInput, this.ai, this.vfx, this.audio, false);
        this.ai.update(dt, emptyInput, this.p1, this.vfx, this.audio, false);
      }
    }

    _updateHUD() {
      const p1MaxHp = this.p1.maxHp || this.cfg.FIGHTER.MAX_HP;
      const aiMaxHp = this.ai.maxHp || this.cfg.FIGHTER.MAX_HP;
      const maxEn = this.cfg.FIGHTER.MAX_ENERGY;

      this.ui.p1HpFill.style.width = Math.max(0, (this.p1.hp / p1MaxHp) * 100) + '%';
      this.ui.p1HpTrail.style.width = Math.max(0, (this.p1.displayHp / p1MaxHp) * 100) + '%';
      this.ui.p1HpText.textContent = Math.ceil(this.p1.hp) + ' / ' + p1MaxHp;

      this.ui.aiHpFill.style.width = Math.max(0, (this.ai.hp / aiMaxHp) * 100) + '%';
      this.ui.aiHpTrail.style.width = Math.max(0, (this.ai.displayHp / aiMaxHp) * 100) + '%';
      this.ui.aiHpText.textContent = Math.ceil(this.ai.hp) + ' / ' + aiMaxHp;

      this.ui.p1EnergyFill.style.width = Math.max(0, (this.p1.energy / maxEn) * 100) + '%';
      this.ui.p1EnergyFill.classList.toggle('ult-ready', this.p1.energy >= 75);
      this.ui.p1EnergyText.textContent = Math.floor(this.p1.energy) + '%';

      this.ui.aiEnergyFill.style.width = Math.max(0, (this.ai.energy / maxEn) * 100) + '%';
      this.ui.aiEnergyFill.classList.toggle('ult-ready', this.ai.energy >= 75);
      this.ui.aiEnergyText.textContent = Math.floor(this.ai.energy) + '%';

      this.ui.timerNum.textContent = String(Math.ceil(this.roundTimer)).padStart(2, '0');
      this.ui.roundLabel.textContent = 'HIỆP ' + this.roundNumber;

      this._renderDots(this.ui.p1WinsDots, this.p1Wins, 'win-p1');
      this._renderDots(this.ui.aiWinsDots, this.aiWins, 'win-ai');
      this._renderBench();

      if (this.p1.comboCount >= 2 && this.p1.comboTimer > 0) {
        this.ui.p1Combo.textContent = this.p1.comboCount + ' HIT COMBO!';
        this.ui.p1Combo.classList.add('show');
      } else this.ui.p1Combo.classList.remove('show');

      if (this.ai.comboCount >= 2 && this.ai.comboTimer > 0) {
        this.ui.aiCombo.textContent = this.ai.comboCount + ' HIT COMBO!';
        this.ui.aiCombo.classList.add('show');
      } else this.ui.aiCombo.classList.remove('show');

      const lf = this._getLocalFighter();
      const canCancelK = lf.state === 'skill' && (lf.activeSkill === 'punch' || lf.activeSkill === 'kick') && lf.frame >= 2 && lf.cooldowns.skill1 <= 0;
      const jKickPrimed = (lf.jComboStage === 1 && lf.jComboTimer > 0 && lf.cooldowns.kick <= 0)
        || (lf.state === 'skill' && lf.activeSkill === 'punch');
      const lfIcons = (lf.charDef && lf.charDef.icons) || {};
      if (this.ui.skillButtons.punch && this.ui.skillButtons.punch.iconEl) {
        const iconEl = this.ui.skillButtons.punch.iconEl;
        const skillIconLib = window.MemePK.SkillIcons;
        const wantKey = jKickPrimed ? 'util:kick' : (lf.charDef.id + ':punch');
        if (iconEl.dataset.iconKey !== wantKey) {
          iconEl.dataset.iconKey = wantKey;
          if (skillIconLib) {
            iconEl.innerHTML = jKickPrimed ? skillIconLib.getUtility('kick') : skillIconLib.get(lf.charDef.id, 'punch');
          } else {
            iconEl.textContent = jKickPrimed ? '🦵' : (lfIcons.punch || '👊');
          }
        }
      }

      if (this.ui.dockEnergyFill && this.ui.dockEnergyText) {
        const enPct = Math.max(0, Math.min(100, (lf.energy / maxEn) * 100));
        this.ui.dockEnergyFill.style.width = enPct + '%';
        this.ui.dockEnergyFill.classList.toggle('ult-ready', lf.energy >= 75);
        this.ui.dockEnergyText.textContent = Math.floor(lf.energy) + ' / ' + maxEn + ' NỘ';
      }

      ['punch', 'skill1', 'skill2', 'skill3', 'skill4'].forEach(k => {
        const def = lf.getSkillDef(k);
        const ui = this.ui.skillButtons[k];
        if (!ui || !def) return;
        const cd = lf.cooldowns[k];
        const noEnergy = lf.energy < def.cost;
        const isSilenced = lf.silenceTimer > 0 && (k === 'skill2' || k === 'skill3' || k === 'skill4');
        ui.btn.classList.toggle('on-cd', cd > 0 && !(k === 'punch' && jKickPrimed));
        ui.btn.classList.toggle('oom', (noEnergy || isSilenced) && cd <= 0);
        ui.btn.classList.toggle('combo-ready', (k === 'skill1' && canCancelK) || (k === 'punch' && jKickPrimed));
        ui.btn.classList.toggle('ready-ult', def.isUltimate && cd <= 0 && !noEnergy && !isSilenced);
        if (cd > 0) {
          const deg = Math.min(360, (cd / def.cooldown) * 360);
          ui.cdSweep.style.setProperty('--cd-deg', deg.toFixed(1) + 'deg');
          ui.cdText.textContent = cd >= 1 ? Math.ceil(cd) : cd.toFixed(1);
        } else if (isSilenced) {
          ui.cdSweep.style.setProperty('--cd-deg', '360deg');
          ui.cdText.textContent = '🔇';
        } else {
          ui.cdSweep.style.setProperty('--cd-deg', '0deg');
          ui.cdText.textContent = '';
        }
      });

      const dcd = lf.dashCooldown;
      this.ui.dashButton.btn.classList.toggle('on-cd', dcd > 0);
      if (dcd > 0) {
        const deg = Math.min(360, (dcd / this.cfg.DASH.COOLDOWN) * 360);
        this.ui.dashButton.cdSweep.style.setProperty('--cd-deg', deg.toFixed(1) + 'deg');
        this.ui.dashButton.cdText.textContent = dcd >= 1 ? Math.ceil(dcd) : dcd.toFixed(1);
      } else {
        this.ui.dashButton.cdSweep.style.setProperty('--cd-deg', '0deg');
        this.ui.dashButton.cdText.textContent = '';
      }

      if (this.ui.dodgeButton) {
        const qcd = lf.dodgeCooldown || 0;
        this.ui.dodgeButton.btn.classList.toggle('on-cd', qcd > 0);
        this.ui.dodgeButton.btn.classList.toggle('combo-ready', (lf.dodgeWindow || 0) > 0);
        if (qcd > 0) {
          const deg = Math.min(360, (qcd / this.cfg.DODGE.COOLDOWN) * 360);
          this.ui.dodgeButton.cdSweep.style.setProperty('--cd-deg', deg.toFixed(1) + 'deg');
          this.ui.dodgeButton.cdText.textContent = qcd >= 1 ? Math.ceil(qcd) : qcd.toFixed(1);
        } else {
          this.ui.dodgeButton.cdSweep.style.setProperty('--cd-deg', '0deg');
          this.ui.dodgeButton.cdText.textContent = '';
        }
      }

      if (this.ui.tagButton) {
        const isP2 = this.mode === 'online' && this.mySide === 'p2';
        const tcd = isP2 ? (this.aiTagCd || 0) : (this.p1TagCd || 0);
        this.ui.tagButton.btn.classList.toggle('on-cd', tcd > 0);
        if (tcd > 0) {
          const deg = Math.min(360, (tcd / this.cfg.TAG.COOLDOWN) * 360);
          this.ui.tagButton.cdSweep.style.setProperty('--cd-deg', deg.toFixed(1) + 'deg');
          this.ui.tagButton.cdText.textContent = tcd >= 1 ? Math.ceil(tcd) : tcd.toFixed(1);
        } else {
          this.ui.tagButton.cdSweep.style.setProperty('--cd-deg', '0deg');
          this.ui.tagButton.cdText.textContent = '';
        }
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

        const attacker = p.ownerId === 'p1' ? this.p1 : this.ai;
        const defender = p.ownerId === 'p1' ? this.ai : this.p1;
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
            if (this.audio.playReflect) this.audio.playReflect();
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

    _renderDots(el, wins, cls) {
      el.querySelectorAll('.dot').forEach((d, i) => d.classList.toggle(cls, i < wins));
    }

    _drawArena(ctx) {
      const W = this.cfg.ARENA.WIDTH;
      const H = this.cfg.ARENA.HEIGHT;
      const groundY = this.cfg.ARENA.GROUND_Y;
      const entry = this.mapImages[this.selectedMapId] || this.mapImages.colosseum;

      if (entry && entry.loaded && entry.img) {
        ctx.drawImage(entry.img, 0, 0, W, H);

        // Animated ambient effects tailored to each map
        if (this.mapFX) {
          this.mapFX.draw(ctx, this.selectedMapId, this.elapsed, this.crowdExcite);
        }

        // Subtle dynamic crowd flash on big hits
        if (this.crowdExcite > 0.08) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = 'rgba(255, 224, 120, ' + (this.crowdExcite * 0.1).toFixed(3) + ')';
          ctx.fillRect(0, 0, W, H);
          ctx.restore();
        }

        // Gentle ground vignette so fighters & VFX pop cleanly over any map
        const floorShade = ctx.createLinearGradient(0, groundY - 90, 0, H);
        floorShade.addColorStop(0, 'rgba(10, 12, 24, 0)');
        floorShade.addColorStop(0.65, 'rgba(10, 12, 24, 0.22)');
        floorShade.addColorStop(1, 'rgba(8, 10, 20, 0.42)');
        ctx.fillStyle = floorShade;
        ctx.fillRect(0, groundY - 90, W, H - (groundY - 90));
        return;
      }

      // Fallback procedural twilight colosseum
      const sky = ctx.createLinearGradient(0, 0, 0, groundY - 40);
      sky.addColorStop(0, '#0d1022');
      sky.addColorStop(1, '#5d3247');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);
    }

    _render() {
      const ctx = this.ctx;
      const vt = this.viewTransform;
      if (!vt) {
        this._resizeCanvas();
      }
      const t = this.viewTransform;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, t.pw, t.ph);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      let sx = 0;
      let sy = 0;
      if (this.shakeMag > 0.2) {
        sx = (Math.random() - 0.5) * this.shakeMag * 2;
        sy = (Math.random() - 0.5) * this.shakeMag * 2;
      }

      // 1. Background cover transform (edge-to-edge 2K sharp, anchored at bottom)
      ctx.save();
      ctx.setTransform(t.bgScale, 0, 0, t.bgScale, t.bgOffX + sx * t.bgScale, t.bgOffY + sy * t.bgScale);
      this._drawArena(ctx);
      ctx.restore();

      // 2. World contain transform (crisp native scale, never over-zoomed or clipped)
      ctx.save();
      ctx.setTransform(t.worldScale, 0, 0, t.worldScale, t.worldOffX + sx * t.worldScale, t.worldOffY + sy * t.worldScale);
      this.vfx.drawBack(ctx);
      this.vfx.drawAfterimages(ctx);

      const drawFighters = this.p1 && this.ai && (this.screen === 'playing' || this.screen === 'title');
      if (drawFighters) {
        if (this.p1.state === 'skill') {
          this.ai.draw(ctx, false);
          this.p1.draw(ctx, false);
        } else {
          this.p1.draw(ctx, false);
          this.ai.draw(ctx, false);
        }
        this.vfx.drawProjectiles(ctx, this.projectiles);
        this.vfx.drawSkill4FX(ctx, this.p1, this.cfg.SKILLS.skill4);
        this.vfx.drawSkill4FX(ctx, this.ai, this.cfg.SKILLS.skill4);
        this.vfx.drawSkyDropFX(ctx, this.p1);
        this.vfx.drawSkyDropFX(ctx, this.ai);
        this.vfx.drawOkStampFX(ctx, this.p1);
        this.vfx.drawOkStampFX(ctx, this.ai);
        this.vfx.drawSeriousPunchFX(ctx, this.p1);
        this.vfx.drawSeriousPunchFX(ctx, this.ai);
        this.vfx.drawDuckStampedeFX(ctx, this.p1);
        this.vfx.drawDuckStampedeFX(ctx, this.ai);
        if (this.vfx.drawBlizzardFX) {
          this.vfx.drawBlizzardFX(ctx, this.p1);
          this.vfx.drawBlizzardFX(ctx, this.ai);
        }
        if (this.vfx.drawDuckMarchFX) {
          this.vfx.drawDuckMarchFX(ctx, this.p1);
          this.vfx.drawDuckMarchFX(ctx, this.ai);
        }
        this.vfx.drawBsodFX(ctx, this.p1);
        this.vfx.drawBsodFX(ctx, this.ai);
        this.vfx.drawCarrotMeteorFX(ctx, this.p1);
        this.vfx.drawCarrotMeteorFX(ctx, this.ai);
        if (this.vfx.drawSoryeGeTonFX) {
          this.vfx.drawSoryeGeTonFX(ctx, this.p1);
          this.vfx.drawSoryeGeTonFX(ctx, this.ai);
        }
        if (this.vfx.drawGoalRainFX) {
          this.vfx.drawGoalRainFX(ctx, this.p1);
          this.vfx.drawGoalRainFX(ctx, this.ai);
        }
        if (this.vfx.drawSignStormFX) {
          this.vfx.drawSignStormFX(ctx, this.p1);
          this.vfx.drawSignStormFX(ctx, this.ai);
        }
        this.vfx.drawTongueHookFX(ctx, this.p1);
        this.vfx.drawTongueHookFX(ctx, this.ai);
        this.vfx.drawLizardSpamFX(ctx, this.p1);
        this.vfx.drawLizardSpamFX(ctx, this.ai);
        this.vfx.drawTimeStopOverlay(ctx, this.p1, this.ai);
      }

      this.vfx.drawFront(ctx);
      ctx.restore();
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    window.MemePK.Game = new MemePKGame();
  });
})();
