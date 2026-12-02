import React from 'react';
import { ChoiceButtons } from '../../common/FieldKit';
import { Slider, Toggle } from '../../common/PanelKit';
import { boostBass, changeSpeed, echo, equalize, EQ_BANDS, gainDb, loop, matchLoudness, reverb, reverse, shiftPitch } from '../../../lib/more/audioFx';
import type { AudioFormat } from '../../../lib/more/audioFormats';
import { FileTool, type FileToolConfig } from './FileTool';

const ALL: AudioFormat[] = ['mp3', 'm4a', 'opus', 'flac', 'wav'];
const num = (value: unknown): number => Number(value);

const tool = (config: FileToolConfig): React.FC => () => <FileTool config={config} />;

export const AudioConverter = tool({
  noSample: true,
  fileBase: 'converted', intro: 'Choose any audio file, such as a voice note, a song or a recording, and save it as MP3, M4A, Opus, FLAC or WAV.',
  initial: {}, formats: ALL, defaultFormat: 'mp3', run: (sound) => sound, actionLabel: 'Convert audio',
});

const SIZES = ['1', '2', '5', '10', '16', '25'];
/** The kilobits a second that make `mb` megabytes last `seconds`, with a small margin for the file header. */
const fitKbps = (mb: number, seconds: number): number => Math.floor((mb * 1024 * 1024 * 8 * 0.97 - 16000) / Math.max(1, seconds) / 1000);
export const CompressAudio = tool({
  noSample: true,
  fileBase: 'smaller', controlsTitle: 'Size limit', intro: 'Choose a recording and say how big the file may be. The quality is worked out for you.',
  initial: { target: '5' }, formats: ['mp3', 'm4a', 'opus'], defaultFormat: 'mp3', run: (sound) => sound, actionLabel: 'Make it smaller',
  controls: (s, set) => (
    <>
      <ChoiceButtons label="The file must be smaller than" value={String(s.target)} onChange={(target) => set({ target })} options={SIZES.map((size) => ({ value: size, label: `${size} MB` }))} />
      <p className="text-xs text-slate-600">16 MB is the WhatsApp limit for a shared file. 25 MB is what most email accounts allow.</p>
    </>
  ),
  summary: (s) => `under ${s.target} MB`,
  kbps: (s, seconds, source) => Math.max(8, Math.min(320, fitKbps(num(s.target), seconds), source > 0 ? Math.max(24, source) : 320)),
  sizeNote: (s, seconds, source) => {
    const wanted = fitKbps(num(s.target), seconds);
    if (source > 0 && source <= Math.min(wanted, 320)) return `Your file is only about ${source} kilobits a second already, so it cannot be made much smaller than it is without lowering the quality on purpose. Choose a smaller limit, or tick Mono.`;
    if (wanted >= 320) return 'This recording is short enough to fit at the best quality (320 kilobits a second), so the file will be smaller than your limit.';
    if (wanted < 24) return `To fit under ${s.target} MB this recording would have to be squeezed to about ${Math.max(1, wanted)} kilobits a second, which sounds poor. Choose a bigger limit, or the Mono tick.`;
    return `To fit under ${s.target} MB the sound is saved at about ${wanted} kilobits a second. ${wanted < 48 ? 'That is fine for speech but thin for music.' : wanted < 96 ? 'That is good for speech and acceptable for music.' : 'That is good for music too.'}`;
  },
});

export const ExtractAudio = tool({
  noSample: true,
  fileBase: 'audio', intro: 'Choose a video, such as a recording, a lecture or a clip from your phone, and save only its sound.', video: true, maxMinutes: 30,
  initial: {}, formats: ALL, defaultFormat: 'm4a', run: (sound) => sound, actionLabel: 'Get the audio',
});

export const VideoToMp3 = tool({
  noSample: true,
  fileBase: 'audio', intro: 'Choose a video and save its sound as an MP3 file that plays everywhere.', video: true, maxMinutes: 30,
  initial: {}, formats: ['mp3'], defaultFormat: 'mp3', lockFormat: true, run: (sound) => sound, actionLabel: 'Make MP3',
});

const SPEEDS = ['0.5', '0.75', '1', '1.25', '1.5', '1.75', '2'];
export const SpeedChanger = tool({
  fileBase: 'speed', controlsTitle: 'Speed', intro: 'Choose a recording, then play it faster or slower. People can keep their normal voice, or the pitch can move with the speed.', maxMinutes: 12,
  initial: { speed: 1.25, keepPitch: true }, formats: ALL, defaultFormat: 'mp3', actionLabel: 'Change the speed',
  run: (sound, rate, s) => changeSpeed(sound, rate, num(s.speed), Boolean(s.keepPitch)),
  controls: (s, set) => (
    <>
      <ChoiceButtons label="Quick speeds" value={SPEEDS.includes(String(s.speed)) ? String(s.speed) : ''} onChange={(speed) => set({ speed: Number(speed) })} options={SPEEDS.map((speed) => ({ value: speed, label: `${speed}x` }))} />
      <Slider label="Speed" value={num(s.speed)} min={0.25} max={4} step={0.05} unit="x" onChange={(speed) => set({ speed })} />
      <Toggle label="Keep the voice pitch the same" checked={Boolean(s.keepPitch)} onChange={(keepPitch) => set({ keepPitch })} hint="On: a lecture at 1.5x still sounds like the same person. Off: like a record played faster, higher and chipmunk-like." />
      <p className="text-xs text-slate-600">1.25x to 1.5x is comfortable for lectures and podcasts. Going below 0.5x or above 2x with the pitch kept can sound watery.</p>
    </>
  ),
  summary: (s) => `${s.speed}x speed${s.keepPitch ? ', same pitch' : ''}`,
});

const STEPS = [['-12', 'Octave down'], ['-5', '5 down'], ['-2', '2 down'], ['2', '2 up'], ['5', '5 up'], ['12', 'Octave up']];
export const PitchChanger = tool({
  fileBase: 'pitch', controlsTitle: 'Pitch', intro: 'Choose a song or recording and make it higher or lower, in steps of one note, to match your voice or a different key.', maxMinutes: 12,
  initial: { semitones: 2, keepLength: true }, formats: ALL, defaultFormat: 'mp3', actionLabel: 'Change the pitch',
  run: (sound, rate, s) => (num(s.semitones) === 0 ? sound : shiftPitch(sound, rate, num(s.semitones), Boolean(s.keepLength))),
  controls: (s, set) => (
    <>
      <ChoiceButtons label="Quick steps" value={STEPS.some(([value]) => value === String(s.semitones)) ? String(s.semitones) : ''} onChange={(semitones) => set({ semitones: Number(semitones) })} options={STEPS.map(([value, label]) => ({ value: value!, label: label! }))} />
      <Slider label="Pitch" value={num(s.semitones)} min={-12} max={12} step={1} unit="notes" onChange={(semitones) => set({ semitones })} />
      <Toggle label="Keep the same length" checked={Boolean(s.keepLength)} onChange={(keepLength) => set({ keepLength })} hint="On: only the pitch changes. Off: the sound also gets faster when higher and slower when lower, like a record." />
      <p className="text-xs text-slate-600">One note is one piano key, 12 notes is one octave. A change of 1 to 3 notes sounds natural; more makes voices sound different.</p>
    </>
  ),
  summary: (s) => `${num(s.semitones) > 0 ? '+' : ''}${s.semitones} notes`,
});

export const ReverseAudio = tool({
  fileBase: 'reversed', intro: 'Choose a recording and play it backwards, for a sound effect, a puzzle, or a funny voice message.',
  initial: {}, formats: ALL, defaultFormat: 'mp3', run: (sound) => reverse(sound), actionLabel: 'Reverse the audio',
});

export const AudioLooper = tool({
  fileBase: 'looped', controlsTitle: 'Repeats', previewSettings: (s, pieceSeconds) => ({ ...s, times: Math.min(Number(s.times), Math.ceil(20 / Math.max(0.5, pieceSeconds)) + 1) }), intro: 'Choose a short sound or beat and repeat it as many times as you like, with a soft join so there is no click.', maxMinutes: 10,
  initial: { times: 4, fade: '0.05' }, formats: ALL, defaultFormat: 'mp3', actionLabel: 'Make the loop',
  run: (sound, rate, s) => loop(sound, rate, num(s.times), num(s.fade)),
  controls: (s, set, info) => (
    <>
      <Slider label="Repeat" value={num(s.times)} min={2} max={50} step={1} unit="times" onChange={(times) => set({ times })} />
      <ChoiceButtons label="Soft join between repeats" value={String(s.fade)} onChange={(fade) => set({ fade })} options={[{ value: '0', label: 'None' }, { value: '0.05', label: 'Short' }, { value: '0.25', label: 'Medium' }, { value: '1', label: 'Long' }]} />
      <p className="text-xs text-slate-600">The result will last about {Math.round(info.seconds * num(s.times) * 10) / 10 > 60 ? `${Math.round((info.seconds * num(s.times)) / 6) / 10} minutes` : `${Math.round(info.seconds * num(s.times) * 10) / 10} seconds`}.</p>
    </>
  ),
  summary: (s) => `repeated ${s.times} times`,
});

export const VolumeBooster = tool({
  fileBase: 'louder', controlsTitle: 'Loudness', intro: 'Choose a quiet recording, such as a lecture, a call or a voice note, and make it louder without harsh crackling.',
  initial: { db: 9, limit: true, even: false }, formats: ALL, defaultFormat: 'mp3', actionLabel: 'Make it louder',
  run: (sound, _rate, s) => {
    const base = s.even ? matchLoudness(sound) : sound;
    return num(s.db) === 0 ? base : gainDb(base, num(s.db), Boolean(s.limit));
  },
  controls: (s, set) => (
    <>
      <Slider label="Boost" value={num(s.db)} min={-12} max={30} step={1} unit="dB" onChange={(db) => set({ db })} />
      <p className="text-xs text-slate-600">+6 dB is about twice as loud, +12 dB about four times. {num(s.db) >= 20 ? 'This much will also make background hiss much louder.' : ''}</p>
      <Toggle label="Round off the peaks softly" checked={Boolean(s.limit)} onChange={(limit) => set({ limit })} hint="Stops loud parts from crackling. Leave it on." />
      <Toggle label="First bring it to a normal listening level" checked={Boolean(s.even)} onChange={(even) => set({ even })} hint="Good for a very quiet recording. The boost above is added after." />
    </>
  ),
  summary: (s) => `${num(s.db) > 0 ? '+' : ''}${s.db} dB`,
});

export const BassBooster = tool({
  fileBase: 'bass', controlsTitle: 'Bass', intro: 'Choose a song or recording and add more bass, or take it away, and hear the difference before you save.',
  initial: { amount: 50, frequency: '120' }, formats: ALL, defaultFormat: 'mp3', actionLabel: 'Boost the bass',
  run: (sound, rate, s) => boostBass(sound, rate, num(s.amount), num(s.frequency)),
  controls: (s, set) => (
    <>
      <Slider label="Bass boost" value={num(s.amount)} min={0} max={100} step={5} unit="%" onChange={(amount) => set({ amount })} />
      <ChoiceButtons label="How deep" value={String(s.frequency)} onChange={(frequency) => set({ frequency })} options={[{ value: '80', label: 'Deep rumble' }, { value: '120', label: 'Warm' }, { value: '200', label: 'Punchy' }]} />
      <p className="text-xs text-slate-600">Small phone and laptop speakers cannot play very low sound, so Punchy is often easier to hear there. If it starts to sound muddy, lower the boost.</p>
    </>
  ),
  summary: (s) => `bass +${s.amount}%`,
});

const EQ_PRESETS: Record<string, number[]> = { flat: [0, 0, 0, 0, 0], bass: [8, 3, 0, 0, 0], treble: [0, 0, 0, 4, 8], voice: [-6, 0, 4, 5, 0], warm: [4, 3, 0, -2, -4], bright: [-2, 0, 2, 4, 6] };
export const Equalizer = tool({
  fileBase: 'equalized', controlsTitle: 'Equalizer', intro: 'Choose a recording, then raise or lower the low, middle and high sounds with five sliders, or start from a preset.',
  initial: { b0: 0, b1: 0, b2: 0, b3: 0, b4: 0, preset: 'flat' }, formats: ALL, defaultFormat: 'mp3', actionLabel: 'Apply the equalizer',
  run: (sound, rate, s) => equalize(sound, rate, [0, 1, 2, 3, 4].map((index) => num(s[`b${index}`]))),
  controls: (s, set) => (
    <>
      <ChoiceButtons label="Start from" value={String(s.preset)} onChange={(preset) => { const gains = EQ_PRESETS[preset] ?? EQ_PRESETS.flat!; set({ preset, b0: gains[0]!, b1: gains[1]!, b2: gains[2]!, b3: gains[3]!, b4: gains[4]! }); }}
        options={[{ value: 'flat', label: 'Flat' }, { value: 'bass', label: 'More bass' }, { value: 'treble', label: 'More treble' }, { value: 'voice', label: 'Clear voice' }, { value: 'warm', label: 'Warm' }, { value: 'bright', label: 'Bright' }]} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {EQ_BANDS.map((band, index) => (
          <Slider key={band.frequency} label={band.label} value={num(s[`b${index}`])} min={-12} max={12} step={1} unit="dB" onChange={(value) => set({ [`b${index}`]: value, preset: '' })} />
        ))}
      </div>
      <p className="text-xs text-slate-600">60 Hz is the thump of a kick drum, 230 Hz the body of a voice, 910 Hz the middle, 3.6 kHz the clarity of speech and 12 kHz the sparkle.</p>
    </>
  ),
  summary: () => 'five-band equalizer',
});

export const EchoEffect = tool({
  fileBase: 'echo', controlsTitle: 'Echo', intro: 'Choose a voice or a sound and add an echo that repeats and fades, from a small slap to a canyon.', maxMinutes: 15,
  initial: { delay: '0.35', feedback: 0.45, mix: 0.6 }, formats: ALL, defaultFormat: 'mp3', actionLabel: 'Add the echo',
  run: (sound, rate, s) => echo(sound, rate, num(s.delay), num(s.feedback), num(s.mix)),
  controls: (s, set) => (
    <>
      <ChoiceButtons label="Time between echoes" value={String(s.delay)} onChange={(delay) => set({ delay })} options={[{ value: '0.1', label: 'Slap' }, { value: '0.2', label: 'Short' }, { value: '0.35', label: 'Medium' }, { value: '0.6', label: 'Long' }, { value: '1', label: 'Canyon' }]} />
      <Slider label="How many repeats" value={num(s.feedback)} min={0} max={0.85} step={0.05} unit="" onChange={(feedback) => set({ feedback })} />
      <Slider label="Echo volume" value={num(s.mix)} min={0.1} max={1} step={0.05} unit="" onChange={(mix) => set({ mix })} />
      <p className="text-xs text-slate-600">The file gets a little longer so the last echo can fade away instead of being cut off.</p>
    </>
  ),
  summary: (s) => `echo every ${s.delay} s`,
});

const ROOMS: Record<string, [number, number, number]> = { small: [0.25, 0.5, 0.3], hall: [0.6, 0.4, 0.4], church: [0.9, 0.3, 0.5] };
export const ReverbEffect = tool({
  fileBase: 'reverb', controlsTitle: 'Room', intro: 'Choose a voice or an instrument and place it in a room, a hall or a church. Hear it before you save.', maxMinutes: 12,
  initial: { room: 'hall', size: 0.6, damping: 0.4, mix: 0.4 }, formats: ALL, defaultFormat: 'mp3', actionLabel: 'Add the room sound',
  run: (sound, rate, s) => reverb(sound, rate, num(s.size), num(s.damping), num(s.mix)),
  controls: (s, set) => (
    <>
      <ChoiceButtons label="Place" value={String(s.room)} onChange={(room) => { const [size, damping, mix] = ROOMS[room]!; set({ room, size, damping, mix }); }} options={[{ value: 'small', label: 'Small room' }, { value: 'hall', label: 'Hall' }, { value: 'church', label: 'Church' }]} />
      <Slider label="Room size" value={num(s.size)} min={0} max={1} step={0.05} unit="" onChange={(size) => set({ size, room: '' })} />
      <Slider label="Softness of the echo" value={num(s.damping)} min={0} max={1} step={0.05} unit="" onChange={(damping) => set({ damping, room: '' })} />
      <Slider label="Amount of room" value={num(s.mix)} min={0.05} max={1} step={0.05} unit="" onChange={(mix) => set({ mix, room: '' })} />
    </>
  ),
  summary: (s) => ({ small: 'small room', hall: 'hall', church: 'church' } as Record<string, string>)[String(s.room)] ?? `room size ${s.size}`,
});

export const Mp3BitrateChanger = tool({
  noSample: true,
  fileBase: 'bitrate', controlsTitle: 'About bitrate', intro: 'Choose an MP3 or any audio file and save it again as an MP3 at the bitrate you want, smaller for sharing or better for listening.',
  initial: {}, formats: ['mp3'], defaultFormat: 'mp3', lockFormat: true, run: (sound) => sound, actionLabel: 'Save as MP3',
  controls: () => (
    <p className="text-xs text-slate-600">Bitrate is how many kilobits of sound are kept each second. 64 is for speech, 128 is the normal size of music, 192 and above is for careful listening, and 320 is the best an MP3 can be. Pick it under File type and size.</p>
  ),
});

