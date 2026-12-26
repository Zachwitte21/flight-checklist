import type { SetCategoryOptions } from 'expo-speech-recognition';

export const MICS = {
  headset: { icon: 'headphones', label: 'Headset' },
  split: { icon: 'mic', label: 'Headset sound, device mic' },
  device: { icon: 'smartphone', label: 'This device' },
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
