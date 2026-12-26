import { Stack } from 'expo-router';

import { SkyBackdrop } from '@/components/sky-backdrop';
import { useSky } from '@/hooks/use-sky';

export default function RootLayout() {
  const { ground } = useSky();

  return (
    <Stack
      // Per screen, not once behind the stack, so screens stay opaque while one slides over another.
      screenLayout={({ children }) => <SkyBackdrop>{children}</SkyBackdrop>}
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: ground },
      }}
    >
      <Stack.Screen name="new" options={{ animation: 'slide_from_bottom' }} />
      <Stack.Screen name="edit/[id]" options={{ animation: 'slide_from_bottom' }} />
    </Stack>
  );
}
