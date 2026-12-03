import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import {
  NavigationCancel,
  NavigationEnd,
  NavigationError,
  NavigationStart,
  Router,
} from '@angular/router';

@Injectable({
  providedIn: 'root',
})
export class LoadingState {
  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  private navDelayTimer: ReturnType<typeof setTimeout> | null = null;

  readonly isNavigating = signal(false);
  readonly manualBusyCount = signal(0);
  readonly activeLabel = signal('Načítavam podklady...');

  readonly isGlobalLoading = computed(() => this.isNavigating() || this.manualBusyCount() > 0);

  constructor() {
    if (!this.isBrowser) {
      return;
    }

    this.router.events.subscribe((event) => {
      if (event instanceof NavigationStart) {
        this.clearNavTimer();
        // Slight delay prevents abrupt flash on instantaneous prerendered transitions
        this.navDelayTimer = setTimeout(() => {
          this.activeLabel.set('Načítavam stránku...');
          this.isNavigating.set(true);
        }, 110);
      } else if (
        event instanceof NavigationEnd ||
        event instanceof NavigationCancel ||
        event instanceof NavigationError
      ) {
        this.clearNavTimer();
        this.isNavigating.set(false);
      }
    });
  }

  start(label = 'Spracovávam požiadavku...'): void {
    this.activeLabel.set(label);
    this.manualBusyCount.update((c) => c + 1);
  }

  stop(): void {
    this.manualBusyCount.update((c) => Math.max(0, c - 1));
  }

  private clearNavTimer(): void {
    if (this.navDelayTimer !== null) {
      clearTimeout(this.navDelayTimer);
      this.navDelayTimer = null;
    }
  }
}
