import React from 'react';

/**
 * The options of a printable maker below step 1: two stacks of numbered sections side by side on a computer, one
 * list on a phone (left stack first, then right). Each section is only as tall as its content, so there is no empty
 * space inside a card; choose which sections go left and right so the two stacks come out about the same height.
 */
export const MakerColumns: React.FC<{ left: React.ReactNode; right: React.ReactNode }> = ({ left, right }) => (
  <div className="space-y-2.5 lg:grid lg:grid-cols-2 lg:items-start lg:gap-2.5 lg:space-y-0">
    <div className="min-w-0 space-y-2.5">{left}</div>
    <div className="min-w-0 space-y-2.5">{right}</div>
  </div>
);

/** The options column of a maker: step 1 across the top, then the two stacks, then anything wide (such as typed dishes). */
export const optionsColumn = 'order-2 min-w-0 space-y-2.5 lg:order-1';

export default MakerColumns;
