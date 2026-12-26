import { useRouter } from 'expo-router';
import { useCallback } from 'react';

// A screen opened straight from a link has nothing behind it, so it goes to the lists.
export function useBack() {
  const router = useRouter();
  return useCallback(() => (router.canGoBack() ? router.back() : router.replace('/')), [router]);
}
