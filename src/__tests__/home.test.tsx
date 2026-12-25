import { render, screen } from '@testing-library/react-native';

import HomeScreen from '@/app/index';
import { REFERENCE_NOTICE } from '@/constants/legal';

test('the home screen shows the reference-only notice', async () => {
  await render(<HomeScreen />);

  expect(screen.getByText(REFERENCE_NOTICE)).toBeTruthy();
});
