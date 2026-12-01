import React, { useEffect, useMemo, useState } from 'react';
import { FileDropZone } from '../common/FileDropZone';
import { MakerSection } from '../common/MakerSection';
import { ToolNotes } from '../common/ToolNotes';
import { ChoiceButtons, fieldClass } from '../common/FieldKit';
import { Toggle } from '../common/PanelKit';
import { ConfirmButton } from './shared/ConfirmButton';
import { CopyMain, DevLayout, OutputBox, ResultPanel, panelSecond } from './devtools/DevLayout';
import { useTranslation } from 'react-i18next';

type ToolMode = 'encode' | 'decode' | 'hash';
type HashAlgorithm = 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512';
type HashInput = 'text' | 'file';
const MAX_HASH_FILE_BYTES = 100 * 1024 * 1024;

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary);
}

function encodeUtf8(text: string, urlSafe: boolean): string {
  const encoded = bytesToBase64(new TextEncoder().encode(text));
  return urlSafe ? encoded.replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/g, '') : encoded;
}

function decodeUtf8(base64: string, urlSafe: boolean): string {
  const compact = base64.replace(/\s+/g, '');
  if (!compact) throw new Error('Enter Base64 text to decode.');
  const normalized = urlSafe ? compact.replaceAll('-', '+').replaceAll('_', '/') : compact;
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(normalized) || /=/.test(normalized.slice(0, -2))) {
    throw new Error('The input contains characters that are not valid Base64.');
  }
  const unpadded = normalized.replace(/=+$/g, '');
  if (unpadded.length % 4 === 1) throw new Error('The Base64 length is invalid.');
  const padded = unpadded + '='.repeat((4 - (unpadded.length % 4)) % 4);
  let binary: string;
  try {
    binary = atob(padded);
  } catch {
    throw new Error('Could not decode this Base64 input. Check its characters and padding.');
  }
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    throw new Error('This Base64 decodes to binary data, not valid UTF-8 text. Use a file decoder for binary content.');
  }
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

const SAMPLE_TEXT = 'Hello from MyDailyUtils! नमस्ते 👋';
const MODE_LABEL: Record<ToolMode, string> = { encode: 'Encode to Base64', decode: 'Decode Base64', hash: 'Hash or checksum' };

/** Base64 encode and decode and SHA hashes of text or a file, worked out as you type. Done in your browser. */
export const Base64Hash: React.FC = () => {
  const { t, i18n } = useTranslation();
  const [mode, setMode] = useState<ToolMode>('encode');
  const [input, setInput] = useState(SAMPLE_TEXT);
  const [urlSafe, setUrlSafe] = useState(false);
  const [algorithm, setAlgorithm] = useState<HashAlgorithm>('SHA-256');
  const [hashInput, setHashInput] = useState<HashInput>('text');
  const [file, setFile] = useState<File | null>(null);
  const [hash, setHash] = useState<{ value: string; error: string; working: boolean }>({ value: '', error: '', working: false });

  // Encode and decode are instant, so they follow the text as it is typed.
  const coded = useMemo(() => {
    if (mode === 'hash' || !input) return { value: '', error: '' };
    try { return { value: mode === 'encode' ? encodeUtf8(input, urlSafe) : decodeUtf8(input, urlSafe), error: '' }; }
    catch (reason) { return { value: '', error: reason instanceof Error ? reason.message : 'Could not convert this text.' }; }
  }, [mode, input, urlSafe]);

  // A hash is worked out a moment after the text or file changes.
  useEffect(() => {
    if (mode !== 'hash') return undefined;
    let cancelled = false;
    const source = hashInput === 'file' ? file : input;
    if (!source) { setHash({ value: '', error: '', working: false }); return undefined; }
    if (hashInput === 'file' && file && file.size > MAX_HASH_FILE_BYTES) { setHash({ value: '', error: 'File hashing is limited to 100 MB in the browser. Use a desktop tool for bigger files.', working: false }); return undefined; }
    if (!globalThis.crypto?.subtle) { setHash({ value: '', error: 'Secure browser cryptography is not available here. Open this page over HTTPS.', working: false }); return undefined; }
    setHash((current) => ({ ...current, working: true }));
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const data = hashInput === 'file' && file ? await file.arrayBuffer() : new TextEncoder().encode(input);
          const digest = await crypto.subtle.digest(algorithm, data);
          if (!cancelled) setHash({ value: bytesToHex(new Uint8Array(digest)), error: '', working: false });
        } catch (reason) {
          if (!cancelled) setHash({ value: '', error: reason instanceof Error ? `Hash calculation failed: ${reason.message}` : 'Hash calculation failed.', working: false });
        }
      })();
    }, 150);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [mode, hashInput, file, input, algorithm]);

  const output = mode === 'hash' ? hash.value : coded.value;
  const problem = mode === 'hash' ? hash.error : coded.error;
  const status = !output ? (mode === 'hash' && hash.working ? 'Working it out…' : '')
    : mode === 'hash' ? `${algorithm} · ${output.length / 2} bytes${hashInput === 'file' && file ? ` · ${file.name}` : ''}`
    : `${input.length.toLocaleString('en-IN')} → ${output.length.toLocaleString('en-IN')} characters`;
  const changed = mode !== 'encode' || input !== SAMPLE_TEXT || urlSafe || file !== null;

  return (
    <DevLayout
      options={<>
        <MakerSection step={1} title="What to do" summary={`${MODE_LABEL[mode]}${mode === 'hash' ? ` · ${algorithm}` : urlSafe ? ' · URL-safe' : ''}`} openAlways openOnDesktop rememberAs="base64-mode">
          <div className="space-y-3">
            <ChoiceButtons label="What to do" value={mode} onChange={(value) => setMode(value as ToolMode)} options={(['encode', 'decode', 'hash'] as const).map((value) => ({ value, label: MODE_LABEL[value] }))} />
            {mode !== 'hash' && <Toggle label="URL-safe Base64" hint="Uses - and _ instead of + and /, and leaves out the = padding when encoding, as in web tokens and links." checked={urlSafe} onChange={setUrlSafe} />}
            {mode === 'hash' && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-slate-700">Hash this</p>
                  <ChoiceButtons label="Hash this" value={hashInput} onChange={(value) => setHashInput(value as HashInput)} options={[{ value: 'text', label: 'Text' }, { value: 'file', label: 'A file' }]} />
                </div>
                <label className="block text-xs font-semibold text-slate-700">Algorithm
                  <select value={algorithm} onChange={(event) => setAlgorithm(event.target.value as HashAlgorithm)} className={fieldClass}>
                    <option>SHA-256</option><option>SHA-384</option><option>SHA-512</option><option>SHA-1</option>
                  </select>
                </label>
              </div>
            )}
          </div>
        </MakerSection>
        <MakerSection step={2} title={mode === 'hash' && hashInput === 'file' ? 'Your file' : mode === 'decode' ? 'Base64 to decode' : 'Your text'} summary={mode === 'hash' && hashInput === 'file' ? (file?.name ?? 'No file yet') : `${input.length.toLocaleString('en-IN')} characters`} openAlways openOnDesktop rememberAs="base64-input">
          {mode === 'hash' && hashInput === 'file' ? (
            <div className="space-y-2">
              <FileDropZone onFiles={(files) => setFile(files[0] ?? null)} />
              {file && <p className="text-xs text-slate-600">Chosen: <strong>{file.name}</strong> ({(file.size / 1024 / 1024).toFixed(2)} MB)</p>}
            </div>
          ) : (
            <label className="block text-xs font-semibold text-slate-700">{mode === 'encode' ? 'Plain text (UTF-8)' : mode === 'decode' ? 'Base64 text' : 'Text to hash (UTF-8)'}
              <textarea value={input} onChange={(event) => setInput(event.target.value)} spellCheck={false} rows={10} placeholder={mode === 'decode' ? 'Paste Base64 text to decode' : 'Type or paste text'} className={`${fieldClass} resize-y font-mono text-xs leading-relaxed`} />
              <span className="mt-1 flex justify-between font-normal text-slate-500">
                <button type="button" onClick={() => setInput(mode === 'decode' ? encodeUtf8(SAMPLE_TEXT, urlSafe) : SAMPLE_TEXT)} className="font-semibold text-orange-800 underline">Use a sample</button>
                <span>{input.length.toLocaleString('en-IN')} characters</span>
              </span>
            </label>
          )}
        </MakerSection>
        <ToolNotes folded items={[
          'Base64 is a way of writing data as text, not encryption: anyone can decode it.',
          'SHA hashes are one-way fingerprints. The same text or file always gives the same hash, and a hash cannot be turned back into the text.',
          mode === 'hash' && hashInput === 'file' ? <span key="memory" lang={i18n.language}>{t('base64Upload.memory')}</span> : 'Everything is worked out in this browser. Nothing is uploaded.',
        ]} />
      </>}
      panel={(
        <ResultPanel status={status} error={problem || undefined}>
          <OutputBox value={output} label={mode === 'hash' ? `${algorithm} hash` : mode === 'encode' ? 'Base64 output' : 'Decoded text'} placeholder={mode === 'hash' && hashInput === 'file' ? 'Choose a file to see its hash.' : 'Type some text to see the result.'} tall />
          <div className="flex flex-wrap gap-2">
            <CopyMain text={output} />
            {mode === 'decode' && output && <button type="button" onClick={() => { setMode('encode'); setInput(output); }} className={panelSecond}>Encode it back</button>}
            {mode === 'encode' && output && <button type="button" onClick={() => { setMode('decode'); setInput(output); }} className={panelSecond}>Decode it back</button>}
          </div>
          <ConfirmButton label="Start again" onConfirm={() => { setMode('encode'); setInput(SAMPLE_TEXT); setUrlSafe(false); setFile(null); setHashInput('text'); setAlgorithm('SHA-256'); }} disabled={!changed} />
        </ResultPanel>
      )}
    />
  );
};
