/** Two small pictures drawn in the page for the sample chat, so the photo choices can be tried without a chat of one's own. */
import type { ZipArchive } from './zip';

const W = 900, H = 640;
const rect = (ctx: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
const disc = (ctx: CanvasRenderingContext2D, color: string, x: number, y: number, r: number) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };

function beach(ctx: CanvasRenderingContext2D): void {
  const sky = ctx.createLinearGradient(0, 0, 0, 360); sky.addColorStop(0, '#7cc4e8'); sky.addColorStop(1, '#fde2b8');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 360); disc(ctx, '#fff3c4', 650, 230, 58);
  rect(ctx, '#2f8fb0', 0, 340, W, 150); rect(ctx, '#7fc9d6', 0, 455, W, 35); rect(ctx, '#edd3a0', 0, 490, W, 150);
  rect(ctx, '#f8fafc', 90, 250, 250, 240); rect(ctx, '#c2623d', 75, 225, 280, 32);
  for (let r = 0; r < 3; r += 1) for (let c = 0; c < 4; c += 1) rect(ctx, '#5b8fa8', 112 + c * 56, 280 + r * 66, 32, 40);
  ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(470, 560); ctx.quadraticCurveTo(500, 420, 480, 250); ctx.stroke();
  ctx.strokeStyle = '#2f7d4a'; ctx.lineWidth = 18; ctx.lineCap = 'round';
  for (const [x, y] of [[-120, 20], [-90, -60], [10, -90], [110, -40], [120, 40]] as const) { ctx.beginPath(); ctx.moveTo(480, 250); ctx.quadraticCurveTo(480 + x * 0.6, 250 + y * 1.2 - 24, 480 + x, 250 + y + 24); ctx.stroke(); }
}

function train(ctx: CanvasRenderingContext2D): void {
  rect(ctx, '#cfe8f5', 0, 0, W, 420); rect(ctx, '#8fbf7a', 0, 380, W, 260); rect(ctx, '#6b7280', 0, 520, W, 14); rect(ctx, '#6b7280', 0, 566, W, 14);
  for (let x = 0; x < W; x += 60) rect(ctx, '#7a5230', x, 534, 28, 32);
  rect(ctx, '#1d4e89', 60, 230, 780, 250); rect(ctx, '#f2c14e', 60, 400, 780, 26); rect(ctx, '#12355b', 60, 215, 780, 22);
  for (let x = 100; x < 800; x += 120) rect(ctx, '#e8f4fb', x, 275, 80, 84);
  for (let x = 140; x < 820; x += 160) { disc(ctx, '#1f2937', x, 495, 34); disc(ctx, '#9ca3af', x, 495, 14); }
}

const DRAW: Record<string, (ctx: CanvasRenderingContext2D) => void> = { 'IMG-20261013-WA0004.jpg': beach, 'IMG-20261102-WA0001.jpg': train };

/** The pictures of the sample chat, in the same shape as an opened zip. */
export const sampleZip = (): ZipArchive => ({
  names: Object.keys(DRAW),
  read: async (name) => {
    const draw = DRAW[name]; if (!draw) return null;
    const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
    draw(canvas.getContext('2d')!);
    return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
  },
});
