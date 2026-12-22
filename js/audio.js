// 零依赖 Web Audio 拟真音效引擎 + 移动端震动反馈
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = localStorage.getItem('spw_muted') === '1';
    this.chargeOsc = null;
    this.chargeGain = null;
    this.lastTickTime = 0;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    localStorage.setItem('spw_muted', this.muted ? '1' : '0');
    if (this.muted) {
      this.stopCharge();
    } else {
      this.init();
      this.playPop();
    }
    return this.muted;
  }

  vibrate(pattern) {
    if (this.muted) return;
    if (navigator && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch (_) {}
    }
  }

  // 转盘拨片撞针清脆机械声
  playTick(speedNorm = 0.5) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    if (now - this.lastTickTime < 0.022) return; // 防过密削波
    this.lastTickTime = now;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    // 速度越快音调略高，慢下来时厚重有悬念
    const baseFreq = 520 + Math.min(1, Math.max(0, speedNorm)) * 420;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.032);

    const vol = 0.12 + Math.min(1, speedNorm) * 0.12;
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.038);

    // 慢速临停阶段给轻微触觉震动
    if (speedNorm < 0.35) {
      this.vibrate(6);
    }
  }

  // 长按蓄力上升音效
  startCharge() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    this.stopCharge();

    const now = this.ctx.currentTime;
    this.chargeOsc = this.ctx.createOscillator();
    this.chargeGain = this.ctx.createGain();

    this.chargeOsc.type = 'sine';
    this.chargeOsc.frequency.setValueAtTime(220, now);
    this.chargeGain.gain.setValueAtTime(0.01, now);
    this.chargeGain.gain.linearRampToValueAtTime(0.11, now + 0.15);

    this.chargeOsc.connect(this.chargeGain);
    this.chargeGain.connect(this.ctx.destination);
    this.chargeOsc.start(now);
  }

  updateCharge(ratio) {
    if (this.muted || !this.chargeOsc || !this.ctx) return;
    const safeRatio = Math.min(1, Math.max(0, Number(ratio) || 0));
    const freq = 220 + Math.pow(safeRatio, 1.3) * 560;
    if (!Number.isFinite(freq)) return;
    try {
      this.chargeOsc.frequency.setTargetAtTime(freq, this.ctx.currentTime, 0.03);
    } catch (_) {}
  }

  stopCharge() {
    if (this.chargeOsc && this.ctx) {
      try {
        const now = this.ctx.currentTime;
        this.chargeGain.gain.cancelScheduledValues(now);
        this.chargeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        this.chargeOsc.stop(now + 0.06);
      } catch (_) {}
    }
    this.chargeOsc = null;
    this.chargeGain = null;
  }

  // 轻快按钮音
  playPop() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.06);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  // 第一阶段定刑种提示音
  playStageHit() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const now = this.ctx.currentTime + idx * 0.075;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.24);
    });
    this.vibrate([25, 40, 35]);
  }

  // 最终抽中大奖/大刑揭晓号角
  playWinFanfare() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const seq = [
      { f: 523.25, t: 0, d: 0.11 },
      { f: 659.25, t: 0.1, d: 0.11 },
      { f: 783.99, t: 0.2, d: 0.12 },
      { f: 1046.5, t: 0.33, d: 0.38 }
    ];
    seq.forEach((n) => {
      const now = this.ctx.currentTime + n.t;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n.f, now);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + n.d);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + n.d + 0.02);
    });
    this.vibrate([40, 50, 80]);
  }

  // 求饶失败搞笑滑稽低音
  playFailTrombone() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const notes = [
      { f: 392, t: 0, d: 0.18 },
      { f: 370, t: 0.19, d: 0.18 },
      { f: 349, t: 0.38, d: 0.18 },
      { f: 293, t: 0.57, d: 0.48 }
    ];
    notes.forEach((n, i) => {
      const now = this.ctx.currentTime + n.t;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(n.f, now);
      if (i === 3) {
        osc.frequency.linearRampToValueAtTime(245, now + n.d);
      }
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + n.d);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + n.d + 0.02);
    });
    this.vibrate([70, 50, 120]);
  }

  // 硬币抛起叮当声
  playCoinSpin() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [1318.5, 1975.5, 2637].forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.05);
      gain.gain.setValueAtTime(0.1, now + idx * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.05 + 0.25);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + idx * 0.05);
      osc.stop(now + idx * 0.05 + 0.28);
    });
    this.vibrate(25);
  }

  // 盖章咚的一声
  playStamp() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.16);
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
    this.vibrate([55, 30, 30]);
  }
}

window.soundEngine = new SoundEngine();
