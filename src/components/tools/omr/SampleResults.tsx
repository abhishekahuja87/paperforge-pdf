import React, { useEffect, useRef } from 'react';
import { BUBBLE_R, lettersFor, sheetLayout } from '../../../lib/omr/layout';
import { drawSheet } from '../../../lib/omr/sheet';
import { sampleClass } from '../../../lib/omr/sample';
import ui from '../../../locales/packs/omrgrader.ui.en.json';

const WIDTH = 630, HEIGHT = 891, FONT = 'Poppins, "Segoe UI", system-ui, sans-serif';

/** The result of the sample class, drawn from the same answers and class list as the sample sheets, so people see what they will get before they add a file. */
export const SampleResults: React.FC = () => {
  const box = useRef<(HTMLCanvasElement | null)[]>([]);
  useEffect(() => {
    let live = true;
    const draw = () => {
      if (!live) return;
      const layout = sheetLayout({ questions: 20, options: 4, digits: 3 }), { key, students } = sampleClass(layout), letters = lettersFor(4);
      const sheet = (n: number, scale: number) => drawSheet(layout, { title: ui.sheetTitleDefault, exam: '', labels: ui.sheet }, { answers: students[n]!.answers!, roll: students[n]!.roll, faint: students[n]!.faint }, scale);
      const [marked, list, check] = box.current.map((canvas) => canvas?.getContext('2d') ?? null);
      if (marked) {
        const k = WIDTH / 210; marked.drawImage(sheet(0, 6), 0, 0, WIDTH, HEIGHT);
        const ring = (q: number, o: number, color: string) => { const b = layout.answers[q]![o]!; marked.strokeStyle = color; marked.lineWidth = 3.5; marked.beginPath(); marked.arc(b.x * k, b.y * k, BUBBLE_R * k * 1.25, 0, Math.PI * 2); marked.stroke(); };
        key.forEach((right, q) => { const given = students[0]!.answers![q]![0]!; if (given === right) ring(q, right, '#16a34a'); else { ring(q, right, '#ea580c'); ring(q, given, '#dc2626'); } });
      }
      const text = (ctx: CanvasRenderingContext2D, value: string, x: number, y: number, size: number, weight = 500, color = '#0f172a', align: CanvasTextAlign = 'left') => { ctx.fillStyle = color; ctx.textAlign = align; ctx.font = `${weight} ${size}px ${FONT}`; ctx.fillText(value, x, y); };
      const blank = (ctx: CanvasRenderingContext2D) => { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, WIDTH, HEIGHT); };
      if (list) {
        blank(list); list.fillStyle = '#f1f5f9'; list.fillRect(30, 60, WIDTH - 60, 74);
        text(list, ui.name, 50, 108, 28, 700); text(list, ui.marks, WIDTH - 50, 108, 28, 700, '#0f172a', 'right');
        students.forEach((s, n) => {
          const y = 134 + n * 84, score = s.answers ? s.answers.filter((a, q) => a.length === 1 && a[0] === key[q]).length : null;
          text(list, `${s.roll}  ${s.name}`, 50, y + 54, 28, 500, score === null ? '#64748b' : '#0f172a'); text(list, score === null ? ui.absent : `${score} / ${key.length}`, WIDTH - 50, y + 54, 28, 700, score === null ? '#64748b' : '#0f172a', 'right');
          list.strokeStyle = '#e2e8f0'; list.lineWidth = 2; list.beginPath(); list.moveTo(30, y + 84); list.lineTo(WIDTH - 30, y + 84); list.stroke();
        });
      }
      if (check) {
        blank(check);
        ([[1, 6], [2, 1]] as const).forEach(([n, q], row) => {
          const y = 60 + row * 330, from = layout.answers[q]![0]!, source = sheet(n, 14), chosen = students[n]!.faint?.includes(q) ? students[n]!.answers![q]![0] : -1;
          text(check, `${students[n]!.name}, ${ui.checkQuestion.replace('{n}', String(q + 1)).toLowerCase()}`, 40, y + 26, 28, 700);
          check.drawImage(source, (from.x - 13) * 14, (from.y - 4) * 14, 40 * 14, 8 * 14, 40, y + 50, 550, 110);
          check.strokeStyle = '#cbd5e1'; check.lineWidth = 2; check.strokeRect(40, y + 50, 550, 110);
          [...letters].forEach((letter, o) => { const x = 40 + o * 94; check.fillStyle = o === chosen ? '#fff7ed' : '#ffffff'; check.strokeStyle = o === chosen ? '#c2410c' : '#cbd5e1'; check.lineWidth = o === chosen ? 4 : 2; check.beginPath(); check.roundRect(x, y + 184, 78, 72, 14); check.fill(); check.stroke(); text(check, letter, x + 39, y + 231, 30, 600, '#0f172a', 'center'); });
        });
      }
    };
    void Promise.all(['500 28px Poppins', '600 28px Poppins', '700 28px Poppins'].map((font) => document.fonts.load(font, 'Aa1'))).catch(() => undefined).then(draw);
    return () => { live = false; };
  }, []);
  return <>{ui.shots.map((label, n) => (
    <figure key={label}>
      <canvas ref={(canvas) => { box.current[n] = canvas; }} role="img" aria-label={label} width={WIDTH} height={HEIGHT} className="h-auto w-full rounded-lg border border-slate-200 bg-white" />
      <figcaption className="mt-1.5 text-xs text-slate-600">{label}</figcaption>
    </figure>
  ))}</>;
};
