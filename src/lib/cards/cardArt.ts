/**
 * The shapes and lines of the designs that look like printed cards (diagonals, chevrons, waves, rings, lattices).
 * A painter only draws shapes. It also says where the text goes (a `Zone`), so the renderer can draw the name, brand, contact
 * lines and QR code the same way for every design, flip the whole design left to right, or leave the shapes out.
 */
import { shade, tint } from '../careers/resumeTemplates';
import type { ArtLayout } from './cardTemplates';

/** What a block of text sits on, so its colour can be chosen to read well. 'mix' is both the paper and the accent. */
export type Bg = 'page' | 'accent' | 'second' | 'mix';
export type Align3 = 'left' | 'center' | 'right';
export type MarkShape = 'circle' | 'hex' | 'square' | 'diamond';
type Ctx = CanvasRenderingContext2D;

export interface Zone {
  /** The person: name, job title and, when there is no brand block, the company and the line under it. */
  name?: { x: number; y: number; align: Align3; w: number; bg: Bg; size?: number; wrap?: boolean; accent?: boolean; rule?: boolean };
  /** The company and the line under it. */
  brand?: { x: number; y: number; align: Align3; w: number; bg: Bg; size?: number; tracking?: number; accent?: boolean };
  /** A shape holding the initials. */
  mark?: { cx: number; cy: number; r: number; shape: MarkShape; fill?: Bg; stroke?: Bg; on: Bg };
  contacts: { x: number; x2?: number; bottom: number; bottomQr?: number; mid?: number; span?: number; top?: number; align: Align3; w: number; bg: Bg; cols?: 2; below?: boolean; icon?: { fill: Bg; ink: Bg } };
  qr: { cx: number; cy: number };
}

export interface ArtCtx {
  ctx: Ctx;
  W: number;
  H: number;
  page: string;
  accent: string;
  second: string;
  pad: number;
  /** Runs a drawing function, or skips it when the shapes are switched off; flips it when the sides are swapped. */
  paint: (draw: (c: Ctx) => void) => void;
  /** Sets the fill (or stroke) to the accent: one colour or a gradient over the given box. */
  fillA: (c: Ctx, x: number, y: number, w: number, h: number) => void;
  strokeA: (c: Ctx, x: number, y: number, w: number, h: number) => void;
}

const channels = (hex: string): [number, number, number] => {
  const clean = hex.replace('#', '');
  return [parseInt(clean.slice(0, 2), 16), parseInt(clean.slice(2, 4), 16), parseInt(clean.slice(4, 6), 16)];
};
const toHex = (parts: number[]) => `#${parts.map((value) => Math.round(Math.min(255, Math.max(0, value))).toString(16).padStart(2, '0')).join('')}`;
/** A colour part of the way from `a` to `b`. */
export const mixHex = (a: string, b: string, t: number): string => {
  const x = channels(a);
  const y = channels(b);
  return toHex([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]);
};

const luminance = (hex: string) => { const [r, g, b] = channels(hex).map((v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }) as [number, number, number]; return 0.2126 * r + 0.7152 * g + 0.0722 * b; };

const poly = (c: Ctx, points: [number, number][]) => {
  c.beginPath();
  points.forEach(([x, y], index) => (index ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
};

type Painter = (a: ArtCtx) => Zone;

const PAINTERS: Record<ArtLayout, Painter> = {
  // Diagonal colour split, ringed initials in the middle, name centred, details in the lower corners.
  diag: (a) => {
    const { W, H, page, accent, pad } = a;
    // When the paper and the colour are far apart (a dark paper with gold), the text sits on soft panels so it never straddles them.
    const split = Math.abs(luminance(page) - luminance(accent)) > 0.3;
    a.paint((c) => {
      a.fillA(c, 0, 0, W, H);
      poly(c, [[0, H], [W, 0], [W, H]]);
      c.fill();
      if (split) {
        c.fillStyle = page; c.globalAlpha = 0.9;
        c.beginPath(); c.roundRect(120, 252, W - 240, 200, 22); c.fill();
        c.beginPath(); c.roundRect(pad - 20, 452, W - 2 * pad + 40, 128, 18); c.fill();
        c.globalAlpha = 1;
      }
    });
    return {
      mark: { cx: W / 2, cy: 150, r: 54, shape: 'circle', stroke: 'second', on: 'mix' },
      name: { x: W / 2, y: 312, align: 'center', w: 780, bg: split ? 'page' : 'mix', size: 58, wrap: true },
      contacts: { x: pad, x2: W - pad, bottom: H - 50, align: 'left', w: 440, bg: split ? 'page' : 'mix', cols: 2 },
      qr: { cx: 112, cy: 112 },
    };
  },

  // Two chevron lines of gold on a dark card.
  chevron: (a) => {
    const { H, accent, pad } = a;
    a.paint((c) => {
      a.strokeA(c, 440, 0, 560, H);
      c.lineWidth = 11; c.lineJoin = 'miter'; c.lineCap = 'butt';
      [0, 230].forEach((dx) => { c.beginPath(); c.moveTo(470 + dx, -12); c.lineTo(740 + dx, H / 2); c.lineTo(470 + dx, H + 12); c.stroke(); });
      c.strokeStyle = tint(accent, 0.55); c.lineWidth = 3;
      c.beginPath(); c.moveTo(492, -12); c.lineTo(762, H / 2); c.lineTo(492, H + 12); c.stroke();
    });
    return {
      brand: { x: pad, y: 96, align: 'left', w: 380, bg: 'page', size: 26, tracking: 2, accent: true },
      name: { x: pad, y: 230, align: 'left', w: 390, bg: 'page', size: 56, wrap: true },
      contacts: { x: pad, bottom: H - 52, align: 'left', w: 400, bg: 'page', below: true },
      qr: { cx: 822, cy: 300 },
    };
  },

  // Dark on the left, a colour block on the right with an arrow-shaped edge; the details sit on the colour.
  angle: (a) => {
    const { W, H, accent, pad } = a;
    a.paint((c) => {
      a.fillA(c, 430, 0, W - 430, H);
      poly(c, [[610, 0], [W, 0], [W, H], [610, H], [430, 300]]);
      c.fill();
      a.strokeA(c, 394, 0, 200, H);
      c.lineWidth = 6; c.beginPath(); c.moveTo(574, 0); c.lineTo(394, 300); c.lineTo(574, H); c.stroke();
      c.strokeStyle = tint(accent, 0.35); c.lineWidth = 2; c.beginPath(); c.moveTo(556, 0); c.lineTo(376, 300); c.lineTo(556, H); c.stroke();
    });
    return {
      brand: { x: pad, y: 88, align: 'left', w: 340, bg: 'page', size: 26, tracking: 2, accent: true },
      name: { x: pad, y: 250, align: 'left', w: 330, bg: 'page', size: 56, wrap: true },
      contacts: { x: 560, bottom: 470, mid: 318, span: 215, align: 'left', w: W - 560 - 46, bg: 'accent', icon: { fill: 'second', ink: 'accent' } },
      qr: { cx: W - 110, cy: 100 },
    };
  },

  // A curved wave of colour on the right (a lighter wave behind it), a brand mark on it, details on the left.
  swoosh: (a) => {
    const { W, H, second, page, pad } = a;
    const wave = (c: Ctx, dx: number, close: boolean) => {
      c.beginPath();
      c.moveTo(690 + dx, 0);
      c.bezierCurveTo(610 + dx, 150, 800 + dx, 270, 770 + dx, 390);
      c.bezierCurveTo(745 + dx, 500, 800 + dx, 560, 790 + dx, H);
      if (close) { c.lineTo(W, H); c.lineTo(W, 0); c.closePath(); }
    };
    a.paint((c) => {
      c.fillStyle = second; wave(c, -72, true); c.fill();
      c.strokeStyle = mixHex(page, '#9ca3af', 0.45); c.lineWidth = 7; wave(c, -36, false); c.stroke();
      a.fillA(c, 600, 0, W - 600, H); wave(c, 0, true); c.fill();
    });
    return {
      mark: { cx: 905, cy: 150, r: 48, shape: 'hex', fill: 'page', on: 'accent' },
      brand: { x: 905, y: 246, align: 'center', w: 250, bg: 'accent', size: 28 },
      name: { x: pad, y: 125, align: 'left', w: 520, bg: 'page', size: 58, accent: true, wrap: true },
      contacts: { x: pad, bottom: H - 56, align: 'left', w: 430, bg: 'page', below: true },
      qr: { cx: 588, cy: 468 },
    };
  },

  // The whole card in colour with a big paper-coloured circle on the left that holds the name; details on the colour.
  orbit: (a) => {
    const { W, H, second, page } = a;
    a.paint((c) => {
      a.fillA(c, 0, 0, W, H); c.fillRect(0, 0, W, H);
      c.fillStyle = page; c.beginPath(); c.arc(250, 300, 335, 0, Math.PI * 2); c.fill();
      c.fillStyle = second; c.beginPath(); c.arc(0, 300, 62, -Math.PI / 2, Math.PI / 2); c.fill();
    });
    return {
      mark: { cx: 268, cy: 150, r: 52, shape: 'hex', fill: 'accent', on: 'page' },
      name: { x: 268, y: 300, align: 'center', w: 380, bg: 'page', size: 54, wrap: true },
      contacts: { x: 650, bottom: 470, mid: 318, span: 215, align: 'left', w: W - 650 - 44, bg: 'accent', icon: { fill: 'page', ink: 'accent' } },
      qr: { cx: W - 120, cy: 105 },
    };
  },

  // A colour block on the left with an arrow-shaped notch cut into its right edge; details on the paper.
  hexa: (a) => {
    const { W, H, second, pad } = a;
    a.paint((c) => {
      c.fillStyle = second; poly(c, [[0, 0], [644, 0], [644, 170], [494, 300], [644, 430], [644, H], [0, H]]); c.fill();
      a.fillA(c, 0, 0, 640, H); poly(c, [[0, 0], [620, 0], [620, 170], [470, 300], [620, 430], [620, H], [0, H]]); c.fill();
      c.fillStyle = second; c.fillRect(W - 18, 190, 10, 220);
    });
    return {
      name: { x: pad, y: 270, align: 'left', w: 390, bg: 'accent', size: 62, wrap: true },
      contacts: { x: W - 80, bottom: 470, mid: 318, span: 215, align: 'right', w: 345, bg: 'page' },
      qr: { cx: W - 125, cy: 100 },
    };
  },

  // A big gold ring on the left holds the brand; the name and details are on the right of a dark card.
  ring: (a) => {
    const { W, accent, second } = a;
    a.paint((c) => {
      a.fillA(c, -85, 30, 600, 600); c.beginPath(); c.arc(215, 330, 300, 0, Math.PI * 2); c.fill();
      c.fillStyle = second; c.beginPath(); c.arc(215, 330, 262, 0, Math.PI * 2); c.fill();
      c.strokeStyle = accent; c.lineWidth = 3; c.beginPath(); c.arc(215, 330, 250, 0, Math.PI * 2); c.stroke();
      c.fillStyle = accent; c.fillRect(W - 64, 68, 6, 64);
    });
    return {
      mark: { cx: 215, cy: 235, r: 50, shape: 'hex', fill: 'accent', on: 'second' },
      brand: { x: 215, y: 372, align: 'center', w: 400, bg: 'second', size: 34 },
      name: { x: W - 86, y: 105, align: 'right', w: 430, bg: 'page', size: 46, accent: true, wrap: true },
      contacts: { x: W - 58, bottom: 520, bottomQr: 372, align: 'right', w: 400, bg: 'page', below: true },
      qr: { cx: W - 135, cy: 468 },
    };
  },

  // Fine vertical lines and a diamond down the left; the name, details and icons are right-aligned.
  lines: (a) => {
    const { W, H, accent, pad } = a;
    a.paint((c) => {
      const xs = [pad + 48, pad + 76, pad + 104];
      c.strokeStyle = accent; c.lineWidth = 3;
      xs.forEach((x) => { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); });
      const fade = c.createLinearGradient(0, 0, 0, H);
      fade.addColorStop(0, tint(accent, 0)); fade.addColorStop(0.5, tint(accent, 1)); fade.addColorStop(1, tint(accent, 0));
      c.strokeStyle = fade; c.lineWidth = 2; c.beginPath(); c.moveTo(pad + 132, 0); c.lineTo(pad + 132, H); c.stroke();
      c.fillStyle = accent; poly(c, [[pad + 76, 330 - 25], [pad + 76 + 25, 330], [pad + 76, 330 + 25], [pad + 76 - 25, 330]]); c.fill();
    });
    return {
      name: { x: W - pad, y: 215, align: 'right', w: 640, bg: 'page', size: 62, accent: true, wrap: true },
      contacts: { x: W - pad, bottom: H - 56, align: 'right', w: 520, bg: 'page', below: true },
      qr: { cx: 318, cy: 455 },
    };
  },

  // A lattice of diamonds that fades in from the right of a dark card.
  diamonds: (a) => {
    const { W, H, accent, pad } = a;
    a.paint((c) => {
      const step = 40;
      const half = 36;
      const edge = 690;
      const bite = [0, 1, 0, 2, 1, 0, 2, 1];
      const low = shade(accent, -0.72);
      for (let j = -1; j <= Math.ceil(H / step) + 1; j += 1) {
        for (let i = Math.floor(edge / step) - 1; i <= Math.ceil(W / step) + 1; i += 1) {
          if ((i + j) % 2 !== 0) continue;
          const cx = i * step;
          const cy = j * step;
          if (cx < edge + bite[((j % 8) + 8) % 8] * step * 0.9) continue;
          const t = Math.min(1, Math.max(0, (cx - edge) / (W - edge)));
          c.fillStyle = mixHex(low, accent, Math.pow(t, 0.85));
          poly(c, [[cx, cy - half], [cx + half, cy], [cx, cy + half], [cx - half, cy]]);
          c.fill();
        }
      }
    });
    return {
      name: { x: pad, y: 200, align: 'left', w: 600, bg: 'page', size: 58, wrap: true },
      contacts: { x: pad, bottom: H - 56, align: 'left', w: 560, bg: 'page', below: true },
      qr: { cx: W - 112, cy: 105 },
    };
  },

  // Navy and green blocks on the right, boxed icons on the left.
  geo: (a) => {
    const { H, second, accent, pad } = a;
    a.paint((c) => {
      a.fillA(c, 632, 0, 360, 500); poly(c, [[632, 0], [922, 0], [988, 118], [846, 500]]); c.fill();
      c.fillStyle = mixHex(accent, '#9ca3af', 0.6); poly(c, [[846, 500], [915, H], [775, H]]); c.fill();
      c.fillStyle = second; poly(c, [[772, 382], [842, 500], [772, H + 20], [702, 500]]); c.fill();
    });
    return {
      name: { x: pad, y: 150, align: 'left', w: 520, bg: 'page', size: 56, accent: true, wrap: true },
      contacts: { x: pad, bottom: H - 56, align: 'left', w: 520, bg: 'page', below: true },
      qr: { cx: 822, cy: 150 },
    };
  },

  // A grey band with a heartbeat line over the colour; the name on the colour, the details on a grey panel.
  pulse: (a) => {
    const { W, H, accent, second, pad } = a;
    a.paint((c) => {
      c.fillStyle = second; c.fillRect(0, 0, W, 190);
      a.fillA(c, 0, 190, W, H - 190); c.fillRect(0, 190, W, H - 190);
      c.fillStyle = second; c.fillRect(640, 190, W - 640, H - 190);
      c.strokeStyle = shade(accent, -0.5); c.lineWidth = 6; c.lineJoin = 'miter';
      c.beginPath();
      c.moveTo(0, 190); c.lineTo(100, 190); c.lineTo(125, 108); c.lineTo(152, 236); c.lineTo(176, 190);
      c.lineTo(W - 220, 190); c.lineTo(W - 196, 108); c.lineTo(W - 168, 236); c.lineTo(W - 144, 190); c.lineTo(W, 190);
      c.stroke();
    });
    return {
      brand: { x: W / 2, y: 96, align: 'center', w: 760, bg: 'second', size: 46, tracking: 2 },
      name: { x: pad, y: 300, align: 'left', w: 540, bg: 'accent', size: 60, wrap: true },
      contacts: { x: 664, bottom: 470, mid: 395, align: 'left', w: W - 664 - 40, bg: 'second', icon: { fill: 'accent', ink: 'second' } },
      qr: { cx: 140, cy: 480 },
    };
  },

  // Bands of a soft pattern above and below, everything centred between them.
  ribbon: (a) => {
    const { W, H, page, accent, second } = a;
    a.paint((c) => {
      const base = mixHex(page, accent, 0.14);
      [[0, 96], [H - 96, H]].forEach(([y0, y1]) => {
        c.save(); c.beginPath(); c.rect(0, y0, W, y1 - y0); c.clip();
        c.fillStyle = base; c.fillRect(0, y0, W, y1 - y0);
        c.fillStyle = second;
        for (let row = 0; row * 36 < y1 - y0 + 36; row += 1) {
          for (let col = -1; col * 44 < W + 44; col += 1) {
            c.beginPath(); c.arc(col * 44 + (row % 2 ? 22 : 0), y0 + row * 36 + 18, 17, 0, Math.PI * 2); c.fill();
          }
        }
        c.restore();
      });
      c.fillStyle = accent; c.fillRect(0, 96, W, 4); c.fillRect(0, H - 100, W, 4);
    });
    return {
      brand: { x: W / 2, y: 168, align: 'center', w: 700, bg: 'page', size: 30, tracking: 5, accent: true },
      name: { x: W / 2, y: 262, align: 'center', w: 760, bg: 'page', size: 54, rule: true, wrap: true },
      contacts: { x: W / 2, bottom: 486, align: 'center', w: 560, bg: 'page', below: true },
      qr: { cx: W - 105, cy: 452 },
    };
  },

  // A slanted colour base with two thin gold lines above it; the brand above, the person and details on the colour.
  slant: (a) => {
    const { W, H, second, pad } = a;
    a.paint((c) => {
      a.fillA(c, 0, 300, W, 300); poly(c, [[0, 430], [W, 300], [W, H], [0, H]]); c.fill();
      c.strokeStyle = second; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 414); c.lineTo(W, 284); c.stroke();
      c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, 398); c.lineTo(W, 268); c.stroke();
    });
    return {
      mark: { cx: W / 2, cy: 118, r: 50, shape: 'circle', stroke: 'second', on: 'page' },
      brand: { x: W / 2, y: 252, align: 'center', w: 640, bg: 'page', size: 42, tracking: 4, accent: true },
      name: { x: pad, y: 482, align: 'left', w: 400, bg: 'accent', size: 40, wrap: true },
      contacts: { x: W - pad, bottom: H - 40, top: 372, align: 'right', w: 470, bg: 'accent', icon: { fill: 'second', ink: 'accent' } },
      qr: { cx: W - 110, cy: 130 },
    };
  },

  // A colour slab cut by a slash with thin lines beside it; the person on the colour, the details on the paper.
  slash: (a) => {
    const { W, H, second, pad } = a;
    a.paint((c) => {
      a.fillA(c, 0, 0, 600, H); poly(c, [[0, 0], [600, 0], [380, H], [0, H]]); c.fill();
      c.strokeStyle = second; c.lineWidth = 4; c.beginPath(); c.moveTo(636, 0); c.lineTo(416, H); c.stroke();
      c.lineWidth = 2; c.beginPath(); c.moveTo(662, 0); c.lineTo(442, H); c.stroke();
    });
    return {
      name: { x: pad, y: 210, align: 'left', w: 400, bg: 'accent', size: 56, wrap: true },
      contacts: { x: 660, bottom: 470, mid: 285, span: 200, align: 'left', w: W - 660 - 40, bg: 'page' },
      qr: { cx: W - 110, cy: 505 },
    };
  },

  // Brand mark and company on a colour block, the person and details on the paper below.
  crest: (a) => {
    const { W, second, pad } = a;
    a.paint((c) => {
      a.fillA(c, 0, 0, W, 400); c.fillRect(0, 0, W, 400);
      c.fillStyle = second; c.fillRect(0, 400, W, 8);
    });
    return {
      mark: { cx: W / 2, cy: 135, r: 62, shape: 'circle', fill: 'page', on: 'accent' },
      brand: { x: W / 2, y: 262, align: 'center', w: 640, bg: 'accent', size: 46, tracking: 1 },
      name: { x: pad, y: 478, align: 'left', w: 400, bg: 'page', size: 40, accent: true, wrap: true },
      contacts: { x: 520, bottom: 560, mid: 500, span: 150, align: 'left', w: W - 520 - pad, bg: 'page' },
      qr: { cx: W - 110, cy: 112 },
    };
  },

  // A raised tab on a colour block holds the brand; the person and details are below.
  tab: (a) => {
    const { W, H, second, pad } = a;
    a.paint((c) => {
      a.fillA(c, 0, 0, W, 380); c.fillRect(0, 0, W, 380);
      c.fillStyle = second; poly(c, [[W / 2 - 126, 30], [W / 2 + 126, 30], [W / 2 + 190, 384], [W / 2 - 190, 384]]); c.fill();
      c.fillStyle = a.page; poly(c, [[W / 2 - 110, 40], [W / 2 + 110, 40], [W / 2 + 172, 384], [W / 2 - 172, 384]]); c.fill();
      c.fillRect(0, 380, W, H - 380);
    });
    return {
      mark: { cx: W / 2, cy: 140, r: 46, shape: 'circle', stroke: 'accent', on: 'page' },
      brand: { x: W / 2, y: 262, align: 'center', w: 270, bg: 'page', size: 34, tracking: 2 },
      name: { x: pad, y: 478, align: 'left', w: 400, bg: 'page', size: 40, accent: true, wrap: true },
      contacts: { x: 560, bottom: 560, mid: 495, span: 150, align: 'left', w: W - 560 - pad, bg: 'page' },
      qr: { cx: 110, cy: 112 },
    };
  },

  // Overlapping soft circles in the lower right and a small one at the top left.
  blobs: (a) => {
    const { H, accent, second, pad } = a;
    a.paint((c) => {
      const dot = (x: number, y: number, r: number, fill: string, alpha: number) => { c.globalAlpha = alpha; c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1; };
      dot(900, 560, 230, second, 1);
      dot(1010, 370, 130, second, 0.7);
      a.fillA(c, 640, 400, 300, 300); c.globalAlpha = 0.92; c.beginPath(); c.arc(760, 620, 170, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
      dot(930, 520, 80, accent, 0.5);
      dot(40, 36, 96, second, 0.85);
      dot(96, 10, 38, accent, 0.35);
    });
    return {
      name: { x: pad, y: 170, align: 'left', w: 600, bg: 'page', size: 58, accent: true, wrap: true },
      contacts: { x: pad, bottom: H - 56, align: 'left', w: 540, bg: 'page', below: true },
      qr: { cx: 860, cy: 190 },
    };
  },

  // A double frame with corner diamonds on a dark card; everything centred.
  luxe: (a) => {
    const { W, H, accent } = a;
    a.paint((c) => {
      a.strokeA(c, 0, 0, W, H);
      c.lineWidth = 3; c.strokeRect(26, 26, W - 52, H - 52);
      c.lineWidth = 1.2; c.strokeRect(40, 40, W - 80, H - 80);
      c.fillStyle = accent;
      [[40, 40], [W - 40, 40], [40, H - 40], [W - 40, H - 40]].forEach(([x, y]) => { poly(c, [[x!, y! - 11], [x! + 11, y!], [x!, y! + 11], [x! - 11, y!]]); c.fill(); });
    });
    return {
      mark: { cx: W / 2, cy: 128, r: 40, shape: 'diamond', stroke: 'accent', on: 'page' },
      name: { x: W / 2, y: 250, align: 'center', w: 760, bg: 'page', size: 52, wrap: true },
      contacts: { x: W / 2, bottom: H - 80, align: 'center', w: 600, bg: 'page', below: true },
      qr: { cx: W - 120, cy: H - 130 },
    };
  },

  // A colour bar down the left with the initials, details to the right of it.
  sidebar: (a) => {
    const { W, H, second } = a;
    a.paint((c) => {
      a.fillA(c, 0, 0, 150, H); c.fillRect(0, 0, 150, H);
      c.fillStyle = second; c.fillRect(150, 0, 10, H);
    });
    return {
      mark: { cx: 80, cy: 112, r: 44, shape: 'circle', fill: 'page', on: 'accent' },
      name: { x: 214, y: 168, align: 'left', w: W - 214 - 60, bg: 'page', size: 58, accent: true, wrap: true },
      contacts: { x: 214, bottom: H - 56, align: 'left', w: 560, bg: 'page', below: true },
      qr: { cx: W - 120, cy: H - 120 },
    };
  },

  // A halftone of dots fading out from the top right corner.
  dots: (a) => {
    const { W, H, pad } = a;
    a.paint((c) => {
      a.fillA(c, 0, 0, W, H);
      const step = 30;
      for (let i = 0; i * step <= W; i += 1) {
        for (let j = 0; j * step <= H; j += 1) {
          const x = W - i * step + (j % 2 ? step / 2 : 0);
          const y = j * step;
          const d = Math.hypot(W - x, y);
          const r = 11 - d / 38;
          if (r < 1.4) continue;
          c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
        }
      }
      c.fillRect(0, H - 14, W, 14);
    });
    return {
      name: { x: pad, y: 235, align: 'left', w: 560, bg: 'page', size: 58, accent: true, wrap: true },
      contacts: { x: pad, bottom: H - 60, align: 'left', w: 560, bg: 'page', below: true },
      qr: { cx: W - 112, cy: H - 130 },
    };
  },

  // Three bars rising to the right, details on the left.
  steps: (a) => {
    const { W, H, accent, second, pad } = a;
    a.paint((c) => {
      c.fillStyle = second; c.fillRect(W - 250, H - 190, 80, 190);
      a.fillA(c, W - 170, H - 330, 80, 330); c.fillRect(W - 170, H - 320, 80, 320);
      c.fillStyle = shade(accent, -0.32); c.fillRect(W - 90, H - 450, 90, 450);
    });
    return {
      name: { x: pad, y: 190, align: 'left', w: 560, bg: 'page', size: 58, accent: true, wrap: true },
      contacts: { x: pad, bottom: H - 56, align: 'left', w: 520, bg: 'page', below: true },
      qr: { cx: 690, cy: H - 110 },
    };
  },
};

/** Paints the shapes of an art design and returns where its text goes. */
export function paintArt(layout: ArtLayout, a: ArtCtx): Zone {
  return PAINTERS[layout](a);
}
