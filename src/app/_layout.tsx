import { Stack } from 'expo-router';

import { SkyBackdrop } from '@/components/sky-backdrop';
import { useSky } from '@/hooks/use-sky';

export default function RootLayout() {
  const { ground, ink } = useSky();

  return (
    <Stack
      // Per screen, not once behind the stack, so screens stay opaque while one slides over another.
      screenLayout={({ children }) => <SkyBackdrop>{children}</SkyBackdrop>}
      screenOptions={{
        headerStyle: { backgroundColor: ground },
        headerTintColor: ink,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: ground },
      }}
    />
  );
}
