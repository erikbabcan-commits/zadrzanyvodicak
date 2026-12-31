import { A11yModule } from '@angular/cdk/a11y';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { CaseState } from './core/case-state';
import { LoadingState } from './core/loading-state';
import { PwaService } from './core/pwa.service';
import { SeoMeta } from './core/seo-meta';
import { LoadingSpinner } from './shared/loading-spinner';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-root',
  imports: [A11yModule, RouterOutlet, RouterLink, RouterLinkActive, MatIconModule, LoadingSpinner],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  readonly caseState = inject(CaseState);
  readonly pwa = inject(PwaService);
  readonly loadingState = inject(LoadingState);
  readonly mobileMenuOpen = signal(false);

  constructor() {
    const seo = inject(SeoMeta);
    inject(Router).events.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (event instanceof NavigationEnd) {
        seo.setCanonicalPath(event.urlAfterRedirects.split(/[?#]/)[0]);
      }
    });
  }

  toggleMobileMenu(): void {
    this.mobileMenuOpen.update((v) => !v);
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  async triggerPwaInstall(): Promise<void> {
    this.closeMobileMenu();
    const outcome = await this.pwa.promptInstall();
    if (outcome === 'accepted') {
      this.caseState.showNotification('Aplikácia zadrzanyvodicak.sk bola pridaná na vašu plochu.');
    } else if (outcome === 'unavailable') {
      this.pwa.openIosGuide();
    }
  }

  userInitial(): string {
    const user = this.caseState.firebase.currentUser();
    const source = user?.displayName?.trim() || user?.email?.trim() || 'V';
    return source.charAt(0).toUpperCase();
  }

  userShortLabel(): string {
    const user = this.caseState.firebase.currentUser();
    if (user?.displayName?.trim()) {
      return user.displayName.trim().split(/\s+/)[0];
    }
    if (user?.email?.trim()) {
      return user.email.trim().split('@')[0];
    }
    return 'Účet';
  }

  async signInFromHeader(): Promise<void> {
    this.closeMobileMenu();
    const user = await this.caseState.firebase.signInWithGoogle();
    if (user) {
      this.caseState.showNotification(
        'Účet Google bol pripojený — váš prípad je synchronizovaný.'
      );
    } else if (this.caseState.firebase.authError()) {
      this.caseState.showNotification(this.caseState.firebase.authError()!);
    }
  }

  async signOutFromHeader(): Promise<void> {
    this.closeMobileMenu();
    await this.caseState.firebase.signOutUser();
    this.caseState.showNotification('Boli ste odhlásený z Google účtu.');
  }
}
