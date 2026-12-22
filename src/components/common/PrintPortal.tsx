import React from 'react';
import { createPortal } from 'react-dom';

/**
 * The pages a tool prints, placed straight under the page body and shown only when printing. A tool whose preview sits in
 * a sticky side panel gives its printable pages to this, so the print rule (hide everything except this id) is not
 * affected by the panel's sticky position or its scroll box. The on-screen preview is drawn separately.
 */
export const PrintPortal: React.FC<{ id: string; children: React.ReactNode }> = ({ id, children }) => {
  if (typeof document === 'undefined') return null;
  return createPortal(<div id={id} className="hidden print:block">{children}</div>, document.body);
};
