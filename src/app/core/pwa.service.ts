import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt(): Promise<void>;
}

@Injectable({
  providedIn: 'root',
})
export class PwaService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  private deferredPrompt: BeforeInstallPromptEvent | null = null;

  readonly isOnline = signal(true);
  readonly isStandalone = signal(false);
  readonly canPromptNative = signal(false);
  readonly isIosSafari = signal(false);
  readonly installStatus = signal<'idle' | 'installing' | 'installed' | 'dismissed'>('idle');
  readonly showIosGuide = signal(false);

  readonly canInstall = computed(
    () => !this.isStandalone() && (this.canPromptNative() || this.isIosSafari()),
  );

  constructor() {
    if (!this.isBrowser) {
      return;
    }

    this.isOnline.set(navigator.onLine);
    this.isStandalone.set(this.detectStandalone());
    this.isIosSafari.set(this.detectIosSafari());

    window.addEventListener('online', () => this.isOnline.set(true));
    window.addEventListener('offline', () => this.isOnline.set(false));

    window.addEventListener('beforeinstallprompt', (event: Event) => {
      event.preventDefault();
      this.deferredPrompt = event as BeforeInstallPromptEvent;
      this.canPromptNative.set(true);
    });

    window.addEventListener('appinstalled', () => {
      this.deferredPrompt = null;
      this.canPromptNative.set(false);
      this.isStandalone.set(true);
      this.installStatus.set('installed');
      this.showIosGuide.set(false);
    });

    const displayMedia = window.matchMedia?.('(display-mode: standalone)');
    if (displayMedia?.addEventListener) {
      displayMedia.addEventListener('change', (e) => {
        if (e.matches) {
          this.isStandalone.set(true);
          this.canPromptNative.set(false);
        }
      });
    }

    this.registerServiceWorker();
  }

  async promptInstall(): Promise<'accepted' | 'dismissed' | 'ios-guide' | 'unavailable'> {
    if (!this.isBrowser || this.isStandalone()) {
      return 'unavailable';
    }

    if (this.deferredPrompt) {
      this.installStatus.set('installing');
      try {
        await this.deferredPrompt.prompt();
        const choice = await this.deferredPrompt.userChoice;
        if (choice.outcome === 'accepted') {
          this.installStatus.set('installed');
          this.canPromptNative.set(false);
          this.deferredPrompt = null;
          return 'accepted';
        }
        this.installStatus.set('dismissed');
        return 'dismissed';
      } catch {
        this.installStatus.set('idle');
        return 'unavailable';
      }
    }

    if (this.isIosSafari()) {
      this.showIosGuide.set(true);
      return 'ios-guide';
    }

    return 'unavailable';
  }

  openIosGuide(): void {
    this.showIosGuide.set(true);
  }

  closeIosGuide(): void {
    this.showIosGuide.set(false);
  }

  private detectStandalone(): boolean {
    const mediaStandalone = window.matchMedia?.('(display-mode: standalone)').matches ?? false;
    const iosStandalone = (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    return mediaStandalone || iosStandalone;
  }

  private detectIosSafari(): boolean {
    const ua = window.navigator.userAgent || '';
    const isIos = /iPad|iPhone|iPod/i.test(ua);
    const isSafari = /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS/i.test(ua);
    return isIos && isSafari;
  }

  private registerServiceWorker(): void {
    if (!('serviceWorker' in navigator)) {
      return;
    }
    const register = () => {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
        // Silent fallback in preview sandboxes where SW registration may be restricted
      });
    };
    if (document.readyState === 'complete') {
      register();
    } else {
      window.addEventListener('load', register, { once: true });
    }
  }
}
