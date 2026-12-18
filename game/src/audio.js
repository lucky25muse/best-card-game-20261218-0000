// All sound is synthesised live with the Web Audio API: no audio files, no network. The context is
// created lazily on the first user gesture (browsers refuse one before that) and every call is
// wrapped so a browser without Web Audio simply plays in silence.

export function createAudio() {
  let ctx = null;
  let enabled = true;

  function ensure() {
    if (!enabled) return null;
    try {
      if (!ctx) {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        if (!Ctor) return null;
        ctx = new Ctor();
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    } catch {
      return null;
    }
  }

  function tone({ freq, to, dur, type, gain, delay }) {
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + (delay || 0);
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (to) osc.frequency.exponentialRampToValueAtTime(Math.max(30, to), t0 + dur);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(gain || 0.08, t0 + 0.02);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  function noise({ dur, gain, delay }) {
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + (delay || 0);
    const length = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buffer = ac.createBuffer(1, length, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const src = ac.createBufferSource();
    const amp = ac.createGain();
    amp.gain.value = gain || 0.07;
    src.buffer = buffer;
    src.connect(amp).connect(ac.destination);
    src.start(t0);
  }

  return {
    get enabled() {
      return enabled;
    },
    unlock() {
      ensure();
    },
    toggle() {
      enabled = !enabled;
      return enabled;
    },
    select() {
      tone({ freq: 520, to: 640, dur: 0.07, type: 'triangle', gain: 0.05 });
    },
    hover() {
      tone({ freq: 380, dur: 0.035, type: 'sine', gain: 0.025 });
    },
    cast() {
      tone({ freq: 340, to: 700, dur: 0.16, type: 'triangle', gain: 0.09 });
      noise({ dur: 0.1, gain: 0.04, delay: 0.02 });
    },
    strike() {
      tone({ freq: 180, to: 70, dur: 0.24, type: 'sawtooth', gain: 0.1 });
      noise({ dur: 0.16, gain: 0.09 });
    },
    ward() {
      tone({ freq: 440, to: 660, dur: 0.22, type: 'sine', gain: 0.07 });
      tone({ freq: 660, to: 880, dur: 0.28, type: 'sine', gain: 0.05, delay: 0.07 });
    },
    heal() {
      tone({ freq: 523, dur: 0.16, type: 'sine', gain: 0.06 });
      tone({ freq: 659, dur: 0.18, type: 'sine', gain: 0.06, delay: 0.09 });
      tone({ freq: 784, dur: 0.26, type: 'sine', gain: 0.06, delay: 0.18 });
    },
    endTurn() {
      tone({ freq: 300, to: 220, dur: 0.12, type: 'triangle', gain: 0.05 });
    },
    win() {
      [523, 659, 784, 1047].forEach((f, i) => tone({ freq: f, dur: 0.34, type: 'triangle', gain: 0.08, delay: i * 0.12 }));
    },
    lose() {
      [392, 330, 262, 196].forEach((f, i) => tone({ freq: f, dur: 0.4, type: 'sine', gain: 0.08, delay: i * 0.14 }));
    },
  };
}
