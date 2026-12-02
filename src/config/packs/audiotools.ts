import audiotools from '../../locales/packs/audiotools.catalog.en.json';
import { definePackTool, type PackTool } from './types';

/** The audio toolkit (components/tools/audiotools, sound code in src/lib/more/audioFx.ts). Each tool is its own page and runs in the browser. */
export const AUDIOTOOLS_TOOLS: PackTool[] = [
  definePackTool({
    id: 'audio-converter', kind: 'audioConverter', guideKey: 'audioConverterGuide', category: 'media', icon: 'file-plus', tier: 'popular',
    keywords: ['audio converter', 'convert audio to mp3', 'm4a to mp3', 'wav to mp3', 'ogg to mp3', 'flac to mp3', 'opus to mp3', 'voice note to mp3', 'whatsapp audio to mp3', 'amr to mp3', 'aac to mp3', 'audio format converter online'],
  }, audiotools.toolCatalog),
  definePackTool({
    id: 'compress-audio', kind: 'audioCompress', guideKey: 'compressAudioGuide', category: 'media', icon: 'minimize', tier: 'popular',
    keywords: ['compress audio', 'reduce audio file size', 'compress mp3', 'make mp3 smaller', 'compress voice note', 'audio under 16mb whatsapp', 'shrink audio for email', 'audio compressor online', 'reduce mp3 size', 'compress wav'],
  }, audiotools.toolCatalog),
  definePackTool({
    id: 'extract-audio-from-video', kind: 'audioExtract', guideKey: 'extractAudioFromVideoGuide', category: 'media', icon: 'presentation', tier: 'popular',
    keywords: ['extract audio from video', 'video to audio', 'get audio from video', 'mp4 to audio', 'video to m4a', 'save sound from video', 'lecture video to audio', 'separate audio from video', 'strip audio from video', 'mov to audio'],
  }, audiotools.toolCatalog),
  definePackTool({
    id: 'video-to-mp3-converter', kind: 'audioVideoMp3', guideKey: 'videoToMp3ConverterGuide', category: 'media', icon: 'binary', tier: 'popular',
    keywords: ['video to mp3', 'mp4 to mp3', 'mov to mp3', 'convert video to mp3', 'webm to mp3', 'video to mp3 converter online', 'youtube video file to mp3', 'save song from video', 'mp3 from video', '3gp to mp3'],
  }, audiotools.toolCatalog),
  definePackTool({
    id: 'audio-speed-changer', kind: 'audioSpeed', guideKey: 'audioSpeedChangerGuide', category: 'media', icon: 'clock', tier: 'popular',
    keywords: ['change audio speed', 'speed up audio', 'slow down audio', 'audio speed changer', 'speed up mp3', 'slow down song', 'faster voice note', 'podcast speed 1.5x', 'change speed without changing pitch', 'time stretch audio'],
  }, audiotools.toolCatalog),
  definePackTool({
    id: 'audio-pitch-changer', kind: 'audioPitch', guideKey: 'audioPitchChangerGuide', category: 'media', icon: 'type', tier: 'popular',
    keywords: ['change pitch of audio', 'pitch changer online', 'change song key', 'raise pitch of song', 'lower pitch of mp3', 'pitch shifter', 'transpose song', 'change key of karaoke', 'voice pitch changer', 'semitone shifter'],
  }, audiotools.toolCatalog),
  definePackTool({
    id: 'reverse-audio', kind: 'audioReverse', guideKey: 'reverseAudioGuide', category: 'media', icon: 'rotate', tier: 'popular',
    keywords: ['reverse audio', 'play audio backwards', 'reverse mp3', 'reverse voice note', 'backwards audio online', 'reverse sound', 'reverse song', 'reverse recording', 'backward voice', 'reverse music'],
  }, audiotools.toolCatalog),
  definePackTool({
    id: 'audio-looper', kind: 'audioLooper', guideKey: 'audioLooperGuide', category: 'media', icon: 'plus', tier: 'popular',
    keywords: ['audio looper', 'loop audio', 'repeat audio', 'loop mp3', 'repeat song', 'loop sound online', 'make audio loop', 'repeat audio 10 times', 'seamless loop audio', 'audio repeater'],
  }, audiotools.toolCatalog),
  definePackTool({
    id: 'audio-volume-booster', kind: 'audioVolume', guideKey: 'audioVolumeBoosterGuide', category: 'media', icon: 'plus', tier: 'popular',
    keywords: ['volume booster', 'increase audio volume', 'make mp3 louder', 'boost audio volume', 'louder voice note', 'amplify audio', 'increase volume of recording', 'quiet audio fix', 'mp3 volume increaser', 'make recording louder'],
  }, audiotools.toolCatalog),
  definePackTool({
    id: 'bass-booster', kind: 'audioBass', guideKey: 'bassBoosterGuide', category: 'media', icon: 'dumbbell', tier: 'popular',
    keywords: ['bass booster', 'boost bass in mp3', 'increase bass of song', 'add bass to audio', 'bass boost online', 'heavy bass editor', 'make song bass heavy', 'bass enhancer', 'boost low frequencies', 'more bass audio'],
  }, audiotools.toolCatalog),
  definePackTool({
    id: 'audio-equalizer', kind: 'audioEqualizer', guideKey: 'audioEqualizerGuide', category: 'media', icon: 'grid', tier: 'popular',
    keywords: ['audio equalizer', 'online equalizer', 'mp3 equalizer', 'eq for audio file', 'equalise voice recording', 'treble booster', 'five band equalizer', 'audio eq online', 'adjust bass and treble', 'clear voice eq'],
  }, audiotools.toolCatalog),
  definePackTool({
    id: 'audio-echo-effect', kind: 'audioEcho', guideKey: 'audioEchoEffectGuide', category: 'media', icon: 'layers', tier: 'popular',
    keywords: ['add echo to audio', 'echo effect online', 'echo voice changer', 'add echo to voice', 'audio echo maker', 'echo effect for mp3', 'canyon echo', 'delay effect online', 'add echo to song', 'echo editor'],
  }, audiotools.toolCatalog),
  definePackTool({
    id: 'audio-reverb-effect', kind: 'audioReverb', guideKey: 'audioReverbEffectGuide', category: 'media', icon: 'globe', tier: 'popular',
    keywords: ['add reverb to audio', 'reverb effect online', 'reverb voice', 'add reverb to vocals', 'hall reverb online', 'church reverb effect', 'room sound effect', 'reverb editor', 'make voice sound in a hall', 'online reverb'],
  }, audiotools.toolCatalog),
  definePackTool({
    id: 'mp3-bitrate-changer', kind: 'audioBitrate', guideKey: 'mp3BitrateChangerGuide', category: 'media', icon: 'hash', tier: 'popular',
    keywords: ['mp3 bitrate changer', 'change mp3 bitrate', 'reduce mp3 bitrate', 'convert mp3 to 128kbps', 'mp3 to 320kbps', 'mp3 to 64kbps', 'mp3 quality changer', 'increase mp3 bitrate', 'mp3 bitrate converter', 'change kbps of mp3'],
  }, audiotools.toolCatalog),
  definePackTool({
    id: 'voice-recorder', kind: 'audioRecorder', guideKey: 'voiceRecorderGuide', category: 'media', icon: 'contact', tier: 'popular',
    keywords: ['online voice recorder', 'voice recorder', 'record audio online', 'record voice mp3', 'microphone recorder', 'record voice with background music', 'voice memo recorder', 'audio recorder browser', 'record a message', 'voiceover recorder'],
  }, audiotools.toolCatalog),
  definePackTool({
    id: 'online-metronome', kind: 'audioMetronome', guideKey: 'onlineMetronomeGuide', category: 'media', icon: 'clock', tier: 'popular',
    keywords: ['online metronome', 'metronome', 'metronome mp3', 'click track maker', 'bpm metronome', 'metronome for guitar', 'metronome for tabla', 'practice metronome', 'free metronome', 'metronome 120 bpm'],
  }, audiotools.toolCatalog),
  definePackTool({
    id: 'white-noise-generator', kind: 'audioNoise', guideKey: 'whiteNoiseGeneratorGuide', category: 'media', icon: 'sun', tier: 'popular',
    keywords: ['white noise generator', 'pink noise', 'brown noise', 'white noise mp3', 'sleep sound maker', 'noise for sleeping', 'white noise for baby', 'study noise', 'brown noise generator', 'fan sound for sleep'],
  }, audiotools.toolCatalog),
  definePackTool({
    id: 'binaural-beats-generator', kind: 'audioBinaural', guideKey: 'binauralBeatsGeneratorGuide', category: 'media', icon: 'shield-check', tier: 'popular',
    keywords: ['binaural beats generator', 'binaural beats for sleep', 'binaural beats focus', 'alpha waves audio', 'theta binaural', 'delta waves sleep', 'custom binaural beat', 'make binaural beats', 'binaural beats mp3', 'meditation tones'],
  }, audiotools.toolCatalog),
];
