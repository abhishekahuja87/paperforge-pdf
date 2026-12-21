/**
 * Text of the "Offline website version" page. One source for the page and the pre-rendered HTML copy.
 * The "What we checked" part comes from src/content/offlineCheck.generated.ts, which scripts/check-offline.mjs writes,
 * so the page can only say what the last scan really found. Do not hand-write numbers or dates here.
 */
import { OFFLINE_CHECK } from './offlineCheck.generated';

export interface OfflineSection {
  heading: string;
  paragraphs: string[];
}

export const OFFLINE_VERSION = {
  path: '/offline-website-version',
  title: 'Offline website version: use these tools with no internet',
  subtitle: 'Work with your favourite tools offline. No internet, no files sent anywhere, everything on your own computer or server. Switch the internet off and see for yourself.',
  description:
    'Ask for an offline copy of MyDailyUtils to keep on your own computer or server. The tools work with no internet and your files never leave your device.',
};

const formatDate = (iso: string): string => {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(Date.UTC(year!, month! - 1, day!)).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
};

export const OFFLINE_SAMPLE_HEADING = 'Try one tool now';
export const OFFLINE_SAMPLE_FILE = '/downloads/image-resizer-offline.html';

export const OFFLINE_FORM_TOPIC_NOTE = 'Not sure which tools you need? Choose all of them. You can also name tools in the box below.';

/** The written part of the page, in order. The request form follows it on the page. */
export function offlineSections(): OfflineSection[] {
  const check = OFFLINE_CHECK;
  return [
    {
      heading: 'What it is',
      paragraphs: [
        'The offline website version is a copy of MyDailyUtils that you keep yourself, on one computer or on your own server. Open it and the tools work with no internet connection: merge and compress PDFs, resize photos, make printables, run the calculators and the rest.',
        'The tools already do their work inside your browser. The offline version goes one step further: the website itself also sits on your side, so nothing is loaded from outside and nothing needs the internet.',
      ],
    },
    {
      heading: 'Who it is for',
      paragraphs: [
        'Schools, colleges, offices, clinics, shops and anyone who cannot, or would rather not, send documents to outside websites. It also suits a place where the internet is slow or goes off, such as a school lab or a branch office.',
        'It is not only for organisations. If you want the tools on your own laptop for travel or a bad connection, you can ask too.',
      ],
    },
    {
      heading: 'How it would be used',
      paragraphs: [
        'On one computer: we send you the files and a short guide. You start it, open the address it shows in your browser and use the tools.',
        'For a whole office or school: one person puts the same folder on a server inside your network. Everyone else just opens that internal address in a browser. Nobody installs anything on their own computer, and no account is needed.',
        'We prepare each copy when you ask for it, so tell us which tools you need. We reply by email with what is included and how to start it.',
      ],
    },
    {
      heading: 'Check it yourself in a minute',
      paragraphs: [
        'Open any tool and wait for the page to finish loading, then switch off your Wi-Fi or unplug the network cable. Choose a file and use the tool. It keeps working, because the file is handled on your computer and not on a server.',
        'To look closer, open your browser\'s developer tools (press F12), go to the Network tab and use a tool. You will see the page files load, and no request carrying your file. On the live website you will also see requests for advertising and visit counts, and none of them carries your file. You do not have to take our word for it.',
      ],
    },
    {
      heading: OFFLINE_SAMPLE_HEADING,
      paragraphs: [
        'Download the Image resizer as one file and open it by double-click in your browser. Switch your Wi-Fi off, choose a photo and resize it. It works the same with the internet on or off, and the photo stays on your computer.',
        'This is a sample of one tool in one file. It has none of the advertising or visit counting of the website. The full offline version holds all the tools you ask for and is placed on a computer or a server, so it is more than one file.',
      ],
    },
    {
      heading: `What we checked (${formatDate(check.checkedOn)})`,
      paragraphs: [
        `We scanned ${check.filesScanned.toLocaleString('en-IN')} source files for any code that can reach the network. ${check.localOnly.length + check.outside.length} files do. ${check.localOnly.length} of them only talk to this site itself or to the device, for example to turn a file you just made into something you can share. ${check.outside.length} reach another site, and they are listed in full below.`,
        ...check.outside.map((item) => `${item.what} In the offline version: ${item.offline.toLowerCase()}`),
        'The scan runs every time the site is built, and a new piece of code that reaches the network stops the build until it has been read and listed. That is why the list above cannot quietly grow, and the date above is the date of the latest build.',
        'This is a scan of our own code, not an independent security audit, and it does not replace a review by your own IT team. It does not watch live traffic, which is why the steps above let you do that yourself.',
      ],
    },
    {
      heading: 'What is different from the website',
      paragraphs: [
        'The offline version has no advertising, no visit counting and no contact form, because those are the parts that reach other sites. The tools themselves are the same ones you use on the website.',
        'It does not update by itself. When we improve the tools, you can ask for a newer copy.',
      ],
    },
  ];
}
