// Small synthesised sounds, WebAudio only, no files. Each sound is a list of
// notes — [frequency, delay, length, wave shape, volume] — played through one
// small player, so adding a sound means adding a row. Nothing sounds until the
// player first interacts, so the browser's autoplay rules are respected.

let ctx = null;

/** Open the audio context on first use; null where audio is unavailable. */
export function audio() {
  if (ctx) return ctx;
  try {
    const Make = window.AudioContext || window.webkitAudioContext;
    if (!Make) return null;
    ctx = new Make();
  } catch {
    return null;
  }
  return ctx;
}

/** One short oscillator note: frequency, start, length, wave shape, volume. */
function tone(context, freq, at, len, shape, vol) {
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.type = shape;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(vol, at + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + len);
  osc.connect(gain);
  gain.connect(context.destination);
  osc.start(at);
  osc.stop(at + len + 0.05);
}

/** Every sound as its notes: a double blip, a rising pair, a wooden knock,
// a soft note for Anselm's voice, and a slow major arpeggio for the lit lamp. */
const SOUND_NOTES = {
  click: [[700, 0, 0.05, 'triangle', 0.11], [940, 0.05, 0.05, 'triangle', 0.08]],
  pickup: [[587, 0, 0.12, 'sine', 0.13], [880, 0.1, 0.2, 'sine', 0.13]],
  unlock: [[200, 0, 0.14, 'square', 0.09], [140, 0.11, 0.2, 'square', 0.09]],
  talk: [[470, 0, 0.07, 'sine', 0.06]],
  win: [[587, 0, 0.32, 'sine', 0.11], [740, 0.14, 0.32, 'sine', 0.11], [880, 0.28, 0.42, 'sine', 0.11], [1175, 0.42, 0.55, 'sine', 0.09]],
};

/** Play one named sound; silent when audio is unavailable or still locked. */
export function play(name) {
  const context = audio();
  if (!context || context.state === 'suspended') return;
  const notes = SOUND_NOTES[name];
  if (!notes) return;
  try {
    for (const [freq, delay, len, shape, vol] of notes) {
      tone(context, freq, context.currentTime + delay, len, shape, vol);
    }
  } catch {
    // A sound that fails to play never stops the game.
  }
}
