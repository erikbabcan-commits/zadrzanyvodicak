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

  it('lists the menu alphabetically on desktop and mobile', () => {
    const fixture = TestBed.createComponent(App);
    fixture.componentInstance.toggleMobileMenu();
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const labels = (selector: string) => [...root.querySelectorAll(selector)].map((a) => a.textContent!.trim());
    const desktop = labels('header nav a');
    expect(desktop).toHaveLength(7);
    // „Môj prípad“ je zvýraznená akcia a zostáva posledný.
    const mobile = labels('header .divide-y a').filter((label) => label !== 'Môj prípad');
    expect(mobile).toHaveLength(8);
    for (const list of [desktop, mobile]) expect(list).toEqual([...list].sort((a, b) => a.localeCompare(b, 'sk')));
  });

  it('keeps every menu link reachable at every width', () => {
    const fixture = TestBed.createComponent(App);
    fixture.componentInstance.toggleMobileMenu();
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const nav = root.querySelector('header nav')!;
    // Riadkové menu nesmie žiadny odkaz skryť a mobilné menu musí končiť presne tam, kde riadkové začína.
    expect([...nav.querySelectorAll('a')].filter((a) => a.classList.contains('hidden'))).toEqual([]);
    expect([...nav.classList]).toEqual(expect.arrayContaining(['hidden', 'lg:flex']));
    expect(root.querySelector('[aria-label="Otvoriť mobilné menu"]')!.classList).toContain('lg:hidden');
    expect(root.querySelector('header .divide-y')!.parentElement!.classList).toContain('lg:hidden');
  });

  it('closes the install guide with Escape and with both of its buttons', () => {
    const fixture = TestBed.createComponent(App);
    const root = fixture.nativeElement as HTMLElement;
    const pwa = fixture.componentInstance.pwa;
    const buttons = () => [...root.querySelectorAll<HTMLButtonElement>('[role="dialog"] button')];
    const closeWith = [
      () => buttons()[0].dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true})),
      () => buttons()[0].click(),
      () => buttons()[1].click(),
    ];
    for (const close of closeWith) {
      pwa.openIosGuide();
      fixture.detectChanges();
      expect(buttons()).toHaveLength(2);
      close();
      fixture.detectChanges();
      expect(root.querySelector('[role="dialog"]')).toBeNull();
    }
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });
});
