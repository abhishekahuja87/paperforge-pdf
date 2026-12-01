import React from 'react';
import type { BoardLayout, BoardRow } from '../../../lib/screens/timed';

interface Props {
  rows: BoardRow[];
  layout?: BoardLayout;
  /** Colour class for prices and other right-hand values. */
  accent: string;
  muted: string;
  /** Card colours (border and background) for the picture cards. */
  card: string;
  /** A font size from a smallest rem, a share of the screen width and a largest rem. The big screen uses vw, the preview cqw. */
  font: (min: number, vw: number, max: number) => string;
  /** A length that is a share of the screen width (vw on the big screen, cqw in the preview), already scaled for the picture size. */
  pictureWidth: (share: number) => string;
}

const Leader: React.FC = () => <span aria-hidden="true" className="mx-[0.4em] min-w-[1em] flex-1 translate-y-[-0.25em] border-b-2 border-dotted border-current opacity-30" />;

/** The item lines of a board slide (menu, price list), drawn as a list, two columns or picture cards. */
export const BoardRows: React.FC<Props> = ({ rows, layout = 'list', accent, muted, card, font, pictureWidth }) => {
  if (layout === 'cards') {
    const columns = rows.length <= 2 ? rows.length || 1 : rows.length <= 6 ? 3 : 4;
    return (
      <ul className="grid w-full max-w-6xl gap-[1.6%] text-center" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
        {rows.map((row, position) => (
          <li key={position} className={`flex min-w-0 flex-col items-center gap-[0.3em] overflow-hidden rounded-2xl border p-[0.5em] ${card}`} style={{ fontSize: font(0.75, 1.4, 1.2) }}>
            {row.image
              ? <img src={row.image} alt="" className="aspect-[4/3] w-full rounded-xl bg-white object-cover" style={{ maxHeight: pictureWidth(10) }} />
              : row.icon ? <span aria-hidden="true" className="leading-none" style={{ fontSize: pictureWidth(4.5) }}>{row.icon}</span> : null}
            <p className="w-full break-words font-bold leading-tight" style={{ fontSize: font(0.95, 2.1, 1.8) }}>{row.left}</p>
            {row.sub && <p className={`w-full break-words ${muted}`}>{row.sub}</p>}
            {row.right && <p className={`mt-auto font-black tabular-nums ${accent}`} style={{ fontSize: font(1, 2.2, 1.9) }}>{row.right}</p>}
          </li>
        ))}
      </ul>
    );
  }
  return (
    <ul className={`w-full text-left ${layout === 'columns' ? 'grid max-w-6xl grid-cols-2 gap-x-[5%] gap-y-[0.5em]' : 'max-w-4xl space-y-[0.5em]'}`}>
      {rows.map((row, position) => (
        <li key={position} className="flex min-w-0 items-center gap-[0.6em]">
          {row.image
            ? <img src={row.image} alt="" className="shrink-0 rounded-lg bg-white object-cover" style={{ width: pictureWidth(layout === 'columns' ? 6 : 7.5), height: pictureWidth(layout === 'columns' ? 4.5 : 5.6) }} />
            : row.icon ? <span aria-hidden="true" className="shrink-0 leading-none" style={{ fontSize: pictureWidth(3.6) }}>{row.icon}</span> : null}
          <div className="min-w-0 flex-1">
            <p className="flex items-baseline font-bold leading-tight" style={{ fontSize: layout === 'columns' ? font(1, 2.6, 2.1) : font(1.2, 3.4, 2.6) }}>
              <span className="min-w-0 break-words">{row.left}</span>
              {row.right && <><Leader /><span className={`shrink-0 tabular-nums ${accent}`}>{row.right}</span></>}
            </p>
            {row.sub && <p className={muted} style={{ fontSize: layout === 'columns' ? font(0.8, 1.5, 1.2) : font(0.9, 1.8, 1.4) }}>{row.sub}</p>}
          </div>
        </li>
      ))}
    </ul>
  );
};
