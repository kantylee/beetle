// 零外部音檔的甲蟲缸合成音效器：
// 甲殼相撲撞擊咔噠聲、泰坦天牛警戒嘶嘶聲、大王花金龜展翅低頻嗡鳴、鑽腐植土沙沙聲、投果凍噗通聲、保濕噴霧

export class BeetleAudio {
  constructor() {
    this.enabled = false;
    this.ctx = null;
    this._lastDrop = 0;
    this._lastHiss = 0;
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) {
      this._ensureCtx();
      this.playClash();
    }
    return this.enabled;
  }

  _ensureCtx() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  // 甲蟲硬殼頂撞咔噠聲
  playClash() {
    if (!this.enabled) return;
    this._ensureCtx();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520 + Math.random() * 140, t);
    osc.frequency.exponentialRampToValueAtTime(140, t + 0.065);
    g.gain.setValueAtTime(0.11, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.08);
  }

  // 泰坦天牛／長牙天牛招牌摩擦發聲（警戒嘶鳴）
  playHiss() {
    if (!this.enabled) return;
    const now = performance.now();
    if (now - this._lastHiss < 450) return;
    this._lastHiss = now;
    this._ensureCtx();
    if (!this.ctx) return;

    const dur = 0.22;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 2600;
    filter.Q.value = 3.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.07, this.ctx.currentTime);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.ctx.destination);
    src.start();
  }

  // 大王花金龜展翅嗡嗡聲
  playWingBuzz() {
    if (!this.enabled) return;
    this._ensureCtx();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(112, t);
    osc.frequency.linearRampToValueAtTime(132, t + 0.18);
    osc.frequency.linearRampToValueAtTime(98, t + 0.42);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 360;
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.055, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.44);
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.46);
  }

  // 鑽腐植土沙沙聲
  playDig() {
    if (!this.enabled) return;
    this._ensureCtx();
    if (!this.ctx) return;

    const dur = 0.24;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) * 0.7;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 950;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.08, this.ctx.currentTime);
    src.connect(lp);
    lp.connect(g);
    g.connect(this.ctx.destination);
    src.start();
  }

  // 投放果凍輕聲
  playDrop() {
    if (!this.enabled) return;
    const now = performance.now();
    if (now - this._lastDrop < 80) return;
    this._lastDrop = now;
    this._ensureCtx();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, t);
    osc.frequency.exponentialRampToValueAtTime(160, t + 0.07);
    g.gain.setValueAtTime(0.05, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.09);
  }

  // 細霧噴灑
  playMist() {
    if (!this.enabled) return;
    this._ensureCtx();
    if (!this.ctx) return;

    const dur = 0.28;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 3500;
    bp.Q.value = 0.9;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.08, this.ctx.currentTime);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.ctx.destination);
    src.start();
  }

  // 敲擊老橡樹幹低沉空心木響
  playKnock() {
    if (!this.enabled) return;
    this._ensureCtx();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(210, t);
    osc.frequency.exponentialRampToValueAtTime(86, t + 0.11);
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.15);
  }
}
