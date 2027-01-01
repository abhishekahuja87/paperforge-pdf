import { spoken, type Counter, type TokenBoard } from './token';

/** The bell and the voice of a token call. The voice is the one that is built into the device; nothing is sent by this page. */
let audio: AudioContext | null = null;
function tone(context: AudioContext, frequency: number, at: number, length: number, loud: number): void {
  for (const [part, share] of [[1, 1], [2, 0.35], [3, 0.12]] as const) {
    const wave = context.createOscillator(), gain = context.createGain(); wave.frequency.value = frequency * part;
    gain.gain.setValueAtTime(0.0001, at); gain.gain.exponentialRampToValueAtTime(loud * share, at + 0.015); gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    wave.connect(gain).connect(context.destination); wave.start(at); wave.stop(at + length + 0.05);
  }
}
/** Plays the bell and tells how many seconds it takes. */
export function ring(chime: TokenBoard['chime']): number {
  if (chime === 'none') return 0;
  try {
    audio ??= new AudioContext(); if (audio.state === 'suspended') void audio.resume(); const at = audio.currentTime + 0.02;
    if (chime === 'bell') { tone(audio, 659, at, 0.9, 0.3); tone(audio, 523, at + 0.45, 1.3, 0.3); return 1.3; }
    tone(audio, 988, at, 0.5, 0.28); return 0.5;
  } catch { return 0; }
}

export const voicesNow = (): SpeechSynthesisVoice[] => ('speechSynthesis' in window ? window.speechSynthesis.getVoices() : []);
/** The best voice for a language: the same country first, then the same language; a voice inside the device before one from the internet. */
export function voiceFor(lang: string, voices = voicesNow()): SpeechSynthesisVoice | undefined {
  const same = (voice: SpeechSynthesisVoice) => voice.lang.replace('_', '-').toLowerCase(), wanted = lang.toLowerCase(), family = wanted.split('-')[0]!;
  const fits = voices.filter((voice) => same(voice).split('-')[0] === family);
  return fits.sort((a, b) => Number(same(b) === wanted) * 2 + Number(b.localService) - Number(same(a) === wanted) * 2 - Number(a.localService))[0];
}
let turn = 0;
export function announce(board: TokenBoard, counter: Counter): void {
  const mine = ++turn, wait = ring(board.chime); if (!board.voice || !('speechSynthesis' in window) || !counter.current) return;
  const speech = window.speechSynthesis; speech.cancel();
  window.setTimeout(() => {
    if (mine !== turn) return; const voices = voicesNow();
    for (let round = 0; round < board.repeat; round += 1) for (const lang of board.langs) {
      const voice = voiceFor(lang, voices); if (!voice && voices.length) continue; // no voice for this language: the bell has already rung
      const words = new SpeechSynthesisUtterance(spoken(board, counter, lang)); words.lang = voice?.lang ?? lang; if (voice) words.voice = voice; words.rate = 0.88; speech.speak(words);
    }
  }, wait * 1000);
}
