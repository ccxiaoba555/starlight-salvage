// All sound is synthesized with WebAudio at run time: no audio files, no network.
// A pickup blip that climbs in pitch with the combo, a hit thud, a near-miss
// sweep, a dash whoosh, a wave fanfare, and a quiet bass pulse under play.

export function createAudio() {
  let context = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;

  function ensure() {
    if (!context) {
      const Ctor = window.AudioContext ?? window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    }
    if (context.state === 'suspended') void context.resume();
    return context;
  }

  function tone({ freq = 440, freqEnd = null, type = 'sine', seconds = 0.12, gain = 0.12, when = 0 }) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const start = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (freqEnd !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(freqEnd, 1), start + seconds);
    amp.gain.setValueAtTime(gain, start);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(amp).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }

  function noise({ seconds = 0.2, gain = 0.15, freq = 1200, when = 0 }) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const start = ctx.currentTime + when;
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(gain, start);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    source.connect(filter).connect(amp).connect(ctx.destination);
    source.start(start);
  }

  const api = {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    pickup(combo) {
      const base = 520 * Math.pow(1.059, Math.min(combo, 8));
      tone({ freq: base, freqEnd: base * 1.5, type: 'sine', seconds: 0.09, gain: 0.1 });
      tone({ freq: base * 2, type: 'triangle', seconds: 0.06, gain: 0.05, when: 0.02 });
    },
    golden() {
      [660, 830, 990].forEach((freq, i) => tone({ freq, type: 'triangle', seconds: 0.12, gain: 0.09, when: i * 0.05 }));
    },
    hit() {
      tone({ freq: 160, freqEnd: 40, type: 'sawtooth', seconds: 0.3, gain: 0.2 });
      noise({ seconds: 0.25, gain: 0.18, freq: 500 });
    },
    nearMiss() {
      noise({ seconds: 0.18, gain: 0.08, freq: 2400 });
      tone({ freq: 880, freqEnd: 1320, type: 'sine', seconds: 0.1, gain: 0.05 });
    },
    dash() {
      noise({ seconds: 0.16, gain: 0.1, freq: 1800 });
    },
    powerup() {
      [520, 660, 780].forEach((freq, i) => tone({ freq, type: 'sine', seconds: 0.1, gain: 0.08, when: i * 0.06 }));
    },
    waveClear() {
      [523, 659, 784, 1047].forEach((freq, i) => tone({ freq, type: 'triangle', seconds: 0.16, gain: 0.1, when: i * 0.07 }));
    },
    gameOver() {
      [392, 330, 262, 196].forEach((freq, i) => tone({ freq, type: 'sawtooth', seconds: 0.22, gain: 0.08, when: i * 0.14 }));
    },
    startMusic() {
      if (musicTimer !== null) return;
      const bass = [55, 55, 65.4, 49];
      musicTimer = window.setInterval(() => {
        if (muted) return;
        const freq = bass[musicStep % bass.length];
        tone({ freq, type: 'triangle', seconds: 0.5, gain: 0.045 });
        if (musicStep % 2 === 0) tone({ freq: freq * 4, type: 'sine', seconds: 0.2, gain: 0.02 });
        musicStep += 1;
      }, 500);
    },
    stopMusic() {
      if (musicTimer !== null) {
        window.clearInterval(musicTimer);
        musicTimer = null;
      }
    },
  };
  return api;
}
