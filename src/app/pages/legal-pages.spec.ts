import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { routes } from '../app.routes';
import { LEGAL_GUIDES, SEO_GUIDE_SLUGS } from '../core/seo-content';
import { PrivacyPage } from './privacy';
import { TermsPage } from './terms';

describe('legal pages, routes, and guide integrity', () => {
  it('renders PrivacyPage with EB-EU operator and GDPR contact details', () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: '**', children: [] }])],
    });
    const fixture = TestBed.createComponent(PrivacyPage);
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('EB-EU s. r. o.');
    expect(text).toContain('51226511');
    expect(text).toContain('nie je platiteľom DPH');
    expect(text).toContain('support@vorkei.com');
    expect(text).toContain('dataprotection.gov.sk');
  });

  it('renders TermsPage clearly separating EB-EU from legal services', () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: '**', children: [] }])],
    });
    const fixture = TestBed.createComponent(TermsPage);
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('EB-EU s. r. o.');
    expect(text).toContain('nie je advokátska kancelária');
    expect(text).toContain('nie je platiteľom DPH');
    expect(text).toContain('Sponzorovaný profil');
    const privacyLink = fixture.nativeElement.querySelector('a[href="/ochrana-udajov"]');
    expect(privacyLink).not.toBeNull();
  });

  it('keeps SEO_GUIDE_SLUGS and LEGAL_GUIDES strictly in sync without duplicates', () => {
    expect(new Set(SEO_GUIDE_SLUGS).size).toBe(SEO_GUIDE_SLUGS.length);
    const guideSlugs = LEGAL_GUIDES.map((g) => g.slug);
    expect(new Set(guideSlugs).size).toBe(guideSlugs.length);
    expect(guideSlugs.sort()).toEqual([...SEO_GUIDE_SLUGS].sort());
  });

  it('assigns a non-empty title to every non-redirect route', () => {
    const contentRoutes = routes.filter((r) => r.redirectTo === undefined);
    expect(contentRoutes.length).toBeGreaterThan(0);
    for (const route of contentRoutes) {
      expect(typeof route.title).toBe('string');
      expect((route.title as string).trim().length).toBeGreaterThan(0);
    }
  });
});
