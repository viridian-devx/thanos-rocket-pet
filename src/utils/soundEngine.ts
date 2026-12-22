/**
 * 轻量离线 Web Audio 音效合成器（无需外置音频文件，支持开关与音量滑块）
 */

let audioCtx: AudioContext | null = null;
let sfxEnabled = true;
let sfxVolume = 0.75;

function getCtx(): AudioContext | null {
  if (!sfxEnabled || sfxVolume <= 0.01) return null;
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    audioCtx = new AudioCtx();
  }
  if (audioCtx.state === "suspended") {
    void audioCtx.resume();
  }
  return audioCtx;
}

export function setSfxConfig(enabled: boolean, volume: number) {
  sfxEnabled = enabled;
  sfxVolume = Math.max(0, Math.min(1, volume));
}

function makeNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
  const len = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

/** 响指清脆声 + 宇宙低音冲击（enhanced=true 时更震撼） */
export function playSnapSound(enhanced = false) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(sfxVolume * (enhanced ? 0.95 : 0.75), now);
  master.connect(ctx.destination);

  // Crisp finger snap transient
  const snapSrc = ctx.createBufferSource();
  snapSrc.buffer = makeNoiseBuffer(ctx, 0.09);
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.setValueAtTime(2800, now);
  bp.Q.setValueAtTime(2.6, now);
  const snapGain = ctx.createGain();
  snapGain.gain.setValueAtTime(1.2, now);
  snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
  snapSrc.connect(bp).connect(snapGain).connect(master);
  snapSrc.start(now);

  // Sub-bass cosmic thump
  const sub = ctx.createOscillator();
  sub.type = "sine";
  sub.frequency.setValueAtTime(enhanced ? 140 : 110, now);
  sub.frequency.exponentialRampToValueAtTime(28, now + (enhanced ? 0.65 : 0.42));
  const subGain = ctx.createGain();
  subGain.gain.setValueAtTime(enhanced ? 0.85 : 0.55, now);
  subGain.gain.exponentialRampToValueAtTime(0.001, now + (enhanced ? 0.68 : 0.45));
  sub.connect(subGain).connect(master);
  sub.start(now);
  sub.stop(now + (enhanced ? 0.7 : 0.48));

  // Shimmering Infinity Stone harmonic chord
  if (enhanced) {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + 0.02 + i * 0.03);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.11, now + 0.02 + i * 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
      osc.connect(g).connect(master);
      osc.start(now + 0.02 + i * 0.03);
      osc.stop(now + 0.92);
    });
  }
}

/** 灭霸双刃大刀破风挥斩音效 */
export function playBladeSlashSound() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(sfxVolume * 0.7, now);
  master.connect(ctx.destination);

  const src = ctx.createBufferSource();
  src.buffer = makeNoiseBuffer(ctx, 0.36);
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(520, now);
  filter.frequency.exponentialRampToValueAtTime(2600, now + 0.14);
  filter.frequency.exponentialRampToValueAtTime(380, now + 0.34);
  filter.Q.setValueAtTime(3.2, now);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.01, now);
  g.gain.linearRampToValueAtTime(0.9, now + 0.08);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
  src.connect(filter).connect(g).connect(master);
  src.start(now);

  // Metallic ring
  const osc = ctx.createOscillator();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(980, now + 0.06);
  osc.frequency.exponentialRampToValueAtTime(420, now + 0.34);
  const og = ctx.createGain();
  og.gain.setValueAtTime(0.08, now + 0.06);
  og.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
  osc.connect(og).connect(master);
  osc.start(now + 0.06);
  osc.stop(now + 0.36);
}

/** 化灰飘散音效 */
export function playDustSound() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = makeNoiseBuffer(ctx, 0.9);
  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.setValueAtTime(1400, now);
  hp.frequency.linearRampToValueAtTime(4200, now + 0.85);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.01, now);
  g.gain.linearRampToValueAtTime(sfxVolume * 0.22, now + 0.15);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.88);
  src.connect(hp).connect(g).connect(ctx.destination);
  src.start(now);
}

/** 六宝石能量蓄满音效 */
export function playEnergyChargeSound() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const freqs = [261.63, 329.63, 392.0, 493.88, 587.33, 783.99];
  freqs.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    const t = now + i * 0.055;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.04, t + 0.42);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(sfxVolume * 0.14, t + 0.06);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.52);
    osc.connect(g).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.54);
  });
}

/** 小浣熊等离子手枪 Pew! */
export function playLaserSound() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(1450, now);
  osc.frequency.exponentialRampToValueAtTime(210, now + 0.18);
  const g = ctx.createGain();
  g.gain.setValueAtTime(sfxVolume * 0.24, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
  osc.connect(g).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.2);
}

/** 轻巧互动点击音效 */
export function playClickPopSound() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(520, now);
  osc.frequency.exponentialRampToValueAtTime(840, now + 0.06);
  const g = ctx.createGain();
  g.gain.setValueAtTime(sfxVolume * 0.18, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
  osc.connect(g).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.1);
}
