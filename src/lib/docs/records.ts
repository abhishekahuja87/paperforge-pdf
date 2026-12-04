/** Meeting minutes and notices in Word. */
import type { Block, Cell, DocModel, Para } from '../docx/model';
import { designOf, tint, topMark } from './designs';
import { sized } from './photo';
import { P, clean, fill, lines, longDate, paragraphs, type DocInput } from './kit';
import T from '../../locales/packs/worddocs.text.en.json';

export function buildMinutes(i: DocInput): DocModel {
  const v = i.values, d = T.minutes.doc, dz = designOf(i.look), mast = dz.cover === 'masthead';
  const blocks: Block[] = mast ? [] : [...topMark(dz)];
  const facts: [string, string][] = [[d.date, longDate(v.date, i.region)], [d.time, clean(v.time)], [d.place, clean(v.place)], [d.chair, clean(v.chair)], [d.taker, clean(v.taker)]];
  if (mast) {
    // A big title in capitals, the meeting name spaced out, and the facts between two thick rules.
    blocks.push(P(d.minutes, { size: 30, bold: true, caps: true, spacing: 1, color: dz.accent, before: 6, after: 2 }));
    blocks.push(P(clean(v.title) || ' ', { size: 13, caps: true, spacing: 3, color: '404040', after: 14 }));
    const shown = facts.filter(([, x]) => x), thick = { color: dz.accent2, size: 2.25 };
    blocks.push({ type: 'table', widths: [30, 70], pad: 6, heights: shown.map(() => 22), rows: shown.map(([k, x], n): Cell[] => {
      const edges = { ...(n === 0 ? { top: thick } : {}), ...(n === shown.length - 1 ? { bottom: thick } : {}) };
      return [{ runs: `${k}:`, color: '595959', valign: 'center', edges }, { runs: x, color: '404040', valign: 'center', edges }];
    }) });
    blocks.push(P('', { after: 6 }));
  } else {
    blocks.push(P(d.minutes, { size: 11, color: dz.accent2, bold: true, after: 0 }));
    blocks.push(P(clean(v.title) || ' ', { size: 18, bold: true, color: dz.accent, after: 6, ...(dz.cover === 'side' ? { bar: dz.accent2 } : {}) }));
    blocks.push({ type: 'table', widths: [22, 78], lines: 'D0D0D0', rows: facts.filter(([, x]) => x).map(([k, x]): Cell[] => [{ runs: k, bold: true, fill: tint(dz.accent, 0.92) }, { runs: x }]) });
  }
  const section = (title: string) => blocks.push(mast
    ? P(title, { bold: true, size: 11, caps: true, spacing: 2, color: dz.accent, before: 14, after: 3, keepNext: true })
    : P(title.toUpperCase(), { bold: true, size: 11, color: dz.accent, rule: dz.accent2, before: 10, after: 4, keepNext: true }));
  if (lines(v.present).length) { section(d.present); lines(v.present).forEach((l) => blocks.push(P(l, { bullet: true, after: 0 }))); }
  if (lines(v.absent).length) { section(d.absent); lines(v.absent).forEach((l) => blocks.push(P(l, { bullet: true, after: 0 }))); }
  if (lines(v.agenda).length) { section(d.agenda); lines(v.agenda).forEach((l, k) => blocks.push(P(`${k + 1}.  ${l}`, { after: 1, indent: 4 }))); }
  const talk = (i.lists.discussion ?? []).filter((x) => clean(x.topic) || clean(x.notes));
  if (talk.length) { section(d.discussion); talk.forEach((x) => { blocks.push(P(clean(x.topic), { bold: true, after: 1, keepNext: true })); paragraphs(x.notes).forEach((p) => blocks.push(P(p, { after: 4 }))); }); }
  if (lines(v.decisions).length) {
    section(d.decisions);
    // Decisions stand out in a pale box with a tick for each, since they are what people look for later.
    blocks.push({ type: 'table', widths: [1], pad: 10, rows: [[{ runs: '', fill: tint(dz.accent, 0.92), edges: { left: { color: dz.accent2, size: 3 } }, blocks: lines(v.decisions).map((l, k, all): Para => P([{ text: '✓  ', bold: true, color: dz.accent }, { text: l }], { before: k === 0 ? 4 : 0, after: k === all.length - 1 ? 4 : 2 })) }]] });
  }
  const acts = (i.lists.actions ?? []).filter((x) => clean(x.what));
  if (acts.length) {
    section(d.actions);
    const statuses = d.statuses as Record<string, string>, withStatus = acts.some((x) => statuses[clean(x.status)]);
    const tone: Record<string, string> = { done: '1E7B34', doing: 'B26B00', open: '595959' };
    const head: Cell[] = [d.what, d.owner, d.due, ...(withStatus ? [d.status] : [])].map((h) => ({ runs: h, bold: true, fill: dz.accent, color: 'FFFFFF' }));
    blocks.push({ type: 'table', widths: withStatus ? [50, 18, 18, 14] : [58, 20, 22], lines: 'D0D0D0', header: true, rows: [head, ...acts.map((x): Cell[] => [{ runs: clean(x.what) }, { runs: clean(x.owner) }, { runs: longDate(x.due, i.region) }, ...(withStatus ? [{ runs: statuses[clean(x.status)] ?? '', bold: true, color: tone[clean(x.status)] ?? '595959' }] : [])])] });
  }
  if (clean(v.next)) blocks.push(P([{ text: `${d.next}: `, bold: true }, { text: clean(v.next) }], { before: 8 }));
  return { title: clean(v.title) || d.minutes, blocks, paper: i.region.paper, font: dz.font, size: 10.5, margin: 20, background: dz.page };
}

export function buildNotice(i: DocInput): DocModel {
  const v = i.values, d = T.notice.doc, dz = designOf(i.look), framed = dz.cover === 'frame';
  let blocks: Block[] = [];
  const logo = i.photos?.logo;
  if (logo) blocks.push(P([{ text: '', image: sized(logo, 22) }], { align: 'center', after: 6 }));
  blocks.push(P(clean(v.org) || ' ', { size: 18, bold: true, color: dz.accent, align: 'center', after: 2 }));
  if (clean(v.orgLine)) blocks.push(P(clean(v.orgLine), { align: 'center', size: 10, color: '444444', rule: dz.accent2, after: 10 }));
  blocks.push(dz.head === 'shade' || dz.cover === 'band'
    ? P(clean(v.heading) || 'NOTICE', { size: 16, bold: true, align: 'center', before: 6, after: 10, color: 'FFFFFF', fill: dz.accent })
    : P(clean(v.heading) || 'NOTICE', { size: 16, bold: true, align: 'center', before: 6, after: 10, color: dz.accent, ...(dz.head === 'rule' ? { rule: dz.accent2 } : {}) }));
  const dateText = longDate(v.date, i.region);
  const pageW = i.region.paper === 'letter' ? 215.9 : 210;
  // Inside a frame there can be no table, so the reference and the date share one line with the date pushed to the right.
  if (framed) blocks.push(P([{ text: clean(v.ref) ? `${d.ref}: ${clean(v.ref)}` : '' }, { text: dateText ? `\t${d.date}: ${dateText}` : '' }], { tabRight: pageW - 44 - 22, after: 8 }));
  else blocks.push({ type: 'table', widths: [50, 50], rows: [[{ runs: clean(v.ref) ? `${d.ref}: ${clean(v.ref)}` : '' }, { runs: dateText ? `${d.date}: ${dateText}` : '', align: 'right' }]] });
  if (clean(v.for)) blocks.push(P([{ text: `${d.to}: `, bold: true }, { text: lines(v.for).join(', ') }], { after: 6 }));
  if (clean(v.subject)) blocks.push(P([{ text: `${d.subject}: `, bold: true }, { text: clean(v.subject), bold: true, color: dz.accent }], { after: 8 }));
  paragraphs(v.body).forEach((p) => blocks.push(P(p, { align: 'both', after: 8 })));
  blocks.push(P(clean(v.signName), { bold: true, color: dz.accent, before: 28, after: 0, align: 'right', keepNext: true }));
  if (clean(v.signTitle)) blocks.push(P(clean(v.signTitle), { after: 0, align: 'right' }));
  if (clean(v.contact)) blocks.push(P(`${d.contact}: ${clean(v.contact)}`, { size: 10, color: '444444', align: 'right', after: 0 }));
  if (framed) {
    const frame = { color: dz.accent, size: 4.5 };
    blocks = [{ type: 'table', widths: [1], pad: 22, heights: [clean(v.slip) === 'ack' || clean(v.slip) === 'consent' ? 470 : 560], rows: [[{ runs: '', edges: { top: frame, bottom: frame, left: frame, right: frame }, blocks: [P('', { after: 4 }), ...blocks.filter((b): b is Para => b.type === 'p'), P('', { after: 8 })] }]] }];
  }
  const slip = clean(v.slip);
  if (slip === 'ack' || slip === 'consent') {
    const map = { date: dateText || '________', subject: clean(v.subject) || '________' };
    const line = (a: string, b: string) => P(`${a}: ______________________    ${b}: ______________`, { size: 10, before: 10, after: 0 });
    blocks.push(P('', { after: 10 }));
    blocks.push({ type: 'table', widths: [1], pad: 6, rows: [[{ runs: '', edges: { top: { color: '8C8C8C', size: 0.75, dashed: true } }, blocks: [
      P(`✂  ${d.cut}`, { size: 8, color: '8C8C8C', before: 2, after: 6 }),
      P(`${d.slipTitle}: ${clean(v.subject)}`, { bold: true, color: dz.accent, after: 4 }),
      P(fill(slip === 'ack' ? d.ackText : d.consentText, map), { size: 10, after: 4 }),
      ...(slip === 'consent' ? [P(`☐  ${d.yes}          ☐  ${d.no}`, { size: 10.5, before: 4, after: 2 })] : []),
      line(d.slipName, d.slipWho), line(d.slipSign, d.slipDate),
    ] }]] });
  }
  return { title: clean(v.subject) || d.ref, blocks, paper: i.region.paper, font: dz.font, size: 11, margin: 22, background: dz.page };
}
