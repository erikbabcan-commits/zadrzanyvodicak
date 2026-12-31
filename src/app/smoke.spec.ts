import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it, vi } from 'vitest';
import firebaseConfig from '../../firebase-applet-config.json';
import { App } from './app';
import { routes } from './app.routes';
import { FirebaseService } from './core/firebase.service';

describe('production smoke tests', () => {
  it('configures Firebase authDomain to custom domain zadrzanyvodicak.vorkei.com', () => {
    expect(firebaseConfig.authDomain).toBe('zadrzanyvodicak.vorkei.com');
  });

  it('renders header Google Sign-In button alongside Môj prípad and triggers sign-in', () => {
    const signInWithGoogle = vi.fn(async () => null);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: '**', children: [] }]),
        {
          provide: FirebaseService,
          useValue: {
            authReady: signal(true),
            authLoading: signal(false),
            currentUser: signal(null),
            isAuthenticated: signal(false),
            authError: signal(null),
            syncError: signal(null),
            signInWithGoogle,
            signOutUser: vi.fn(async () => undefined),
          },
        },
      ],
    });

    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('a[href="/moj-pripad"]')?.textContent).toContain('Môj prípad');
    const signInBtn = [...el.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Prihlásiť sa')
    );
    expect(signInBtn).toBeDefined();
    signInBtn?.click();
    expect(signInWithGoogle).toHaveBeenCalledTimes(1);
  });

  it('resolves every lazy-loaded route component without errors', async () => {
    const lazyRoutes = routes.filter((r) => typeof r.loadComponent === 'function');
    expect(lazyRoutes.length).toBeGreaterThanOrEqual(14);
    for (const route of lazyRoutes) {
      const loaded = await route.loadComponent!();
      expect(loaded).toBeDefined();
    }
  });
});
