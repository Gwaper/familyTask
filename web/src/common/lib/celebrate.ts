/** Sons synthétisés (Web Audio, aucun fichier) et confettis sur canvas. */

let audio: AudioContext | undefined;

function audioContext(): AudioContext | undefined {
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') void audio.resume();
  } catch {
    return undefined; // pas de son sur cet appareil
  }
  return audio;
}

function playNotes(frequencies: number[], step: number, delay = 0): void {
  const ctx = audioContext();
  if (!ctx) return;
  frequencies.forEach((frequency, i) => {
    const start = ctx.currentTime + delay + i * step;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.3, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.45);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.5);
  });
}

const C5 = 523.25, E5 = 659.25, G5 = 783.99, C6 = 1046.5;

export const playDoneSound = () => playNotes([C5, E5, G5], 0.09);
/** Petit « tic » pendant le tirage au sort. */
export const playTickSound = () => playNotes([C6], 0);
/** Un dé s'arrête : deux notes qui montent. */
export const playLandSound = () => playNotes([G5, C6], 0.08);
export const playAllDoneSound = () => playNotes([C5, E5, G5, C6, G5, C6], 0.13);

/** Après le son de la tâche finie : une fleur pousse (notes qui montent), un cadenas s'ouvre (« clic-clac »). */
export const playGrowSound = () => playNotes([G5, C6, 1318.5], 0.12, 0.4);
export const playUnlockSound = () => playNotes([1568, 1046.5], 0.1, 0.4);

/** Claquement de mains : un souffle de bruit très court. */
export function playClapSound(): void {
  const ctx = audioContext();
  if (!ctx) return;
  const length = Math.floor(ctx.sampleRate * 0.15);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 4 * 0.6;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.connect(ctx.destination);
  source.start();
}

/** Petit « miaou » : une note qui monte puis redescend. */
export function playMeowSound(): void {
  const ctx = audioContext();
  if (!ctx) return;
  const start = ctx.currentTime + 0.35; // après le son de la tâche finie
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(520, start);
  osc.frequency.exponentialRampToValueAtTime(920, start + 0.18);
  osc.frequency.exponentialRampToValueAtTime(480, start + 0.55);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(0.25, start + 0.08);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.6);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + 0.65);
}

const CONFETTI_COLORS = ['#ffcf33', '#4f7cff', '#22a55a', '#ff8a3d', '#b061ff', '#2ec4d6'];
const CONFETTI_MS = 4000;
const BURST_MS = 1400;

interface Piece {
  x: number; y: number; vx: number; vy: number; size: number; angle: number; spin: number; color: string;
}

/** Anime des confettis sur un canvas plein écran ; `gravity` les fait retomber (gerbe). */
function animate(pieces: Piece[], durationMs: number, gravity: number): void {
  const canvas = document.createElement('canvas');
  canvas.className = 'confetti';
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  document.body.append(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas.remove();

  const startedAt = performance.now();
  const frame = (now: number) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of pieces) {
      p.vy += gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.angle += p.spin;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.restore();
    }
    if (now - startedAt < durationMs) requestAnimationFrame(frame);
    else canvas.remove();
  };
  requestAnimationFrame(frame);
}

const piece = (i: number, x: number, y: number, vx: number, vy: number): Piece => ({
  x, y, vx, vy,
  size: 8 + Math.random() * 10,
  angle: Math.random() * Math.PI,
  spin: (Math.random() - 0.5) * 0.3,
  color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
});

/** Pluie de confettis sur tout l'écran (toutes les tâches finies). */
export function launchConfetti(): void {
  const pieces = Array.from({ length: 180 }, (_, i) =>
    piece(i, Math.random() * window.innerWidth, -20 - Math.random() * window.innerHeight * 0.5,
      (Math.random() - 0.5) * 4, 2 + Math.random() * 4));
  animate(pieces, CONFETTI_MS, 0);
}

/** Gerbe de confettis qui jaillit d'un point (un dé qui s'arrête). */
export function burstConfetti(x: number, y: number): void {
  const pieces = Array.from({ length: 70 }, (_, i) => {
    const angle = Math.random() * Math.PI * 2;
    const speed = 5 + Math.random() * 7;
    return piece(i, x, y, Math.cos(angle) * speed, Math.sin(angle) * speed - 4);
  });
  animate(pieces, BURST_MS, 0.35);
}
