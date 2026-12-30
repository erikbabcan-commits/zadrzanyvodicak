import {TestBed} from '@angular/core/testing';
import {App} from './app';
import {provideRouter, Router} from '@angular/router';

describe('App', () => {
  beforeEach(async () => {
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
});
