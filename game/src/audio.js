// Every sound the game makes, synthesized with the WebAudio API in code.
// No audio files: each effect is a few oscillators and envelopes, and the
// tune is a quiet plucked arpeggio that keeps time with the run.

const NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5]; // C5 pentatonic-ish
const TUNE = [0, 2, 4, 2, 5, 4, 2, 1, 0, 2, 4, 5, 4, 2, 0, 4];

export function createAudio() {
  let ctx = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, gain, when = 0, slideTo = null) {
    const ac = ensure();
    if (!ac || muted) return;
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, gain, low = 400) {
    const ac = ensure();
    if (!ac || muted) return;
    const t0 = ac.currentTime;
    const len = Math.floor(ac.sampleRate * dur);
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = low;
    const g = ac.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(ac.destination);
    src.start(t0);
  }

  return {
    /** Call from the first user gesture so the browser allows sound. */
    unlock() {
      const ac = ensure();
      if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
    },
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      if (muted) this.stopMusic();
      return muted;
    },
    jump() {
      tone(280, 0.16, 'sine', 0.16, 0, 620);
    },
    land() {
      noise(0.08, 0.1, 300);
    },
    corn() {
      tone(880, 0.09, 'triangle', 0.16);
      tone(1318, 0.14, 'triangle', 0.14, 0.07);
    },
    hit() {
      noise(0.22, 0.3, 500);
      tone(140, 0.25, 'sawtooth', 0.2, 0, 70);
    },
    stumble() {
      noise(0.14, 0.18, 350);
    },
    spotted() {
      tone(660, 0.12, 'square', 0.1);
      tone(660, 0.12, 'square', 0.1, 0.15);
      tone(880, 0.2, 'square', 0.12, 0.3);
    },
    stage() {
      tone(523, 0.12, 'triangle', 0.16);
      tone(659, 0.12, 'triangle', 0.16, 0.1);
      tone(784, 0.22, 'triangle', 0.18, 0.2);
    },
    click() {
      tone(700, 0.06, 'sine', 0.1);
    },
    caught() {
      tone(392, 0.3, 'sawtooth', 0.18, 0, 196);
      tone(196, 0.5, 'sawtooth', 0.18, 0.28, 98);
      noise(0.4, 0.12, 250);
    },
    escaped() {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, 'triangle', 0.18, i * 0.13));
      tone(1318, 0.5, 'triangle', 0.14, 0.55);
    },
    startMusic() {
      if (musicTimer || muted) return;
      musicStep = 0;
      musicTimer = setInterval(() => {
        if (muted) return;
        const note = NOTES[TUNE[musicStep % TUNE.length]];
        tone(note, 0.22, 'triangle', 0.045);
        if (musicStep % 4 === 0) tone(note / 2, 0.3, 'sine', 0.05);
        musicStep += 1;
      }, 240);
    },
    stopMusic() {
      if (musicTimer) {
        clearInterval(musicTimer);
        musicTimer = null;
      }
    },
  };
}
