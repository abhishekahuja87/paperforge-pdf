import { siteConfig } from '../../config/site';

/** Where the visitor's choice for the "Made with" line is kept. One choice applies to every printable tool on this device. */
export const PRINT_CREDIT_KEY = 'mdu.printCredit.v1';

export const creditHost = siteConfig.url.replace(/^https?:\/\/(www\.)?/, '');
export const creditText = `Made with ${creditHost}`;

/** The choice the visitor made themselves, or null when they have not chosen. */
export function readCreditChoice(): boolean | null {
  try {
    const v = window.localStorage.getItem(PRINT_CREDIT_KEY);
    return v === 'on' ? true : v === 'off' ? false : null;
  } catch { return null; }
}

/** The text to add at the bottom of each page of a downloaded PDF, or null when the visitor turned the line off. On until they choose. */
export function pdfCredit(defaultOn = true): string | null {
  const choice = readCreditChoice();
  return (choice ?? defaultOn) ? creditText : null;
}
