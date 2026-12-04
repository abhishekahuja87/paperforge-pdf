/** Letters in Word: cover letter, resignation letter and leave application. Each is built from the boxes on the page. */
import type { Block, Cell, DocModel, Para } from '../docx/model';
import { designOf, senderBlock, subjectPara, tint, topMark, type WordDesign } from './designs';
import { sized } from './photo';
import { P, clean, daysBetween, fill, lines, longDate, paragraphs, type DocInput } from './kit';
import T from '../../locales/packs/worddocs.text.en.json';

const para = (text: string) => P(text, { align: 'both', after: 8 });
const sign = (blocks: Block[], off: string, name: string, extra: string[] = [], color = '000000') => {
  blocks.push(P(off, { before: 10, after: 28, keepNext: true }));
  blocks.push(P(name, { bold: true, after: 0, color }));
  extra.filter(Boolean).forEach((e) => blocks.push(P(e, { after: 0 })));
};

const WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const isoDay = (iso: string | undefined): Date | null => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(clean(iso)); return m ? new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))) : null; };
const weekday = (iso: string | undefined): string => { const x = isoDay(iso); return x ? WEEK[x.getUTCDay()]! : ''; };
/** Sundays from one date to another, counting both. */
function sundays(from: string | undefined, to: string | undefined): number {
  const a = isoDay(from), b = isoDay(to); if (!a || !b || b < a) return 0;
  let n = 0; for (let t = a.getTime(); t <= b.getTime(); t += 86400000) if (new Date(t).getUTCDay() === 0) n += 1;
  return n;
}
/** A row of small fact boxes: a spaced-out label over the value, on a pale tint of the design colour. */
function factBoxes(dz: WordDesign, facts: [string, string, string?][]): Block {
  const shown = facts.filter(([, value]) => value);
  return { type: 'table', widths: shown.map(() => 1), pad: 8, rows: [shown.map(([label, value, note]): Cell => ({ runs: '', fill: tint(dz.accent, 0.9), edges: { top: { color: dz.accent, size: 2 } }, blocks: [
    P(label, { size: 7.5, caps: true, spacing: 1.2, bold: true, color: dz.accent, before: 4, after: 1 }),
    P(value, { size: 11.5, bold: true, color: '1A1A1A', after: note ? 0 : 4 }),
    ...(note ? [P(note, { size: 8.5, color: '595959', after: 4 })] : []),
  ] }))] };
}
const show = (v: string | undefined) => clean(v) !== 'hide';

/** The cover letter with a coloured column down the left: photo, name, the job, contact details and key skills; the letter beside it. */
function coverSidebar(i: DocInput, dz: WordDesign): DocModel {
  const v = i.values, d = T.cover.doc, white = 'FFFFFF', soft = tint(dz.accent, 0.65);
  const side: Para[] = [];
  const photo = i.photos?.photo;
  if (photo) side.push(P([{ text: '', image: sized(photo, 44) }], { before: 4, after: 14 }));
  side.push(P(clean(v.name) || ' ', { size: 20, bold: true, color: white, before: photo ? 0 : 24, after: 2 }));
  if (clean(v.role)) { side.push(P(d.applying, { size: 7.5, caps: true, spacing: 1.5, color: soft, after: 0 })); side.push(P(clean(v.role), { size: 11, bold: true, color: dz.accent2, after: 12 })); }
  side.push(P('', { rule: dz.accent2, after: 12 }));
  const item = (label: string, value: string) => { if (!value) return; side.push(P(label, { size: 7.5, caps: true, spacing: 1.5, bold: true, color: dz.accent2, after: 1 })); side.push(P(value, { size: 9.5, color: white, after: 10 })); };
  item(d.phone, clean(v.phone)); item(d.email, clean(v.email)); item(d.address, lines(v.address).join('\n'));
  const skills = lines(v.skills).slice(0, 6);
  if (skills.length) { side.push(P(d.skills, { size: 7.5, caps: true, spacing: 1.5, bold: true, color: dz.accent2, before: 6, after: 3 })); skills.forEach((s) => side.push(P([{ text: '▪  ', color: dz.accent2 }, { text: s }], { size: 9.5, color: white, after: 3 }))); }
  const body: Block[] = [];
  if (longDate(v.date, i.region)) body.push(P(longDate(v.date, i.region), { before: 24, after: 12, color: '595959' }));
  [v.recipient, v.recipientTitle, v.company].map(clean).filter(Boolean).forEach((l) => body.push(P(l, { after: 0 })));
  lines(v.companyAddress).forEach((l) => body.push(P(l, { after: 0 })));
  body.push(P(`${d.dear} ${clean(v.recipient) || d.team},`, { before: 14, after: 8 }));
  if (clean(v.role)) body.push(P(`${d.subject} ${clean(v.role)}`, { bold: true, color: dz.accent, after: 8 }));
  const map = { role: clean(v.role), company: clean(v.company), name: clean(v.name) };
  [v.p1, v.p2, v.p3].forEach((p) => paragraphs(fill(clean(p), map)).forEach((x) => body.push(para(x))));
  sign(body, clean(v.signoff), clean(v.name), [], dz.accent);
  const right = body.filter((b): b is Para => b.type === 'p');
  const blocks: Block[] = [{ type: 'table', widths: [1, 2.25], pad: 12, heights: [i.region.paper === 'letter' ? 690 : 745], rows: [[
    { runs: '', fill: dz.accent, valign: 'top', blocks: side },
    { runs: '', valign: 'top', blocks: [P('', { after: 0 }), ...right] },
  ]] }];
  return { title: `${clean(v.name)} cover letter`, blocks, paper: i.region.paper, font: dz.font, size: 10.5, margin: 14, background: dz.page };
}

export function buildCover(i: DocInput): DocModel {
  const v = i.values, d = T.cover.doc, blocks: Block[] = [];
  const dz = designOf(i.look);
  if (dz.cover === 'sidebar') return coverSidebar(i, dz);
  const contact = [v.phone, v.email].map(clean).filter(Boolean).join('  |  ');
  blocks.push(...senderBlock(dz, clean(v.name), [...lines(v.address), contact]));
  if (longDate(v.date, i.region)) blocks.push(P(longDate(v.date, i.region), { before: 12, after: 12 }));
  [v.recipient, v.recipientTitle, v.company].map(clean).filter(Boolean).forEach((l) => blocks.push(P(l, { after: 0 })));
  lines(v.companyAddress).forEach((l) => blocks.push(P(l, { after: 0 })));
  blocks.push(P(`${d.dear} ${clean(v.recipient) || d.team},`, { before: 12, after: 8 }));
  if (clean(v.role)) blocks.push(subjectPara(dz, `${d.subject} ${clean(v.role)}`, { after: 8 }));
  const map = { role: clean(v.role), company: clean(v.company), name: clean(v.name) };
  [v.p1, v.p2, v.p3].forEach((p) => paragraphs(fill(clean(p), map)).forEach((x) => blocks.push(para(x))));
  const skills = lines(v.skills).slice(0, 6);
  if (skills.length) blocks.push(P([{ text: `${d.skills}: `, bold: true, color: dz.accent }, { text: skills.join('  ·  ') }], { after: 8 }));
  sign(blocks, clean(v.signoff), clean(v.name), [], dz.accent);
  return { title: `${clean(v.name)} cover letter`, blocks, paper: i.region.paper, font: dz.font, size: 11, margin: 25, background: dz.page };
}

export function buildResignation(i: DocInput): DocModel {
  const v = i.values, d = T.resignation.doc, dz = designOf(i.look), blocks: Block[] = [...topMark(dz)];
  if (longDate(v.date, i.region)) blocks.push(P(longDate(v.date, i.region), { after: 12 }));
  [v.to, v.toTitle, v.company].map(clean).filter(Boolean).forEach((l) => blocks.push(P(l, { after: 0 })));
  blocks.push(P(`${d.dear} ${clean(v.to) || ''}`.trim() + ',', { before: 12, after: 8 }));
  blocks.push(subjectPara(dz, `${d.subject} ${clean(v.designation)}`.trim(), { after: 8 }));
  const gap = daysBetween(v.date, v.lastDay);
  if (show(v.box) && longDate(v.lastDay, i.region)) {
    blocks.push(factBoxes(dz, [[d.letterDate, longDate(v.date, i.region), weekday(v.date)], [d.lastDay, longDate(v.lastDay, i.region), weekday(v.lastDay)], [d.notice, gap !== null && gap >= 0 ? d.days.replace('{n}', String(gap)) : '']]));
    blocks.push(P('', { after: 4 }));
  }
  const map = { designation: clean(v.designation), company: clean(v.company), lastDay: longDate(v.lastDay, i.region) || '[last working day]', name: clean(v.name), date: longDate(v.date, i.region) };
  paragraphs(fill(clean(v.body), map)).forEach((x) => blocks.push(para(x)));
  const hand = lines(v.handover);
  if (hand.length) { blocks.push(P(d.handover, { bold: true, color: dz.accent, before: 4, after: 3, keepNext: true })); hand.forEach((h) => blocks.push(P(h, { bullet: true, after: 2 }))); }
  sign(blocks, clean(v.signoff), clean(v.name), [clean(v.designation), clean(v.department)], dz.accent);
  return { title: `${clean(v.name)} resignation letter`, blocks, paper: i.region.paper, font: dz.font, size: 11, margin: 25, background: dz.page };
}
export const resignationNotes = (i: DocInput): string[] => {
  const n = daysBetween(i.values.date, i.values.lastDay); const nt = T.resignation.notes;
  return n === null ? [] : n < 0 ? [nt.before] : [nt.gap.replace('{n}', String(n))];
};

export function buildLeave(i: DocInput): DocModel {
  const v = i.values, d = T.leave.doc, dz = designOf(i.look), blocks: Block[] = [...topMark(dz)];
  if (longDate(v.date, i.region)) blocks.push(P(longDate(v.date, i.region), { after: 12 }));
  [v.to, v.org].map(clean).filter(Boolean).forEach((l) => blocks.push(P(l, { after: 0 })));
  blocks.push(subjectPara(dz, d.subject + (longDate(v.from, i.region) ? ` (${longDate(v.from, i.region)}${longDate(v.until, i.region) && v.until !== v.from ? ` to ${longDate(v.until, i.region)}` : ''})` : ''), { before: 12, after: 8 }));
  const n = daysBetween(v.from, v.until);
  if (show(v.box) && longDate(v.from, i.region)) {
    const sun = sundays(v.from, v.until || v.from);
    blocks.push(factBoxes(dz, [[d.from, longDate(v.from, i.region), weekday(v.from)], [d.to, longDate(v.until || v.from, i.region), weekday(v.until || v.from)], [d.total, n === null || n < 0 ? '' : String(n + 1), sun ? (sun === 1 ? d.sundays : d.sundaysMany).replace('{n}', String(sun)) : undefined], [d.reason, clean(v.reason)]]));
    blocks.push(P('', { after: 4 }));
  }
  const days = n === null || n < 0 ? '[number of days]' : n === 0 ? d.one : `${n + 1} days`;
  const map = { name: clean(v.name), detail: clean(v.detail), from: longDate(v.from, i.region) || '[start date]', until: longDate(v.until, i.region) || '[end date]', days, reason: clean(v.reason) || '[reason]' };
  paragraphs(fill(clean(v.body), map)).forEach((x) => blocks.push(para(x)));
  if (clean(v.contact)) blocks.push(para(d.contact.replace('{contact}', clean(v.contact))));
  sign(blocks, clean(v.signoff), clean(v.writer) || clean(v.name), [clean(v.writer) && clean(v.name) && clean(v.writer) !== clean(v.name) ? `${clean(v.name)}, ${clean(v.detail)}` : clean(v.detail)], dz.accent);
  return { title: `${clean(v.name)} leave application`, blocks, paper: i.region.paper, font: dz.font, size: 11, margin: 25, background: dz.page };
}
export const leaveNotes = (i: DocInput): string[] => {
  const n = daysBetween(i.values.from, i.values.until); const nt = T.leave.notes;
  return n === null ? [] : n < 0 ? [nt.before] : [nt.days.replace('{n}', String(n + 1))];
};
