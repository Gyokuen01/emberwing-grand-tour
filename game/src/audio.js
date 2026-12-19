// Small WebAudio engine, wind and chime sounds. No audio files, no network.
export function createAudio() {
  let ctx = null, engineOsc = null, engineGain = null, windGain = null, muted = false;
  function ensure() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    engineOsc = ctx.createOscillator();
    engineOsc.type = "sawtooth";
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass"; filter.frequency.value = 620;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engineOsc.connect(filter); filter.connect(engineGain); engineGain.connect(ctx.destination);
    engineOsc.start();
    const noise = ctx.createBufferSource();
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noise.buffer = buffer; noise.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = "bandpass"; band.frequency.value = 900; band.Q.value = 0.6;
    windGain = ctx.createGain(); windGain.gain.value = 0;
    noise.connect(band); band.connect(windGain); windGain.connect(ctx.destination);
    noise.start();
    return true;
  }
  function tone(freq, dur, type, vol, when) {
    if (!ctx || muted) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = ctx.currentTime + (when || 0);
    osc.type = type || "sine"; osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol || 0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  }
  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; if (muted && engineGain) engineGain.gain.value = 0; return muted; },
    get muted() { return muted; },
    update(plane, flying) {
      if (!ctx || muted) return;
      const target = flying ? 0.015 + plane.throttle * 0.055 : 0;
      engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.12);
      engineOsc.frequency.setTargetAtTime(52 + plane.throttle * 96 + plane.speed * 0.35, ctx.currentTime, 0.1);
      windGain.gain.setTargetAtTime(flying ? Math.min(0.05, plane.speed * 0.0007) : 0, ctx.currentTime, 0.2);
    },
    ring() { tone(880, 0.28, "sine", 0.14); tone(1318, 0.4, "sine", 0.12, 0.09); },
    touchdown() { tone(140, 0.22, "triangle", 0.18); tone(92, 0.3, "triangle", 0.14, 0.05); },
    crash() { tone(70, 0.7, "sawtooth", 0.16); tone(46, 0.9, "triangle", 0.18, 0.08); },
    fanfare() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.42, "triangle", 0.13, i * 0.13)); },
    click() { tone(660, 0.08, "sine", 0.07); },
  };
}
