// Sound only: every effect and the music loop are synthesized with WebAudio,
// so the game ships no audio files and makes no network request. The context
// is created on the first user gesture; until then every call is a no-op.
export function createAudio() {
  let context = null;
  let master = null;
  let musicGain = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;

  // A minor-key lantern-bridge loop, original: low drum, plucked bass line and
  // a sparse pentatonic lead. Steps are eighth notes at 112 bpm.
  const BASS = [110, 0, 110, 0, 130.81, 0, 98, 0, 110, 0, 110, 0, 146.83, 130.81, 98, 0];
  const LEAD = [440, 0, 523.25, 0, 0, 659.25, 0, 523.25, 440, 0, 392, 0, 440, 0, 0, 0];

  function ensure() {
    if (context) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      context = new AC();
      master = context.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(context.destination);
      musicGain = context.createGain();
      musicGain.gain.value = 0.16;
      musicGain.connect(master);
    } catch {
      return false;
    }
    return true;
  }

  function tone(freq, dur, type, vol, slideTo, when = 0) {
    if (!context || muted) return;
    const t0 = context.currentTime + when;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, filterFreq, when = 0) {
    if (!context || muted) return;
    const t0 = context.currentTime + when;
    const len = Math.max(1, Math.floor(context.sampleRate * dur));
    const buffer = context.createBuffer(1, len, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = context.createBufferSource();
    src.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 0.8;
    const gain = context.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  function musicTick() {
    if (!context || muted) return;
    const step = musicStep % 16;
    const bar = Math.floor(musicStep / 16) % 4;
    if (step === 0 || step === 8) tone(55, 0.22, 'sine', 0.9, 40);
    if (step % 4 === 2) noise(0.05, 0.12, 6000);
    const bass = BASS[step];
    if (bass) tone(bass, 0.22, 'triangle', 0.5);
    if (bar >= 2) {
      const lead = LEAD[step];
      if (lead) tone(lead, 0.3, 'square', 0.08);
    }
    musicStep += 1;
  }

  return {
    unlock() {
      if (ensure() && context.state === 'suspended') context.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    get muted() {
      return muted;
    },
    startMusic() {
      if (!ensure() || musicTimer) return;
      musicTimer = window.setInterval(musicTick, (60 / 112 / 2) * 1000);
    },
    stopMusic() {
      if (musicTimer) window.clearInterval(musicTimer);
      musicTimer = null;
    },
    punch(heavy) {
      if (!ensure()) return;
      noise(heavy ? 0.14 : 0.09, heavy ? 0.7 : 0.5, heavy ? 900 : 1400);
      tone(heavy ? 160 : 220, 0.12, 'sine', 0.6, 55);
    },
    block() {
      if (!ensure()) return;
      tone(880, 0.07, 'square', 0.16);
      noise(0.05, 0.25, 3500);
    },
    whoosh() {
      if (!ensure()) return;
      noise(0.28, 0.35, 900);
      tone(300, 0.25, 'sawtooth', 0.08, 900);
    },
    jump() {
      if (!ensure()) return;
      tone(280, 0.14, 'sine', 0.25, 520);
    },
    dash() {
      if (!ensure()) return;
      noise(0.12, 0.2, 1800);
    },
    ko() {
      if (!ensure()) return;
      tone(90, 0.7, 'sine', 0.9, 35);
      noise(0.5, 0.6, 500);
      tone(523.25, 0.5, 'triangle', 0.25, 523.25, 0.1);
    },
    bell() {
      if (!ensure()) return;
      tone(1046.5, 0.9, 'sine', 0.35);
      tone(1568, 0.7, 'sine', 0.18, 0, 0.02);
    },
    super() {
      if (!ensure()) return;
      tone(220, 0.5, 'sawtooth', 0.3, 1760);
      noise(0.4, 0.4, 2500);
    },
    click() {
      if (!ensure()) return;
      tone(660, 0.06, 'square', 0.15);
    },
    round() {
      if (!ensure()) return;
      tone(392, 0.16, 'triangle', 0.3);
      tone(523.25, 0.24, 'triangle', 0.3, 0, 0.16);
    },
  };
}
