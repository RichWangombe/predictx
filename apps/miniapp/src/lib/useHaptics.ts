/**
 * Hook for providing haptic feedback in Telegram WebApp
 * @returns Object with impact function for haptic feedback
 */
type HapticStyle = 'light' | 'medium' | 'heavy' | 'rigid' | 'soft' | 'error' | 'success' | 'warning';

export function useHaptics() {
  /**
   * Triggers haptic feedback
   * @param style - The intensity/style of the haptic feedback
   */
  const impact = (style: HapticStyle = 'medium') => {
    try {
      // @ts-ignore - Telegram WebApp types
      const tg = window.Telegram?.WebApp;
      if (!tg) return;
      
      // Map our style to Telegram's impact style
      let impactStyle: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft' = 'medium';
      
      if (['light', 'medium', 'heavy', 'rigid', 'soft'].includes(style)) {
        impactStyle = style as any;
      } else if (style === 'error') {
        impactStyle = 'heavy';
      } else if (style === 'success') {
        impactStyle = 'medium';
      } else if (style === 'warning') {
        impactStyle = 'light';
      }
      
      tg.HapticFeedback.impactOccurred(impactStyle);
    } catch (e) {
      console.warn('Haptics not available', e);
    }
  };

  /**
   * Triggers a notification feedback
   * @param type - Type of notification feedback
   */
  const notification = (type: 'success' | 'error' | 'warning' = 'success') => {
    try {
      // @ts-ignore - Telegram WebApp types
      const tg = window.Telegram?.WebApp;
      if (!tg || !tg.HapticFeedback.notificationOccurred) return;
      
      let notificationType: 'success' | 'error' | 'warning';
      
      if (['success', 'error', 'warning'].includes(type)) {
        notificationType = type;
      } else {
        notificationType = 'success';
      }
      
      tg.HapticFeedback.notificationOccurred(notificationType);
    } catch (e) {
      console.warn('Haptic notification not available', e);
    }
  };

  /**
   * Triggers a selection change feedback
   */
  const selectionChanged = () => {
    try {
      // @ts-ignore - Telegram WebApp types
      const tg = window.Telegram?.WebApp;
      if (!tg || !tg.HapticFeedback.selectionChanged) return;
      tg.HapticFeedback.selectionChanged();
    } catch (e) {
      console.warn('Haptic selection change not available', e);
    }
  };

  return { impact, notification, selectionChanged };
}
