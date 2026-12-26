import { isMuted } from './soundSettings';

// Short game effects, synthesised in the browser: no sound files to download or license
let context: AudioContext | null = null;

function audio(): AudioContext | null {
  if (isMuted()) {
    return null;
  }
  const AudioContextClass = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) {
    return null;
  }
  try {
    context ??= new AudioContextClass();
  } catch {
    return null;
  }
  if (context.state === 'suspended') {
    context.resume().catch(() => {});
  }
  return context;
}

type Tone = {
  frequency: number;
  // To slide the pitch, e.g. down for a mistake
  frequencyEnd?: number;
  // Seconds from now
  start?: number;
  duration: number;
  type?: OscillatorType;
  volume?: number;
};

function play(c: AudioContext, { frequency, frequencyEnd, start = 0, duration, type = 'sine', volume = 0.2 }: Tone) {
  const at = c.currentTime + start;
  const oscillator = c.createOscillator();
  const gain = c.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, at);
  if (frequencyEnd) {
    oscillator.frequency.exponentialRampToValueAtTime(frequencyEnd, at + duration);
  }
  // A quick attack and a smooth fade, so the tones don't click
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  oscillator.connect(gain).connect(c.destination);
  oscillator.start(at);
  oscillator.stop(at + duration + 0.02);
}

// Each second of the last ten
export function playTick() {
  const c = audio();
  if (c) {
    play(c, { frequency: 1200, duration: 0.05, type: 'square', volume: 0.05 });
  }
}

// Ten seconds left: two short high beeps
export function playWarning() {
  const c = audio();
  if (c) {
    play(c, { frequency: 880, duration: 0.16, type: 'triangle', volume: 0.25 });
    play(c, { frequency: 880, start: 0.22, duration: 0.16, type: 'triangle', volume: 0.25 });
  }
}

// The experts got it: a rising major arpeggio
export function playCorrect() {
  const c = audio();
  if (c) {
    [523.25, 659.25, 783.99].forEach((frequency, i) =>
      play(c, { frequency, start: i * 0.1, duration: 0.18, type: 'triangle', volume: 0.22 }));
    play(c, { frequency: 1046.5, start: 0.3, duration: 0.5, type: 'triangle', volume: 0.22 });
  }
}

// A point to the viewers: a low falling buzz
export function playWrong() {
  const c = audio();
  if (c) {
    play(c, { frequency: 233, frequencyEnd: 110, duration: 0.55, type: 'sawtooth', volume: 0.12 });
    play(c, { frequency: 175, frequencyEnd: 82, start: 0.05, duration: 0.55, type: 'sawtooth', volume: 0.1 });
  }
}
