(function () {
  window.MemePK = window.MemePK || {};

  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.noiseBuffer = null;
    }

    unlock() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(function () {});
        }
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
        this.noiseBuffer = this._createNoiseBuffer();
      } catch (e) {
        this.ctx = null;
      }
    }

    _createNoiseBuffer() {
      if (!this.ctx) return null;
      const len = this.ctx.sampleRate * 1.0;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buf;
    }

    _ready() {
      if (this.muted) return false;
      if (!this.ctx) this.unlock();
      return !!(this.ctx && this.ctx.state === 'running');
    }

    toggleMute() {
      this.muted = !this.muted;
      if (this.muted && window.speechSynthesis) window.speechSynthesis.cancel();
      return this.muted;
    }

    isMuted() {
      return this.muted;
    }

    _tone(type, fStart, fEnd, dur, vol, delay) {
      if (!this._ready()) return;
      const now = this.ctx.currentTime + (delay || 0);
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(fStart, now);
      if (fEnd !== fStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, fEnd), now + dur);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.03);
    }

    _noise(filterType, freqStart, freqEnd, q, dur, vol, delay) {
      if (!this._ready() || !this.noiseBuffer) return;
      const now = this.ctx.currentTime + (delay || 0);
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = filterType;
      filter.Q.value = q || 1.2;
      filter.frequency.setValueAtTime(freqStart, now);
      if (freqEnd !== freqStart) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + dur);
      }
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(now);
      src.stop(now + dur + 0.04);
    }

    playJump() {
      this._tone('sine', 220, 520, 0.16, 0.11);
    }

    playDoubleJump() {
      this._tone('sine', 320, 700, 0.17, 0.12);
      this._noise('highpass', 1800, 900, 1.0, 0.10, 0.07);
    }

    playDash() {
      this._noise('bandpass', 2400, 680, 1.3, 0.14, 0.16);
      this._tone('triangle', 520, 190, 0.11, 0.09);
    }

    playPunch() {
      this._noise('bandpass', 1500, 420, 1.1, 0.08, 0.11);
      this._tone('triangle', 290, 95, 0.08, 0.09);
    }

    playTongue() {
      this._tone('sawtooth', 420, 175, 0.12, 0.09);
      this._noise('bandpass', 1400, 620, 2.0, 0.10, 0.08);
    }

    playWater() {
      this._noise('bandpass', 900, 2100, 0.9, 0.34, 0.16);
      this._tone('triangle', 320, 140, 0.28, 0.07, 0.03);
    }

    playHammerJump() {
      this._tone('triangle', 180, 410, 0.18, 0.11);
      this._noise('highpass', 1200, 2400, 0.8, 0.14, 0.06);
    }

    playHammerSlam() {
      this._tone('sawtooth', 145, 38, 0.32, 0.22);
      this._tone('sine', 95, 28, 0.38, 0.25);
      this._noise('lowpass', 950, 160, 1.0, 0.28, 0.22);
    }

    playBeamCharge() {
      this._tone('sawtooth', 140, 560, 0.44, 0.10);
      this._tone('sine', 280, 1180, 0.44, 0.09);
    }

    playBeamBlast() {
      this._tone('sawtooth', 260, 95, 0.52, 0.16);
      this._tone('square', 130, 55, 0.50, 0.10);
      this._noise('bandpass', 1800, 420, 0.7, 0.50, 0.19);
    }

    playHit(heavy) {
      if (heavy) {
        this._tone('square', 185, 48, 0.16, 0.17);
        this._noise('lowpass', 1400, 240, 1.1, 0.15, 0.19);
      } else {
        this._tone('triangle', 260, 88, 0.10, 0.14);
        this._noise('bandpass', 1200, 400, 1.0, 0.09, 0.12);
      }
    }

    playBlock() {
      this._tone('square', 680, 320, 0.08, 0.09);
      this._tone('triangle', 980, 520, 0.07, 0.07);
    }

    playRoundStart() {
      this._tone('triangle', 392, 392, 0.11, 0.12, 0);
      this._tone('triangle', 523, 523, 0.11, 0.12, 0.13);
      this._tone('sawtooth', 659, 784, 0.26, 0.14, 0.26);
    }

    playKO() {
      this._tone('sawtooth', 220, 58, 0.55, 0.22, 0);
      this._tone('sine', 110, 30, 0.65, 0.26, 0.04);
      this._noise('lowpass', 1200, 120, 1.0, 0.55, 0.24, 0.02);
    }

    playBrickThrow() {
      this._noise('bandpass', 1600, 520, 1.4, 0.12, 0.13);
      this._tone('triangle', 360, 140, 0.12, 0.09);
    }

    playBrickHit() {
      this._tone('square', 160, 42, 0.14, 0.16);
      this._noise('lowpass', 1500, 260, 1.0, 0.18, 0.22);
    }

    playBuddhaCharge() {
      this._tone('sine', 130.8, 130.8, 0.72, 0.15, 0);
      this._tone('triangle', 261.6, 293.7, 0.55, 0.09, 0.05);
      this._tone('sine', 523.2, 659.2, 0.50, 0.06, 0.08);
    }

    playBuddhaSlam() {
      this._tone('sawtooth', 110, 26, 0.65, 0.25, 0);
      this._tone('sine', 82.4, 24, 0.85, 0.30, 0);
      this._tone('triangle', 196, 130, 0.70, 0.14, 0.02);
      this._noise('lowpass', 950, 110, 0.9, 0.55, 0.26, 0);
    }

    playPanBonk() {
      this._tone('square', 620, 410, 0.18, 0.12, 0);
      this._tone('triangle', 1240, 980, 0.35, 0.15, 0);
      this._tone('sine', 1860, 1520, 0.32, 0.08, 0.01);
      this._noise('bandpass', 2200, 900, 2.2, 0.07, 0.12, 0);
    }

    playGunShot() {
      this._noise('highpass', 950, 260, 0.9, 0.11, 0.24, 0);
      this._tone('sawtooth', 380, 68, 0.09, 0.15, 0);
    }

    playBulletHit() {
      this._tone('sine', 1100, 520, 0.11, 0.13, 0);
      this._tone('triangle', 210, 65, 0.09, 0.15, 0);
      this._noise('bandpass', 1700, 650, 1.5, 0.08, 0.12, 0);
    }

    playFlorkCharge() {
      this._tone('sawtooth', 110, 390, 0.55, 0.12, 0);
      this._tone('triangle', 220, 620, 0.52, 0.09, 0.03);
      this._noise('bandpass', 500, 1800, 1.4, 0.50, 0.09, 0.02);
    }

    playFingerSnap() {
      this._noise('bandpass', 2600, 1900, 3.2, 0.045, 0.22, 0);
      this._tone('sine', 1800, 900, 0.035, 0.15, 0);
    }

    playOkStampSlam() {
      this._tone('sine', 120, 32, 0.45, 0.28, 0);
      this._noise('lowpass', 1100, 160, 0.9, 0.26, 0.24, 0);
      this._tone('triangle', 580, 920, 0.11, 0.16, 0.03);
      this._tone('triangle', 920, 420, 0.18, 0.15, 0.14);
    }

    playOraBarrage() {
      this._noise('bandpass', 1800, 620, 1.4, 0.065, 0.12, 0);
      this._tone('triangle', 320, 110, 0.055, 0.09, 0);
      this._noise('bandpass', 1950, 700, 1.4, 0.06, 0.11, 0.075);
      this._tone('triangle', 350, 120, 0.055, 0.09, 0.075);
    }

    playBonk() {
      // Iconic hollow wooden meme BONK!
      this._tone('triangle', 490, 290, 0.12, 0.24, 0);
      this._tone('sine', 340, 195, 0.16, 0.22, 0.01);
      this._tone('square', 780, 420, 0.06, 0.09, 0);
      this._noise('bandpass', 1100, 520, 2.8, 0.07, 0.14, 0);
    }

    playDumbbellThrow() {
      this._noise('bandpass', 950, 360, 1.2, 0.16, 0.16, 0);
      this._tone('sawtooth', 190, 72, 0.16, 0.12, 0);
    }

    playDumbbellBounce() {
      this._tone('square', 220, 95, 0.13, 0.16, 0);
      this._tone('triangle', 680, 420, 0.18, 0.12, 0);
      this._noise('lowpass', 900, 220, 1.0, 0.12, 0.14, 0);
    }

    playDumbbellHit() {
      this._tone('square', 145, 36, 0.18, 0.22, 0);
      this._tone('triangle', 520, 260, 0.18, 0.16, 0);
      this._noise('lowpass', 1200, 180, 1.0, 0.22, 0.25, 0);
    }

    playUppercut() {
      this._tone('sawtooth', 210, 880, 0.24, 0.15, 0);
      this._noise('bandpass', 1200, 3000, 1.2, 0.22, 0.18, 0);
      this._tone('triangle', 140, 520, 0.20, 0.12, 0.04);
    }

    playSeriousCharge() {
      this._tone('sawtooth', 95, 290, 0.58, 0.16, 0);
      this._tone('sine', 190, 540, 0.56, 0.11, 0.02);
      this._noise('lowpass', 420, 1600, 1.1, 0.52, 0.12, 0);
    }

    playSeriousPunch() {
      this._tone('sawtooth', 160, 24, 0.72, 0.30, 0);
      this._tone('sine', 92, 22, 0.85, 0.32, 0);
      this._noise('bandpass', 2400, 180, 0.7, 0.65, 0.28, 0);
    }

    playDeflateSqueak() {
      // Comedic balloon air-out sound when Doge deflates into Cheems
      this._tone('sine', 920, 160, 0.38, 0.14, 0);
      this._noise('highpass', 2400, 900, 2.0, 0.30, 0.10, 0.02);
    }

    playDuckPoke() {
      this._tone('sine', 640, 980, 0.055, 0.11, 0);
      this._noise('bandpass', 2200, 1400, 2.2, 0.04, 0.09, 0);
      this._tone('sine', 720, 1080, 0.05, 0.09, 0.065);
    }

    playSlipperSlap() {
      // Crisp rubber flip-flop BỐP! smack
      this._noise('bandpass', 1800, 720, 1.8, 0.09, 0.24, 0);
      this._tone('triangle', 420, 120, 0.11, 0.22, 0);
      this._tone('square', 660, 240, 0.04, 0.08, 0);
    }

    playEggThrow() {
      this._tone('sine', 380, 720, 0.11, 0.13, 0);
      this._noise('bandpass', 1100, 540, 1.5, 0.11, 0.11, 0);
    }

    playEggBounce() {
      this._tone('triangle', 560, 320, 0.08, 0.15, 0);
      this._noise('highpass', 1800, 900, 2.5, 0.05, 0.09, 0);
    }

    playEggSplat() {
      this._noise('bandpass', 1400, 420, 1.2, 0.18, 0.22, 0);
      this._tone('sine', 260, 95, 0.14, 0.16, 0);
      this._noise('lowpass', 950, 220, 0.9, 0.16, 0.16, 0.04);
    }

    playDuckQuack() {
      // Nasal cartoon QUẠC!
      this._tone('sawtooth', 520, 370, 0.14, 0.16, 0);
      this._tone('square', 780, 560, 0.12, 0.08, 0.01);
      this._noise('bandpass', 1650, 980, 3.0, 0.12, 0.10, 0);
    }

    playDuckUltCharge() {
      this._tone('triangle', 220, 660, 0.52, 0.12, 0);
      this._tone('sine', 440, 990, 0.5, 0.09, 0.04);
      this._noise('bandpass', 800, 2400, 1.4, 0.45, 0.08, 0.02);
    }

    playDuckStampede() {
      // Giant rubber ducky squeak + colossal ground slam!
      this._tone('sine', 1200, 1680, 0.12, 0.16, 0);
      this._tone('sine', 1680, 920, 0.16, 0.15, 0.11);
      this._tone('sine', 110, 28, 0.52, 0.30, 0.04);
      this._noise('lowpass', 1000, 160, 0.8, 0.30, 0.26, 0.04);
    }

    playKick() {
      // Crisp martial-arts leg whip whoosh + snap
      this._noise('bandpass', 1450, 420, 1.5, 0.13, 0.20, 0);
      this._tone('triangle', 290, 92, 0.11, 0.21, 0);
      this._tone('square', 460, 150, 0.045, 0.06, 0.01);
    }

    playKeySmash() {
      // Mechanical keyboard clack burst
      this._noise('highpass', 2400, 1500, 2.0, 0.04, 0.16, 0);
      this._tone('square', 520, 240, 0.035, 0.08, 0);
      this._noise('highpass', 2600, 1700, 2.0, 0.04, 0.15, 0.055);
      this._tone('triangle', 340, 140, 0.05, 0.10, 0.055);
    }

    playMonitorSmash() {
      // Glass/plastic crunch + blue electric zap
      this._noise('bandpass', 1900, 420, 1.4, 0.18, 0.24, 0);
      this._tone('sawtooth', 780, 190, 0.14, 0.15, 0);
      this._tone('square', 1100, 320, 0.09, 0.10, 0.03);
    }

    playCoffeeThrow() {
      this._tone('sine', 420, 760, 0.10, 0.12, 0);
      this._noise('bandpass', 1300, 620, 1.6, 0.11, 0.10, 0);
    }

    playCoffeeSplash() {
      this._noise('bandpass', 1500, 380, 1.1, 0.20, 0.22, 0);
      this._tone('sine', 1650, 1280, 0.05, 0.09, 0.02);
      this._tone('sine', 1920, 1480, 0.045, 0.08, 0.07);
    }

    playChairDrift() {
      // Rolling office casters + tire skid screech
      this._tone('sawtooth', 320, 740, 0.22, 0.11, 0);
      this._noise('bandpass', 950, 2100, 1.8, 0.24, 0.14, 0);
    }

    playBsodCharge() {
      // Glitchy Windows digital hum rising
      this._tone('sawtooth', 160, 640, 0.50, 0.11, 0);
      this._tone('square', 320, 960, 0.12, 0.07, 0.12);
      this._tone('square', 480, 1280, 0.12, 0.07, 0.28);
      this._noise('highpass', 1800, 2800, 2.0, 0.42, 0.07, 0.02);
    }

    playBsodCrash() {
      // Classic error chord + thunderous screen drop
      this._tone('sawtooth', 220, 58, 0.45, 0.22, 0);
      this._tone('square', 440, 415, 0.18, 0.14, 0);
      this._tone('square', 330, 294, 0.26, 0.14, 0.08);
      this._noise('lowpass', 1200, 150, 0.8, 0.34, 0.28, 0.03);
    }

    playBurnoutSigh() {
      this._tone('sine', 420, 140, 0.42, 0.12, 0);
      this._noise('bandpass', 720, 260, 1.8, 0.38, 0.09, 0.02);
    }

    playSpearThrust() {
      // Crisp high-velocity spear thrust whoosh + sharp jab pop
      this._noise('bandpass', 2200, 680, 2.0, 0.09, 0.17, 0);
      this._tone('triangle', 480, 165, 0.075, 0.18, 0);
      this._tone('sine', 960, 320, 0.05, 0.09, 0.01);
    }

    playSpearSpin() {
      // Rapid whirring propeller-blade swoosh (3 quick pitch-swept bursts)
      this._noise('bandpass', 1500, 2600, 1.8, 0.07, 0.14, 0);
      this._noise('bandpass', 1700, 2900, 1.8, 0.07, 0.16, 0.075);
      this._noise('bandpass', 1900, 3100, 1.8, 0.08, 0.18, 0.15);
      this._tone('triangle', 360, 620, 0.22, 0.11, 0);
    }

    playCarrotThrow() {
      // Supersonic javelin zip-whistle
      this._tone('sine', 900, 2400, 0.09, 0.12, 0);
      this._tone('sine', 2400, 600, 0.13, 0.11, 0.07);
      this._noise('bandpass', 2400, 900, 2.2, 0.11, 0.13, 0);
    }

    playCarrotHit() {
      // Crunchy carrot snap + comic thwack
      this._noise('highpass', 1800, 900, 1.6, 0.08, 0.22, 0);
      this._tone('square', 380, 110, 0.09, 0.16, 0);
      this._tone('triangle', 620, 200, 0.07, 0.14, 0.02);
    }

    playCarrotRocket() {
      // Rocket thruster ignition roar + ascending whistle
      this._noise('lowpass', 1400, 380, 0.9, 0.34, 0.20, 0);
      this._tone('sawtooth', 180, 520, 0.30, 0.12, 0);
      this._tone('sine', 520, 1320, 0.26, 0.09, 0.04);
    }

    playCarrotUltCharge() {
      // Heroic golden chime + rising martial-arts aura hum
      this._tone('triangle', 260, 520, 0.48, 0.13, 0);
      this._tone('sine', 523, 784, 0.35, 0.11, 0.04);
      this._tone('sine', 784, 1046, 0.40, 0.10, 0.16);
      this._noise('bandpass', 900, 2200, 1.4, 0.46, 0.08, 0.02);
    }

    playCarrotMeteorSlam() {
      // Sky-piercing meteor whistle into booming golden earth-shatter bass + gong
      this._tone('sawtooth', 160, 26, 0.65, 0.26, 0);
      this._tone('sine', 120, 28, 0.72, 0.30, 0.02);
      this._noise('lowpass', 1800, 140, 0.75, 0.45, 0.30, 0.02);
      this._tone('triangle', 587, 523, 0.60, 0.10, 0.04);
    }

    playLizardSlap() {
      // Goofy wet gecko palm slap
      this._noise('bandpass', 1950, 760, 2.0, 0.065, 0.19, 0);
      this._tone('sine', 520, 190, 0.075, 0.14, 0);
    }

    playTailPop() {
      // Comic cork-pop (POP!) + sparkle heal chime
      this._tone('sine', 280, 920, 0.085, 0.18, 0);
      this._tone('triangle', 740, 1180, 0.16, 0.10, 0.06);
      this._noise('highpass', 2400, 1200, 2.0, 0.04, 0.10, 0);
    }

    playMineDrop() {
      // Metallic arcade button clack + arming beep-boop
      this._tone('square', 680, 420, 0.045, 0.09, 0);
      this._tone('sine', 880, 880, 0.055, 0.08, 0.05);
      this._tone('sine', 1175, 1175, 0.075, 0.08, 0.11);
    }

    playButtonBoom() {
      // Loud arcade click + comedic spring-boing launch + meme pop
      this._tone('square', 920, 240, 0.06, 0.16, 0);
      this._tone('sine', 160, 920, 0.24, 0.22, 0.03);
      this._tone('triangle', 220, 660, 0.28, 0.16, 0.05);
      this._noise('lowpass', 1400, 260, 0.9, 0.22, 0.24, 0.02);
    }

    playTongueHook() {
      // Snappy elastic whip-zip + sticky suction pull
      this._noise('bandpass', 2600, 950, 2.2, 0.09, 0.16, 0);
      this._tone('sine', 420, 1320, 0.11, 0.14, 0);
      this._tone('sine', 1180, 280, 0.16, 0.15, 0.09);
    }

    playLizardButtonMash() {
      // Rapid machine-gun arcade button clicks
      [0, 0.055, 0.11, 0.165].forEach((t, idx) => {
        this._tone('square', 780 + idx * 90, 320, 0.032, 0.10, t);
        this._noise('highpass', 2500, 1400, 2.0, 0.022, 0.08, t);
      });
    }

    playLizardVoicePop() {
      // Goofy comic chirp/squeak double-tone ("LI-ZARD!")
      this._tone('triangle', 580, 860, 0.09, 0.15, 0);
      this._tone('triangle', 920, 480, 0.14, 0.16, 0.09);
      this._tone('sine', 1160, 720, 0.10, 0.09, 0.10);
    }

    playLizardBoop() {
      // Innocent bell "boop!" + dizzy wobbling synth warble for confuse debuff
      this._tone('sine', 1046, 1397, 0.10, 0.14, 0);
      this._tone('triangle', 520, 680, 0.11, 0.10, 0.10);
      this._tone('triangle', 680, 440, 0.11, 0.10, 0.21);
      this._tone('triangle', 440, 640, 0.14, 0.10, 0.32);
    }

    playCatSlap() {
      // Soft polite cat-paw bap
      this._noise('bandpass', 2100, 900, 2.2, 0.055, 0.15, 0);
      this._tone('sine', 580, 240, 0.06, 0.13, 0);
    }

    playPoliteParry() {
      // Shimmering golden gentleman sword-clang / royal bell chime
      this._tone('triangle', 1046, 1568, 0.22, 0.18, 0);
      this._tone('sine', 2093, 1975, 0.38, 0.12, 0);
      this._tone('square', 880, 440, 0.06, 0.10, 0);
      this._noise('highpass', 3200, 1800, 1.8, 0.06, 0.12, 0);
    }

    playPoliteTeleport() {
      // Crisp anime phase-shift blink
      this._tone('sine', 420, 1840, 0.09, 0.14, 0);
      this._tone('sine', 1840, 320, 0.11, 0.12, 0.07);
      this._noise('bandpass', 2800, 1200, 2.4, 0.09, 0.14, 0);
    }

    playTeaSip() {
      // Porcelain clink + polite sip + sparkly emerald energy drain chime
      this._tone('sine', 2400, 2350, 0.06, 0.10, 0);
      this._noise('bandpass', 1700, 900, 2.5, 0.12, 0.11, 0.04);
      this._tone('triangle', 523, 784, 0.18, 0.12, 0.10);
      this._tone('sine', 784, 1175, 0.22, 0.10, 0.18);
    }

    playTimeStopCharge() {
      // Rhythmic ticking pocket-watch + deep bass swell
      this._tone('square', 1600, 1400, 0.025, 0.08, 0);
      this._tone('square', 1200, 1000, 0.025, 0.08, 0.12);
      this._tone('sawtooth', 120, 65, 0.34, 0.14, 0);
    }

    playTimeStopSnap() {
      // Crisp finger snap into iconic ZA-WARUDO bass drop time warp
      this._noise('highpass', 3400, 1800, 2.2, 0.035, 0.22, 0);
      this._tone('sine', 520, 42, 0.58, 0.30, 0.02);
      this._tone('sawtooth', 260, 28, 0.55, 0.22, 0.02);
      this._noise('lowpass', 1600, 120, 0.8, 0.50, 0.22, 0.03);
    }

    playTimeResume() {
      // Crisp clock chime as time resumes
      this._tone('sine', 880, 1760, 0.16, 0.13, 0);
      this._tone('triangle', 440, 880, 0.14, 0.10, 0.05);
    }

    playDodgeStance() {
      // Subtle sharp air-focus inhale for Q dodge stance
      this._noise('highpass', 2200, 3400, 2.0, 0.06, 0.09, 0);
      this._tone('sine', 640, 960, 0.06, 0.08, 0);
    }

    playPerfectDodge() {
      // Anime phantom SHING-FLASH-WHOOSH!
      this._tone('sine', 880, 2640, 0.10, 0.16, 0);
      this._tone('triangle', 1760, 440, 0.18, 0.14, 0.05);
      this._noise('bandpass', 2800, 720, 1.8, 0.16, 0.20, 0.02);
    }

    playTagSwitch() {
      // Energetic arcade tag-in chime + swoosh
      this._tone('triangle', 523, 784, 0.09, 0.14, 0);
      this._tone('triangle', 784, 1046, 0.12, 0.14, 0.06);
      this._noise('bandpass', 1800, 620, 1.8, 0.12, 0.14, 0);
    }

    playGuardBreak() {
      // Loud shattering shield crunch
      this._noise('highpass', 1600, 500, 1.1, 0.22, 0.28, 0);
      this._tone('sawtooth', 320, 64, 0.24, 0.24, 0);
      this._tone('square', 980, 220, 0.12, 0.14, 0.03);
    }

    playBlizzard() {
      // Icy howling wind + sparkling frost chimes
      this._noise('bandpass', 900, 2400, 1.4, 0.36, 0.16, 0);
      this._tone('sine', 1568, 2093, 0.18, 0.09, 0.04);
      this._tone('sine', 2093, 1760, 0.18, 0.08, 0.16);
    }

    playCaffeineBoost() {
      // Upbeat ascending electric power-up chirp
      this._tone('square', 440, 880, 0.08, 0.09, 0);
      this._tone('square', 660, 1320, 0.10, 0.09, 0.07);
      this._tone('sine', 880, 1760, 0.14, 0.10, 0.14);
    }

    playReflect() {
      // Crisp metallic deflection TING!
      this._tone('triangle', 1320, 2640, 0.12, 0.18, 0);
      this._tone('sine', 2640, 1980, 0.20, 0.11, 0.03);
    }

    playKatanaSlash() {
      // Sharp anime steel katana SHING!
      this._noise('highpass', 2400, 900, 2.0, 0.09, 0.16, 0);
      this._tone('triangle', 1680, 520, 0.11, 0.13, 0);
    }

    playTornado() {
      // Swirling wind wall tornado whoosh
      this._noise('bandpass', 620, 2200, 1.5, 0.34, 0.20, 0);
      this._tone('sine', 340, 720, 0.26, 0.10, 0);
    }

    playHasagi() {
      // Tieng ho "Hasagi" khi Yasuo tung loc K. Khong dung ban thu am cua Riot.
      if (this.muted) return;
      const synth = window.speechSynthesis;
      if (!synth) return;
      try {
        synth.cancel();
        const line = new SpeechSynthesisUtterance('Hasagi!');
        line.lang = 'en-US';
        line.rate = 1.05;
        line.pitch = 0.72;
        line.volume = 1;
        const voices = synth.getVoices();
        const pick = voices.find((v) => /^en/i.test(v.lang) && /male|david|mark|guy|ryan/i.test(v.name))
          || voices.find((v) => /^en/i.test(v.lang));
        if (pick) line.voice = pick;
        synth.speak(line);
      } catch (_) {}
    }

    playWheelchairRam() {
      // Squeaky wheelie turbo rev + metallic crash
      this._tone('sawtooth', 180, 560, 0.18, 0.14, 0);
      this._noise('bandpass', 1400, 620, 1.6, 0.16, 0.18, 0.08);
    }

    playSpiritSlash() {
      // Dual-blade crimson-purple spirit slice
      this._tone('sawtooth', 880, 220, 0.16, 0.15, 0);
      this._tone('sine', 1320, 440, 0.22, 0.14, 0.03);
      this._noise('highpass', 2800, 1100, 2.2, 0.10, 0.16, 0);
    }

    playDeathMarkPop() {
      // Delayed Yone E mark snap explosion!
      this._tone('triangle', 1100, 1650, 0.08, 0.16, 0);
      this._tone('sawtooth', 260, 48, 0.34, 0.28, 0.04);
      this._noise('lowpass', 1800, 180, 1.0, 0.32, 0.24, 0.04);
    }

    playMastery7() {
      // Iconic triumphant golden Mastery 7 chime fanfare
      this._tone('triangle', 523, 523, 0.14, 0.14, 0);
      this._tone('triangle', 659, 659, 0.16, 0.15, 0.07);
      this._tone('triangle', 784, 784, 0.20, 0.16, 0.14);
      this._tone('sine', 1046, 1046, 0.36, 0.18, 0.21);
    }

    playSoccerKick() {
      // Punchy leather ball thump
      this._tone('sine', 210, 62, 0.11, 0.28, 0);
      this._noise('lowpass', 950, 220, 1.5, 0.06, 0.18, 0);
    }

    playCrossbarClang() {
      // Iconic metallic stadium crossbar DING!
      this._tone('triangle', 1046, 988, 0.28, 0.22, 0);
      this._tone('sine', 2093, 1976, 0.38, 0.14, 0);
      this._noise('highpass', 2600, 1200, 2.0, 0.05, 0.14, 0);
    }

    playCaveBurrow() {
      // Digging earth crumble swoosh downward
      this._noise('lowpass', 620, 180, 1.4, 0.24, 0.20, 0);
      this._tone('sine', 300, 88, 0.18, 0.14, 0);
    }

    playCavePop() {
      // Comical surprise pop emerging from cave!
      this._tone('sine', 160, 640, 0.14, 0.22, 0);
      this._noise('bandpass', 1200, 500, 1.6, 0.16, 0.22, 0);
    }

    playVarWhistle() {
      // Sharp referee pea-whistle TRRRRRT!
      this._tone('sine', 2680, 2820, 0.06, 0.14, 0);
      this._tone('sine', 2840, 2660, 0.06, 0.14, 0.06);
      this._tone('sine', 2700, 2860, 0.06, 0.14, 0.12);
      this._tone('sine', 2820, 2680, 0.08, 0.14, 0.18);
    }

    playGoalHorn() {
      // Stadium celebration airhorn + crowd roar!
      this._tone('sawtooth', 233, 230, 0.48, 0.16, 0);
      this._tone('sawtooth', 311, 308, 0.48, 0.12, 0);
      this._noise('bandpass', 850, 1400, 0.9, 0.55, 0.16, 0.04);
    }

    playSignBonk() {
      // Hollow wooden "TÔI BỊ NGU" sign bonk!
      this._tone('triangle', 340, 140, 0.09, 0.24, 0);
      this._tone('square', 620, 260, 0.05, 0.12, 0);
      this._noise('bandpass', 950, 420, 2.2, 0.055, 0.16, 0);
    }

    playShieldUp() {
      // Shimmering cyan-gold protective dome deploy
      this._tone('sine', 523, 1046, 0.16, 0.15, 0);
      this._tone('triangle', 784, 1568, 0.22, 0.12, 0.05);
      this._tone('sine', 1318, 1760, 0.26, 0.10, 0.10);
    }

    playShieldBreak() {
      // Crisp bubble-glass shield shatter
      this._noise('highpass', 2400, 900, 1.5, 0.18, 0.24, 0);
      this._tone('sawtooth', 760, 180, 0.16, 0.16, 0);
      this._tone('triangle', 1200, 420, 0.12, 0.12, 0.03);
    }

    playHatVortex() {
      // Swirling gravity fedora pull whoosh
      this._noise('bandpass', 520, 1800, 2.2, 0.28, 0.16, 0);
      this._tone('sine', 280, 620, 0.14, 0.12, 0);
      this._tone('sine', 620, 240, 0.18, 0.12, 0.12);
    }

    playGrassTrap() {
      // Sneaky spiky grass mat roll-out + thorn pop
      this._noise('bandpass', 1600, 600, 1.8, 0.16, 0.16, 0);
      this._tone('triangle', 420, 740, 0.08, 0.12, 0.05);
      this._tone('square', 920, 380, 0.06, 0.10, 0.12);
    }

    playSignStorm() {
      // Dramatic wooden sign rain barrage!
      this._tone('sawtooth', 260, 110, 0.22, 0.20, 0);
      this._tone('triangle', 420, 160, 0.16, 0.18, 0.07);
      this._tone('triangle', 480, 140, 0.18, 0.18, 0.14);
      this._noise('lowpass', 1200, 220, 1.2, 0.28, 0.20, 0.04);
    }
  }

  window.MemePK.Audio = new AudioEngine();
})();
