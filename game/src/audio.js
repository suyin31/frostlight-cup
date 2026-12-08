// All sounds are synthesised with WebAudio: a kick thump, the referee's whistle
// and a crowd that swells into a roar. No audio files ship in game/, so nothing
// loads over the network. Every call is guarded: with no user gesture yet the
// context stays suspended and the calls do nothing.
export function createSound() {
  let context = null;
  let master = null;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.5;
      master.connect(context.destination);
    } catch {
      return null;
    }
    return context;
  }

  function unlock() {
    const ctx = ensure();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  function tone(frequency, seconds, type, volume, when = 0) {
    const ctx = ensure();
    if (!ctx || !master) return;
    const start = ctx.currentTime + when;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(start);
    oscillator.stop(start + seconds + 0.02);
  }

  function noise(seconds, volume, lowpass) {
    const ctx = ensure();
    if (!ctx || !master) return;
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start();
  }

  return {
    unlock,
    playKick(power = 1) {
      tone(140 + power * 60, 0.09, 'sine', 0.5 * power);
      noise(0.06, 0.25, 900);
    },
    playWhistle(blasts = 1) {
      for (let i = 0; i < blasts; i += 1) {
        tone(2350, 0.22, 'square', 0.12, i * 0.3);
        tone(2480, 0.22, 'square', 0.08, i * 0.3);
      }
    },
    playCrowdCheer() {
      noise(1.6, 0.5, 1400);
      tone(520, 0.5, 'triangle', 0.08);
      tone(660, 0.5, 'triangle', 0.06, 0.1);
    },
    playGoalRoar() {
      noise(2.4, 0.7, 1800);
      tone(392, 0.7, 'triangle', 0.1);
      tone(523, 0.7, 'triangle', 0.1, 0.12);
      tone(659, 0.9, 'triangle', 0.1, 0.24);
    },
  };
}
