import { render, screen } from '@testing-library/react-native';
import * as ReactNative from 'react-native';
import { Text } from 'react-native';

import { SkyBackdrop } from '@/components/sky-backdrop';
import { SKY } from '@/constants/sky';

afterEach(() => jest.restoreAllMocks());

test.each(['light', 'dark'] as const)('the %s sky sits behind the screen content', async (scheme) => {
  jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue(scheme);

  await render(
    <SkyBackdrop>
      <Text>Content</Text>
    </SkyBackdrop>,
  );

  expect(screen.getByTestId('sky').props.source).toEqual(SKY[scheme].image);
  expect(screen.getByText('Content')).toBeTruthy();
});

test('light and dark use different pictures', () => {
  expect(SKY.light.image).not.toEqual(SKY.dark.image);
});
