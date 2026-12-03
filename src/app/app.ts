import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { CaseState } from './core/case-state';
import { LoadingState } from './core/loading-state';
import { PwaService } from './core/pwa.service';
import { LoadingSpinner } from './shared/loading-spinner';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatIconModule, LoadingSpinner],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  readonly caseState = inject(CaseState);
  readonly pwa = inject(PwaService);
  readonly loadingState = inject(LoadingState);
  readonly mobileMenuOpen = signal(false);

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
}
