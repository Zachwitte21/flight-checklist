import type { ImageSourcePropType } from 'react-native';

type Sky = { image: ImageSourcePropType; ground: string; ink: string };

// `ground` matches the top edge of its picture and the splash backgroundColor in app.json.
export const SKY: Record<'light' | 'dark', Sky> = {
  light: { image: require('../../assets/images/sky.jpg'), ground: '#9FCDF1', ink: '#000000' },
  dark: { image: require('../../assets/images/sky-dark.jpg'), ground: '#0B1431', ink: '#FFFFFF' },
};
