export type NotificationPreferences = {
  soundEnabled: boolean;
  browserNotificationsEnabled: boolean;
  toastEnabled: boolean;
};

const NOTIFICATION_PREFERENCES_KEY = "naijaeats.restaurantDashboard.notificationPreferences";

export const defaultNotificationPreferences: NotificationPreferences = {
  soundEnabled: true,
  browserNotificationsEnabled: false,
  toastEnabled: true,
};

export function getNotificationPreferences() {
  const storedPreferences = window.localStorage.getItem(NOTIFICATION_PREFERENCES_KEY);

  if (!storedPreferences) {
    return defaultNotificationPreferences;
  }

  try {
    return {
      ...defaultNotificationPreferences,
      ...(JSON.parse(storedPreferences) as Partial<NotificationPreferences>),
    };
  } catch {
    return defaultNotificationPreferences;
  }
}

export function saveNotificationPreferences(preferences: NotificationPreferences) {
  window.localStorage.setItem(NOTIFICATION_PREFERENCES_KEY, JSON.stringify(preferences));
}

export function playNewOrderSound() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;

  if (!AudioContext) {
    return;
  }

  try {
    const audioContext = new AudioContext();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(880, audioContext.currentTime);
    oscillator.frequency.setValueAtTime(660, audioContext.currentTime + 0.12);

    gain.gain.setValueAtTime(0.0001, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.24, audioContext.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + 0.32);

    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.34);
  } catch {
    // Browser autoplay policies may block audio until the user interacts with the page.
  }
}

declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext;
  }
}
