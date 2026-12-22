import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Download, Loader2, Send } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { InfoPageLayout } from '../components/layout/InfoPageLayout';
import { OFFLINE_FORM_TOPIC_NOTE, OFFLINE_SAMPLE_FILE, OFFLINE_SAMPLE_HEADING, OFFLINE_VERSION, offlineSections } from '../content/offlineVersion';
import { getListedTopics, topicNameKey } from '../config/topics';

const FIELD = 'w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500';
const LABEL = 'block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5';
const KINDS = ['School or college', 'Office or company', 'Government or public body', 'Shop, clinic or small business', 'Just for myself', 'Something else'];

export const OfflineVersionPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const english = i18n.getFixedT('en');
  const topics = getListedTopics();
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [scope, setScope] = useState<'all' | 'some'>('all');
  const [chosen, setChosen] = useState<string[]>([]);

  const toggle = (id: string) => setChosen((list) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]));

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus('loading');
    setErrorMessage('');
    const form = e.currentTarget;
    const formData = new FormData(form);
    formData.append('access_key', 'e220cf89-97f3-4f17-9067-c171d9a92c22');
    formData.append('subject', 'Offline website version request - MyDailyUtils');
    formData.append('tools', scope === 'all' ? 'All tools' : (chosen.map((id) => english(topicNameKey(id))).join(', ') || 'Chosen by name below'));
    try {
      const response = await fetch('https://api.web3forms.com/submit', { method: 'POST', body: formData });
      const data = await response.json();
      if (data.success) {
        setStatus('success');
        form.reset();
        setScope('all');
        setChosen([]);
      } else {
        setStatus('error');
        setErrorMessage(typeof data.message === 'string' && data.message ? data.message : 'The request could not be sent. Please try again, or use the contact page.');
      }
    } catch {
      setStatus('error');
      setErrorMessage('The request could not be sent. Check your connection and try again, or use the contact page.');
    }
  };

  return (
    <InfoPageLayout title={OFFLINE_VERSION.title} subtitle={OFFLINE_VERSION.subtitle} description={OFFLINE_VERSION.description} contentLanguage="en">
      {offlineSections().map((section) => (
        <section key={section.heading} className="space-y-3">
          <h2 className="text-xl font-bold text-slate-900">{section.heading}</h2>
          {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          {section.heading === OFFLINE_SAMPLE_HEADING && (
            <a href={OFFLINE_SAMPLE_FILE} download="image-resizer-offline.html" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700">
              <Download className="h-4 w-4" aria-hidden="true" />Download the Image resizer (one file)
            </a>
          )}
        </section>
      ))}

      <section id="request" className="space-y-4 scroll-mt-20">
        <h2 className="text-xl font-bold text-slate-900">Ask for the offline version</h2>
        <p className="rounded-xl border border-indigo-100 bg-indigo-50/70 px-4 py-3 text-xs leading-relaxed text-slate-600">
          What you type here (your name, organisation, email and choices) is sent to us through a form service so we can reply. Your files are never involved. See the <Link to="/privacy" className="font-semibold text-indigo-700 underline">Privacy Policy</Link>.
        </p>
        {status === 'success' ? (
          <div role="status" aria-live="polite" className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-center">
            <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" aria-hidden="true" />
            <h3 className="text-base font-semibold text-emerald-900">Request sent</h3>
            <p className="text-xs text-emerald-700">Thank you. We will reply by email with what is included and how to start it.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <input type="checkbox" name="botcheck" className="hidden" style={{ display: 'none' }} tabIndex={-1} aria-hidden="true" />
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="offline-name" className={LABEL}>Your name</label>
                <input id="offline-name" name="name" type="text" required maxLength={80} autoComplete="name" className={FIELD} />
              </div>
              <div>
                <label htmlFor="offline-email" className={LABEL}>Email</label>
                <input id="offline-email" name="email" type="email" required maxLength={120} autoComplete="email" placeholder="you@example.com" className={FIELD} />
              </div>
              <div>
                <label htmlFor="offline-org" className={LABEL}>School, office or business</label>
                <input id="offline-org" name="organisation" type="text" maxLength={120} autoComplete="organization" className={FIELD} />
              </div>
              <div>
                <label htmlFor="offline-kind" className={LABEL}>What kind of place</label>
                <select id="offline-kind" name="kind" defaultValue={KINDS[0]} className={FIELD}>
                  {KINDS.map((kind) => <option key={kind} value={kind}>{kind}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="offline-computers" className={LABEL}>How many computers (roughly)</label>
                <input id="offline-computers" name="computers" type="text" inputMode="numeric" maxLength={20} className={FIELD} />
              </div>
            </div>

            <fieldset>
              <legend className={LABEL}>Which tools</legend>
              <div className="flex flex-wrap gap-2" role="radiogroup">
                {([['all', 'All tools'], ['some', 'Only some topics']] as const).map(([id, label]) => (
                  <label key={id} className={`flex min-h-10 cursor-pointer items-center rounded-full border px-4 text-sm font-semibold ${scope === id ? 'border-orange-500 bg-orange-50 text-orange-900' : 'border-slate-200 bg-white text-slate-700'}`}>
                    <input type="radio" name="scope-choice" className="sr-only" checked={scope === id} onChange={() => setScope(id)} />{label}
                  </label>
                ))}
              </div>
              <p className="mt-2 text-xs leading-5 text-slate-500">{OFFLINE_FORM_TOPIC_NOTE}</p>
              {scope === 'some' && (
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {topics.map((topic) => (
                    <li key={topic.id}>
                      <label className="flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800">
                        <input type="checkbox" checked={chosen.includes(topic.id)} onChange={() => toggle(topic.id)} className="h-4 w-4 accent-orange-600" />
                        {t(topicNameKey(topic.id))}
                      </label>
                    </li>
                  ))}
                </ul>
              )}
            </fieldset>

            <div>
              <label htmlFor="offline-message" className={LABEL}>Tools by name, or anything else we should know (optional)</label>
              <textarea id="offline-message" name="message" rows={4} maxLength={1500} placeholder="For example: merge PDF, compress PDF, the printable sheets, our logo on the pages" className={FIELD} />
            </div>

            {status === 'error' && (
              <div role="alert" className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
            )}

            <button type="submit" disabled={status === 'loading'} className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:bg-indigo-400">
              {status === 'loading' ? (<><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /><span>Sending</span></>) : (<><Send className="h-4 w-4" aria-hidden="true" /><span>Send request</span></>)}
            </button>
          </form>
        )}
      </section>

      <p>
        See also <Link to="/why-trust-us" className="font-semibold text-indigo-700 underline">why trust us</Link>,{' '}
        <Link to="/guides/how-to-check-a-tool-keeps-your-files-private" className="font-semibold text-indigo-700 underline">how to check a tool keeps your files private</Link> and{' '}
        <Link to="/free-no-limits" className="font-semibold text-indigo-700 underline">free, no limits</Link>.
      </p>
    </InfoPageLayout>
  );
};

export default OfflineVersionPage;
