import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

const tools = (name: string) => lazy(() => import('./tools').then((module) => ({ default: (module as unknown as Record<string, ComponentType>)[name]! })));
const makers = (name: string) => lazy(() => import('./makers').then((module) => ({ default: (module as unknown as Record<string, ComponentType>)[name]! })));

export const AUDIOTOOLS_COMPONENTS: Record<string, LazyExoticComponent<ComponentType>> = {
  audioConverter: tools('AudioConverter'),
  audioCompress: tools('CompressAudio'),
  audioExtract: tools('ExtractAudio'),
  audioVideoMp3: tools('VideoToMp3'),
  audioSpeed: tools('SpeedChanger'),
  audioPitch: tools('PitchChanger'),
  audioReverse: tools('ReverseAudio'),
  audioLooper: tools('AudioLooper'),
  audioVolume: tools('VolumeBooster'),
  audioBass: tools('BassBooster'),
  audioEqualizer: tools('Equalizer'),
  audioEcho: tools('EchoEffect'),
  audioReverb: tools('ReverbEffect'),
  audioBitrate: tools('Mp3BitrateChanger'),
  audioRecorder: makers('VoiceRecorder'),
  audioMetronome: makers('OnlineMetronome'),
  audioNoise: makers('WhiteNoiseGenerator'),
  audioBinaural: makers('BinauralBeatsGenerator'),
};
