import type { ImageSourcePropType } from 'react-native';

type Sky = {
  image: ImageSourcePropType;
  ground: string;
  ink: string;
  soft: string;
  surface: string;
  lift: string;
  menu: string;
  line: string;
  done: string;
  onDone: string;
  alert: string;
};

// `ground` matches the top edge of its picture and the splash backgroundColor in app.json.
export const SKY: Record<'light' | 'dark', Sky> = {
  light: {
    image: require('../../assets/images/sky.jpg'),
    ground: '#9FCDF1',
    ink: '#000000',
    soft: '#1F2D3D',
    surface: 'rgba(255, 255, 255, 0.55)',
    lift: 'rgba(255, 255, 255, 0.8)',
    menu: '#FFFFFF',
    line: 'rgba(16, 42, 67, 0.14)',
    done: '#0A6640',
    onDone: '#FFFFFF',
    alert: '#A80F26',
  },
  dark: {
    image: require('../../assets/images/sky-dark.jpg'),
    ground: '#0B1431',
    ink: '#FFFFFF',
    soft: '#DCE3F3',
    surface: 'rgba(8, 14, 38, 0.6)',
    lift: 'rgba(140, 170, 255, 0.18)',
    menu: '#17213F',
    line: 'rgba(255, 255, 255, 0.16)',
    done: '#5BE3A1',
    onDone: '#06122B',
    alert: '#FFA3A3',
  },
};
