import {TestBed} from '@angular/core/testing';
import {App} from './app';
import {provideRouter, Router} from '@angular/router';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

/** Novší Node má vlastné prázdne `localStorage`, ktoré prekryje to z jsdom. */
const memoryStorage = () => {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  };
};

describe('App', () => {
  beforeEach(async () => {
    vi.stubGlobal('localStorage', memoryStorage());
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([{path: '**', children: []}])],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('points every page to its own canonical address', async () => {
    TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/odbornici?kategoria=lekar');
    expect(document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href)
      .toBe('https://zadrzanyvodicak.vorkei.com/odbornici');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });
});
