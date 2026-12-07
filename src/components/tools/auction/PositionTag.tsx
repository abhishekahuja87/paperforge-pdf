import React from 'react';
import { positionTone } from '../../../lib/auction/colours';

/** A small coloured tag for a player's position. Nothing is drawn for a player without one. */
export const PositionTag: React.FC<{ positions: string[]; set: string; className?: string }> = ({ positions, set, className = '' }) => (
  set ? <span className={`inline-flex shrink-0 items-center rounded-full border px-1.5 text-[10px] font-bold leading-4 ${positionTone(positions, set)} ${className}`}>{set}</span> : null
);
