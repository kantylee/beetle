// 零外部音檔的甲蟲缸合成音效器：
// 甲殼相撲撞擊咔噠聲、泰坦天牛警戒嘶嘶聲、大王花金龜展翅低頻嗡鳴、鑽腐植土沙沙聲、投果凍噗通聲、保濕噴霧

export class BeetleAudio {
  constructor() {
    this.enabled = false;
    this.ctx = null;
    this._lastDrop = 0;
    this._lastHiss = 0;
    this._lastPupate = 0;
    this._lastEclose = 0;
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

  // 雙模態甲蟲硬殼碰撞＋瞬態咔噠聲
  playClash() {
    if (!this.enabled) return;
    this._ensureCtx();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const base = 480 + Math.random() * 130;
    const modes = [
      { ratio: 1.0, amp: 0.085, dur: 0.075 },
      { ratio: 2.65, amp: 0.045, dur: 0.042 },
    ];
    for (const m of modes) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(base * m.ratio, t);
      osc.frequency.exponentialRampToValueAtTime(base * m.ratio * 0.42, t + m.dur);
      g.gain.setValueAtTime(m.amp, t);
      g.gain.exponentialRampToValueAtTime(0.0008, t + m.dur + 0.01);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + m.dur + 0.015);
    }

    const nLen = Math.max(40, Math.floor(this.ctx.sampleRate * 0.01));
    const buf = this.ctx.createBuffer(1, nLen, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < nLen; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / nLen);
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2400;
    bp.Q.value = 1.6;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.06, t);
    noise.connect(bp);
    bp.connect(ng);
    ng.connect(this.ctx.destination);
    noise.start(t);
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

  // 敲擊老橡樹幹 3 模態空心木腔共鳴＋木紋瞬態
  playKnock() {
    if (!this.enabled) return;
    this._ensureCtx();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const base = 165 + Math.random() * 20;
    const modes = [
      { ratio: 1.0, amp: 0.13, dur: 0.15 },
      { ratio: 2.41, amp: 0.058, dur: 0.085 },
      { ratio: 4.18, amp: 0.025, dur: 0.045 },
    ];
    for (const m of modes) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base * m.ratio, t);
      osc.frequency.exponentialRampToValueAtTime(base * m.ratio * 0.78, t + m.dur);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(m.amp, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0008, t + m.dur);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + m.dur + 0.015);
    }

    const nLen = Math.max(48, Math.floor(this.ctx.sampleRate * 0.015));
    const buf = this.ctx.createBuffer(1, nLen, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < nLen; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / nLen, 2.4);
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 920;
    bp.Q.value = 1.4;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.075, t);
    noise.connect(bp);
    bp.connect(ng);
    ng.connect(this.ctx.destination);
    noise.start(t);
  }

  // 幼蟲滿 2 分鐘開始築蛹室化蛹的溫潤地底脈動＋微光和弦
  playPupate() {
    if (!this.enabled) return;
    const now = performance.now();
    if (now - this._lastPupate < 350) return;
    this._lastPupate = now;
    this._ensureCtx();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const low = this.ctx.createOscillator();
    const lowG = this.ctx.createGain();
    low.type = 'sine';
    low.frequency.setValueAtTime(165, t);
    low.frequency.exponentialRampToValueAtTime(110, t + 0.24);
    lowG.gain.setValueAtTime(0.001, t);
    lowG.gain.linearRampToValueAtTime(0.09, t + 0.04);
    lowG.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
    low.connect(lowG);
    lowG.connect(this.ctx.destination);
    low.start(t);
    low.stop(t + 0.28);

    const shim = this.ctx.createOscillator();
    const shimG = this.ctx.createGain();
    shim.type = 'triangle';
    shim.frequency.setValueAtTime(392, t + 0.06);
    shim.frequency.exponentialRampToValueAtTime(523.25, t + 0.34);
    shimG.gain.setValueAtTime(0.001, t + 0.06);
    shimG.gain.linearRampToValueAtTime(0.045, t + 0.12);
    shimG.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
    shim.connect(shimG);
    shimG.connect(this.ctx.destination);
    shim.start(t + 0.06);
    shim.stop(t + 0.38);
  }

  // 破土羽化慶祝和弦＋輕柔土壤沙沙聲
  playEclose() {
    if (!this.enabled) return;
    const now = performance.now();
    if (now - this._lastEclose < 350) return;
    this._lastEclose = now;
    this._ensureCtx();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const notes = [440, 554.37, 659.25];
    notes.forEach((freq, idx) => {
      const start = t + idx * 0.085;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = idx === 2 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(0.075, start + 0.025);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(start);
      osc.stop(start + 0.30);
    });

    // 輕柔破土沙沙聲
    const dur = 0.18;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) * 0.45;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1100;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.06, t);
    src.connect(lp);
    lp.connect(ng);
    ng.connect(this.ctx.destination);
    src.start(t);
  }
}
