// Gentle Web Audio API synthesized sound effects for cards, whistle, goals, and UI clicks

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.08,
  delay = 0,
  freqEnd?: number
) {
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (freqEnd) {
    osc.frequency.exponentialRampToValueAtTime(freqEnd, now + duration);
  }

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export const soundFX = {
  click(muted: boolean) {
    if (muted) return;
    playTone(540, 0.055, 'triangle', 0.045, 0, 380);
  },

  cardFlip(muted: boolean) {
    if (muted) return;
    playTone(340, 0.11, 'sine', 0.06, 0, 620);
  },

  legendReveal(muted: boolean) {
    if (muted) return;
    playTone(523.25, 0.28, 'triangle', 0.08, 0);
    playTone(659.25, 0.28, 'triangle', 0.08, 0.08);
    playTone(783.99, 0.35, 'triangle', 0.09, 0.16);
    playTone(1046.5, 0.5, 'sine', 0.1, 0.24);
  },

  transfer(muted: boolean) {
    if (muted) return;
    playTone(587.33, 0.14, 'sine', 0.07, 0);
    playTone(880, 0.22, 'sine', 0.07, 0.09);
  },

  whistle(muted: boolean) {
    if (muted) return;
    playTone(2650, 0.18, 'sine', 0.05, 0, 2780);
    playTone(2720, 0.26, 'sine', 0.05, 0.21, 2600);
  },

  goal(muted: boolean) {
    if (muted) return;
    playTone(392, 0.22, 'sawtooth', 0.04, 0);
    playTone(493.88, 0.24, 'sawtooth', 0.04, 0.07);
    playTone(587.33, 0.3, 'triangle', 0.08, 0.14);
    playTone(783.99, 0.48, 'triangle', 0.09, 0.22);
  },

  penaltyKick(muted: boolean, scored: boolean) {
    if (muted) return;
    playTone(180, 0.09, 'triangle', 0.09, 0, 90);
    if (scored) {
      playTone(659.25, 0.25, 'triangle', 0.07, 0.14);
      playTone(987.77, 0.32, 'sine', 0.08, 0.22);
    } else {
      playTone(220, 0.25, 'sawtooth', 0.04, 0.14, 150);
    }
  },
};
