import { useSyncExternalStore } from 'react';
import { AccessibilityInfo } from 'react-native';

let reduced = false;

function subscribe(onChange: () => void) {
  const update = (next: boolean) => {
    reduced = next;
    onChange();
  };
  AccessibilityInfo.isReduceMotionEnabled().then(update, () => undefined);
  const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', update);
  return () => subscription.remove();
}

export const useReducedMotion = () => useSyncExternalStore(subscribe, () => reduced);
