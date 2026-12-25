import * as Haptics from 'expo-haptics';

export function tapFeedback(finished: boolean) {
  const feedback = finished
    ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  // A phone with no vibration motor rejects this, and the check has already been saved.
  feedback.catch(() => undefined);
}
