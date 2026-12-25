import type { SetCategoryOptions } from 'expo-speech-recognition';

export const MICS = {
  headset: { icon: 'headphones', label: 'Headset', detail: 'Its mic and sound. Uses this device when no headset is connected.' },
  split: { icon: 'mic', label: 'Headset sound, device mic', detail: 'You hear it in the headset and talk to this device.' },
  device: { icon: 'smartphone', label: 'This device', detail: 'Built-in mic and speaker, even with a headset connected.' },
} as const;

export type Mic = keyof typeof MICS;
export const MIC_IDS = Object.keys(MICS) as Mic[];
export const DEFAULT_MIC: Mic = 'headset';

export const isMic = (value: string | undefined): value is Mic => value !== undefined && value in MICS;

export const ROUTES: Record<Mic, SetCategoryOptions> = {
  headset: { category: 'playAndRecord', categoryOptions: ['allowBluetooth', 'defaultToSpeaker'], mode: 'default' },
  split: { category: 'playAndRecord', categoryOptions: ['allowBluetoothA2DP', 'defaultToSpeaker'], mode: 'default' },
  device: { category: 'playAndRecord', categoryOptions: ['defaultToSpeaker'], mode: 'default' },
};
