import React from 'react';
import { Link } from 'react-router-dom';
import { InfoPageLayout } from '../components/layout/InfoPageLayout';
import { siteConfig } from '../config/site';

export const PrivacyPage: React.FC = () => {
  return (
    <InfoPageLayout
        title="Privacy Policy"
        subtitle="Last updated: December 29, 2026"
        description="Read how MyDailyUtils handles browser-based file processing, local preferences, contact form submissions, advertising, and third-party resources."
      >

      <section className="space-y-3">
        <h2 className="text-xl font-bold text-slate-900">1. Local File Processing</h2>
        <p>
          At <strong>MyDailyUtils</strong> (https://www.mydailyutils.in), supported file operations are performed in your web browser. Files selected for these tools are not uploaded to MyDailyUtils for processing. Work is temporary unless you download it or the tool keeps some details in your browser on your device, as described in section 2; the site does not provide cloud storage for your files.
        </p>
        <p>
          The website loads pages and third-party resources. PDF tools load the PDF library’s supporting files (font maps, standard fonts and image decoders) from MyDailyUtils itself when a document needs them; they are not requested from another site, and the selected PDF is not sent anywhere for processing. Local file processing does not mean the website is offline or makes no network requests.
        </p>
        <p>
          One tool has an optional button that contacts another site. In the Globe video maker, “Use a picture of this place” sends only the place name to Wikipedia and Wikimedia Commons to find a free picture, and only when you tap it. Like any website you open, they can also see your internet address. Nothing else from that tool is sent.
        </p>
        <p>
          Calculators, converters, the word counter and the password generator run entirely in your browser: the numbers and text you enter are not sent to MyDailyUtils, and generated passwords are neither sent nor stored. Document digitization downloads its OCR worker, engine and English language model from this site. Recognition runs in the browser on the edited document; images and recognized text are not uploaded for OCR. Browser or network caches may retain the downloaded engine and model, but not the selected document through this feature.
        </p>
        <p>
          If your school, office or business cannot send documents to outside websites at all, you can ask for an <Link to="/offline-website-version" className="font-semibold text-indigo-700 underline">offline website version</Link>: a copy of the tools kept on your own computer or server, which loads nothing from other sites.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold text-slate-900">2. Local preferences</h2>
        <p>
          The site stores your language choice and tool-visit counts in your browser’s local storage. The counts are used to show labels such as “Frequent” or “Favorite.” Calculators also keep the numbers you last changed, so they are filled in when you come back; a “Start again” button under each calculator clears them. These preferences stay on your device and are not needed to process files. You can remove them by clearing this site’s browser storage.
        </p>
        <p>
          The home page can show a “Your recently used tools” row. The tools you pin or open are remembered as a short list of tool names in this browser’s local storage and are never sent to MyDailyUtils; the Clear button removes them. The site also installs a small service worker so it can be added to a home screen and open offline: it keeps copies of this site’s own pages and files in your browser’s cache, never files you choose and never content from other sites such as advertising or analytics. Clearing site data removes both.
        </p>
        <p>
          Some tools keep what you type in this browser’s local storage on your device so it is there when you return. Nothing is sent to MyDailyUtils. The Offer Poster Maker saves the shop name, tagline, heading and the WhatsApp, Facebook and Instagram details automatically (product photos are not saved). Group settle-up saves its group title, people’s names and expenses automatically. The Resume Builder, Quotation Generator and Rent Receipt Generator save your details (for example names, contact details, address, a landlord’s PAN number and your terms) only when you tick their “remember” box. Untick the box or clear this site’s browser data to remove them. Do not use these on a shared computer.
        </p>
        <p>
          If you tick “Remember my business details” in the GST Invoice Generator, your seller details, notes and bank details are kept in this browser’s local storage on your device until you untick the box or clear your browser data; buyer details and invoice items are not saved. If you choose to save a POS shop profile and inventory, they are stored in this browser’s IndexedDB on your device, including the shop details and inventory entered. Customer bills are not saved there. Saved profiles can be loaded or deleted in the POS tool, and clearing site data also removes them. Browser storage may be accessible to others using the same browser profile and may not persist in private browsing; keep a JSON backup.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold text-slate-900">3. Contact form (Web3Forms)</h2>
        <p>
          If you submit the <Link to="/contact" className="font-semibold text-indigo-700 underline">Contact form</Link>, your name, email address, and message are sent to Web3Forms, a third-party form service, to deliver your message. This is separate from file processing and does not send files selected in the tools. Web3Forms handles the submission under its own terms and privacy practices; do not include sensitive information in a message.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold text-slate-900">4. Advertising and third-party resources</h2>
        <p>
          Some tool pages offer a how-to video from our YouTube channel. Nothing is requested from YouTube until you press play. The video then plays from youtube-nocookie.com, YouTube’s privacy-enhanced player, and YouTube receives technical information such as your IP address and browser under <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" className="text-indigo-600 underline">Google’s Privacy Policy</a>. Your files are never part of this.
        </p>
        <p>
          The site displays Google AdSense advertisements. Google and other advertising technology providers enabled for the site may use cookies or similar technologies to serve and measure ads, including ads based on your prior visits to this site or other websites. Requests to these providers can include technical information such as your IP address, browser, and device details. Depending on your settings and applicable consent choices, information may also be used for ad personalization and fraud prevention.
        </p>
        <p>
          You can manage Google personalized advertising through <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer" className="text-indigo-600 underline">Google Ads Settings</a>. You can also use the <a href="https://optout.aboutads.info/" target="_blank" rel="noopener noreferrer" className="text-indigo-600 underline">Digital Advertising Alliance opt-out page</a> for participating companies. Read <a href="https://policies.google.com/technologies/ads" target="_blank" rel="noopener noreferrer" className="text-indigo-600 underline">Google’s advertising information</a> and its <a href="https://support.google.com/adsense/answer/9012903?hl=en" target="_blank" rel="noopener noreferrer" className="text-indigo-600 underline">Ad technology partner information</a> for more detail. The providers available can depend on the publisher’s AdSense settings.
        </p>
        <p>
          Where the law requires it, for example for visitors in the European Economic Area, the United Kingdom and Switzerland, a consent message from Google is shown so you can choose whether cookies and personalised advertising are used. You can change your choice later through that message or your browser settings.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold text-slate-900">5. Analytics</h2>
        <p>
          MyDailyUtils uses Google Tag Manager and Google Analytics to count visits and see which pages and tools are used. This can involve cookies or similar technologies and technical information such as your IP address, browser, device and the pages you view. We do not send the contents of files you select or numbers you type into tools to Google Analytics. In the European Economic Area, the United Kingdom and Switzerland, analytics cookies stay off until you make a choice in the consent message. You can also block them with your browser settings or Google’s browser add-on. Advertising providers may separately measure ad impressions and interactions as described above.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold text-slate-900">6. Questions and requests</h2>
        <p>
          For questions about this policy or a contact form submission, please use the <Link to="/contact" className="font-semibold text-indigo-700 underline">Contact page</Link>{siteConfig.contactEmail && (<> or email <a href={`mailto:${siteConfig.contactEmail}`} className="font-semibold text-indigo-700 underline">{siteConfig.contactEmail}</a></>)}. Requests about information submitted through Web3Forms may also depend on that provider’s handling of the submission.
        </p>
      </section>
    </InfoPageLayout>
  );
};

export default PrivacyPage;