/**
 * Teaching aids that are stamped onto the board: number line, graph axes, clock, fraction circle and bar, ruler and protractor.
 * Each is drawn from a few numbers, so it stays sharp at any size and can be undone like a pen stroke.
 */
export type AidKind = 'numberline' | 'graph' | 'clock' | 'fraction' | 'bar' | 'ruler' | 'protractor';
export type AidSize = 'small' | 'medium' | 'large';
/** n and m mean different things per aid: parts and shaded parts, or hour and minute. */
export interface AidSpec { kind: AidKind; n: number; m: number; size: AidSize }
export const AID_KINDS: AidKind[] = ['numberline', 'graph', 'clock', 'fraction', 'bar', 'ruler', 'protractor'];
export const AID_SHARE: Record<AidSize, number> = { small: 0.22, medium: 0.34, large: 0.46 };

const rad = (degrees: number) => (degrees * Math.PI) / 180;

/** Draws `aid` centred on (x, y). `w` and `h` are the board size, so the aid is made smaller instead of running off the edge. */
export function drawAid(ctx: CanvasRenderingContext2D, aid: AidSpec, x: number, y: number, w: number, h: number, color: string, lineWidth: number): void {
  const base = Math.min(w, h) * AID_SHARE[aid.size];
  const room = Math.max(20, Math.min(x, w - x, y, h - y) - 8);
  const wide = aid.kind === 'numberline' || aid.kind === 'bar' || aid.kind === 'ruler';
  const s = wide ? Math.max(30, Math.min(base * 1.5, Math.min(x, w - x) - 8)) : Math.min(base, room);
  const lw = Math.max(2, lineWidth * 0.45);
  ctx.save();
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const font = (px: number, weight = 'bold') => { ctx.font = `${weight} ${Math.max(10, Math.round(px))}px system-ui, sans-serif`; };
  const arrow = (x1: number, y1: number, x2: number, y2: number, head: number) => {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    const angle = Math.atan2(y2 - y1, x2 - x1);
    ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - head * Math.cos(angle - 0.45), y2 - head * Math.sin(angle - 0.45)); ctx.moveTo(x2, y2); ctx.lineTo(x2 - head * Math.cos(angle + 0.45), y2 - head * Math.sin(angle + 0.45)); ctx.stroke();
  };

  if (aid.kind === 'numberline') {
    const unit = (2 * s) / 21; font(unit * 0.5);
    arrow(x - s, y, x + s, y, unit * 0.5); arrow(x + s, y, x - s, y, unit * 0.5);
    for (let k = -10; k <= 10; k += 1) {
      const px = x + k * unit; const tall = k % 5 === 0;
      ctx.beginPath(); ctx.moveTo(px, y - (tall ? unit * 0.35 : unit * 0.2)); ctx.lineTo(px, y + (tall ? unit * 0.35 : unit * 0.2)); ctx.stroke();
      if (k % (unit < 24 ? 5 : 1) === 0) ctx.fillText(String(k), px, y + unit * 0.85);
    }
  } else if (aid.kind === 'graph') {
    const unit = s / 5.5; font(unit * 0.38, 'normal');
    ctx.save(); ctx.globalAlpha = 0.28; ctx.lineWidth = Math.max(1, lw * 0.5);
    for (let k = -5; k <= 5; k += 1) { ctx.beginPath(); ctx.moveTo(x + k * unit, y - s); ctx.lineTo(x + k * unit, y + s); ctx.moveTo(x - s, y + k * unit); ctx.lineTo(x + s, y + k * unit); ctx.stroke(); }
    ctx.restore();
    arrow(x - s, y, x + s, y, unit * 0.45); arrow(x, y + s, x, y - s, unit * 0.45);
    for (let k = -5; k <= 5; k += 1) { if (k === 0) continue; ctx.fillText(String(k), x + k * unit, y + unit * 0.45); ctx.fillText(String(k), x - unit * 0.45, y - k * unit); }
    font(unit * 0.5); ctx.fillText('x', x + s - unit * 0.3, y - unit * 0.55); ctx.fillText('y', x + unit * 0.55, y - s + unit * 0.3);
  } else if (aid.kind === 'clock') {
    ctx.beginPath(); ctx.arc(x, y, s, 0, Math.PI * 2); ctx.stroke();
    font(s * 0.2);
    for (let k = 1; k <= 12; k += 1) { const a = rad(k * 30 - 90); ctx.fillText(String(k), x + Math.cos(a) * s * 0.8, y + Math.sin(a) * s * 0.8); }
    for (let k = 0; k < 60; k += 1) { const a = rad(k * 6 - 90); const inner = k % 5 === 0 ? 0.93 : 0.96; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * s * inner, y + Math.sin(a) * s * inner); ctx.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s); ctx.stroke(); }
    const hourAngle = rad(((aid.n % 12) + aid.m / 60) * 30 - 90); const minuteAngle = rad(aid.m * 6 - 90);
    ctx.lineWidth = lw * 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(hourAngle) * s * 0.5, y + Math.sin(hourAngle) * s * 0.5); ctx.stroke();
    ctx.lineWidth = lw * 1.2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(minuteAngle) * s * 0.72, y + Math.sin(minuteAngle) * s * 0.72); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, lw * 1.6, 0, Math.PI * 2); ctx.fill();
  } else if (aid.kind === 'fraction') {
    const parts = Math.max(2, aid.n), shaded = Math.min(parts, Math.max(0, aid.m));
    for (let k = 0; k < parts; k += 1) {
      const a0 = rad((360 / parts) * k - 90), a1 = rad((360 / parts) * (k + 1) - 90);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, s, a0, a1); ctx.closePath();
      if (k < shaded) { ctx.save(); ctx.globalAlpha = 0.35; ctx.fill(); ctx.restore(); }
      ctx.stroke();
    }
    font(s * 0.26); ctx.fillText(`${shaded}/${parts}`, x, y + s + s * 0.22);
  } else if (aid.kind === 'bar') {
    const parts = Math.max(2, aid.n), shaded = Math.min(parts, Math.max(0, aid.m)); const height = s * 0.3; const cell = (2 * s) / parts;
    for (let k = 0; k < parts; k += 1) {
      if (k < shaded) { ctx.save(); ctx.globalAlpha = 0.35; ctx.fillRect(x - s + k * cell, y - height / 2, cell, height); ctx.restore(); }
      ctx.strokeRect(x - s + k * cell, y - height / 2, cell, height);
    }
    font(Math.min(s * 0.16, 40)); ctx.fillText(`${shaded}/${parts}`, x, y + height / 2 + Math.min(s * 0.16, 40));
  } else if (aid.kind === 'ruler') {
    const length = 2 * s; const height = s * 0.28; const cm = 15; const step = length / cm;
    ctx.save(); ctx.globalAlpha = 0.12; ctx.fillRect(x - s, y - height / 2, length, height); ctx.restore();
    ctx.strokeRect(x - s, y - height / 2, length, height); font(step * 0.38);
    for (let k = 0; k <= cm * 10; k += 1) {
      const px = x - s + (k * step) / 10; const len = k % 10 === 0 ? 0.42 : k % 5 === 0 ? 0.3 : 0.18;
      ctx.beginPath(); ctx.moveTo(px, y - height / 2); ctx.lineTo(px, y - height / 2 + height * len); ctx.stroke();
      if (k % 10 === 0) ctx.fillText(String(k / 10), px, y - height / 2 + height * 0.68);
    }
  } else {
    ctx.beginPath(); ctx.arc(x, y + s / 2, s, Math.PI, 0); ctx.closePath(); ctx.stroke();
    font(s * 0.08, 'normal');
    for (let d = 0; d <= 180; d += 5) {
      const a = rad(180 - d); const len = d % 10 === 0 ? 0.1 : 0.05;
      ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * s, y + s / 2 - Math.sin(a) * s); ctx.lineTo(x + Math.cos(a) * s * (1 - len), y + s / 2 - Math.sin(a) * s * (1 - len)); ctx.stroke();
      if (d % 30 === 0) ctx.fillText(String(d), x + Math.cos(a) * s * 0.78, y + s / 2 - Math.sin(a) * s * 0.78);
    }
    ctx.beginPath(); ctx.arc(x, y + s / 2, lw * 1.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
