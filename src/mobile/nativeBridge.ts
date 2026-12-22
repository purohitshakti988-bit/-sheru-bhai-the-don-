import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { StatusBar } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

export function isNativeAndroid(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

export function isNativePlatform(): boolean {
  return Capacitor.isNativePlatform();
}

export async function initNativeFullscreen(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await StatusBar.hide();
  } catch {
    // StatusBar may not be supported on older WebViews
  }
}

export async function hideNativeSplash(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await SplashScreen.hide({ fadeOutDuration: 400 });
  } catch {
    // Ignore
  }
}

export async function triggerHaptic(kind: 'light' | 'medium' | 'heavy' | 'success' | 'warning'): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    if (kind === 'success') {
      await Haptics.notification({ type: NotificationType.Success });
    } else if (kind === 'warning') {
      await Haptics.notification({ type: NotificationType.Warning });
    } else {
      const style =
        kind === 'heavy'
          ? ImpactStyle.Heavy
          : kind === 'medium'
            ? ImpactStyle.Medium
            : ImpactStyle.Light;
      await Haptics.impact({ style });
    }
  } catch {
    // Ignore if device lacks vibrator
  }
}

export function exitNativeApp(): void {
  if (Capacitor.isNativePlatform()) {
    void CapApp.exitApp();
  }
}

export interface NativeLifecycleHandlers {
  onBackButton: () => void;
  onAppStateChange: (isActive: boolean) => void;
}

export function attachNativeLifecycle(handlers: NativeLifecycleHandlers): () => void {
  if (!Capacitor.isNativePlatform()) {
    return () => {};
  }

  let removed = false;
  const cleanups: Array<() => void> = [];

  void CapApp.addListener('backButton', () => {
    handlers.onBackButton();
  }).then((sub) => {
    if (removed) void sub.remove();
    else cleanups.push(() => void sub.remove());
  });

  void CapApp.addListener('appStateChange', (state) => {
    handlers.onAppStateChange(state.isActive);
  }).then((sub) => {
    if (removed) void sub.remove();
    else cleanups.push(() => void sub.remove());
  });

  return () => {
    removed = true;
    cleanups.forEach((fn) => fn());
  };
}
