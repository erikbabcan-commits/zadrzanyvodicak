import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { routes } from '../app.routes';
import { FirebaseService } from '../core/firebase.service';

const pages = routes.filter((route) => route.loadComponent && !route.path?.includes(':'));

describe('form fields', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined, removeItem: () => undefined });
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: '**', children: [] }]),
        {
          provide: FirebaseService,
          useValue: {
            authReady: signal(false),
            authLoading: signal(false),
            currentUser: signal(null),
            isAuthenticated: signal(false),
            isAdmin: signal(false),
            authError: signal(null),
            syncError: signal(null),
            load: async () => undefined,
          },
        },
      ],
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  // Prehliadač inak pri každom poli hlási problém a nevie ho automaticky vyplniť.
  it.each(pages.map((route) => [`/${route.path}`, route] as const))('have a unique id or a name on %s', async (_, route) => {
    const component = (await route.loadComponent!()) as Parameters<typeof TestBed.createComponent>[0];
    const fixture = TestBed.createComponent(component);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const fields = [...root.querySelectorAll<HTMLInputElement>('input, select, textarea')];
    expect(fields.filter((field) => !field.id && !field.name).map((field) => field.outerHTML)).toEqual([]);
    const ids = fields.map((field) => field.id).filter(Boolean);
    expect(ids).toEqual([...new Set(ids)]);
    // Zástupný text nie je popis: čítačka obrazovky by pole nevedela pomenovať.
    const named = (field: HTMLInputElement) =>
      field.getAttribute('aria-label') || field.getAttribute('aria-labelledby') || field.closest('label') || (field.id && root.querySelector(`label[for="${field.id}"]`));
    expect(fields.filter((field) => field.getAttribute('aria-hidden') !== 'true' && !named(field)).map((field) => field.outerHTML)).toEqual([]);
  });
});
