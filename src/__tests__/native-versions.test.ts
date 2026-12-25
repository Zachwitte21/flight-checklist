import expected from 'expo/bundledNativeModules.json';

import { overrides } from '../../package.json';

// Newer versions than the SDK lists stop the iOS build, and nothing in JavaScript notices.
test('packages held to an SDK version match the installed SDK', () => {
  expect(expected).toMatchObject(overrides);
});
