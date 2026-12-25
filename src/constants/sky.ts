import type { ImageSourcePropType } from 'react-native';

type Sky = { image: ImageSourcePropType; ground: string; ink: string; opacity: number };

// `ground` matches the top edge of its picture, so a solid header meets the sky without a seam.
export const SKY: Record<'light' | 'dark', Sky> = {
  light: { image: require('../../assets/images/sky.jpg'), ground: '#9FCDF1', ink: '#000000', opacity: 1 },
  // Dimmed over its ground so white text keeps 7:1 on the brightest cloud.
  dark: { image: require('../../assets/images/sky-dark.jpg'), ground: '#0B1431', ink: '#FFFFFF', opacity: 0.8 },
};
