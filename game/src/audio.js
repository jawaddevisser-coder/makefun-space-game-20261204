// Synthesised sound: no audio files, every beep is a WebAudio oscillator. Created lazily
// on the first player input, so headless screenshot runs stay silent and never fail.
export function createAudio() {
  const audio = { ctx: null, muted: false, thrustNodes: null };
  function context() {
    if (audio.ctx) return audio.ctx;
    try {
      const Ctor = window.AudioContext ?? window.webkitAudioContext;
      if (!Ctor) return null;
      audio.ctx = new Ctor();
    } catch {
      return null;
    }
    return audio.ctx;
  }
  function tone(freq, dur, type, gain, slideTo) {
    const ctx = context();
    if (!ctx || audio.muted) return;
    try {
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
      amp.gain.setValueAtTime(gain, ctx.currentTime);
      amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      osc.connect(amp).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch {
      // Sound is garnish: never let it break the game.
    }
  }
  return {
    unlock() {
      const ctx = context();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    scanTick() {
      tone(880, 0.08, 'sine', 0.05);
    },
    discovery() {
      tone(523, 0.16, 'sine', 0.09);
      setTimeout(() => tone(784, 0.22, 'sine', 0.09), 90);
      setTimeout(() => tone(1046, 0.3, 'sine', 0.07), 200);
    },
    harvest() {
      tone(220, 0.07, 'triangle', 0.06, 180);
    },
    trade() {
      tone(392, 0.12, 'square', 0.05, 523);
    },
    alarm() {
      tone(220, 0.25, 'sawtooth', 0.06, 160);
    },
    anomaly() {
      tone(110, 0.7, 'sine', 0.09, 880);
    },
    thrust(on) {
      const ctx = context();
      if (!ctx || audio.muted) return;
      try {
        if (on && !audio.thrustNodes) {
          const osc = ctx.createOscillator();
          const amp = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.value = 55;
          amp.gain.value = 0.02;
          const filter = ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.value = 240;
          osc.connect(filter).connect(amp).connect(ctx.destination);
          osc.start();
          audio.thrustNodes = { osc, amp };
        } else if (!on && audio.thrustNodes) {
          audio.thrustNodes.osc.stop();
          audio.thrustNodes = null;
        }
      } catch {
        audio.thrustNodes = null;
      }
    },
  };
}
