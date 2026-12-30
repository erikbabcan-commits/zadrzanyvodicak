import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { inject, Injectable, PLATFORM_ID } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

export interface SeoPageConfig {
  title: string;
  description: string;
  canonicalPath?: string;
  ogImagePath?: string;
  robots?: string;
  jsonLd?: Record<string, unknown>;
}

const JSON_LD_SCRIPT_ID = 'zadrzanyvodicak-jsonld';
const DEFAULT_SITE_URL = 'https://zadrzanyvodicak.vorkei.com';
const DEFAULT_OG_IMAGE = '/banners/og-zadrzanyvodicak.png';

@Injectable({
  providedIn: 'root',
})
export class SeoMeta {
  private readonly titleService = inject(Title);
  private readonly metaService = inject(Meta);
  private readonly document = inject(DOCUMENT);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  updatePageMeta(config: SeoPageConfig): void {
    this.titleService.setTitle(config.title);
    this.metaService.updateTag({ name: 'description', content: config.description });
    this.metaService.updateTag({ property: 'og:title', content: config.title });
    this.metaService.updateTag({ property: 'og:description', content: config.description });
    this.metaService.updateTag({ name: 'twitter:title', content: config.title });
    this.metaService.updateTag({ name: 'twitter:description', content: config.description });

    const imagePath = config.ogImagePath ?? DEFAULT_OG_IMAGE;
    const absoluteImageUrl = imagePath.startsWith('http')
      ? imagePath
      : `${DEFAULT_SITE_URL}${imagePath.startsWith('/') ? imagePath : `/${imagePath}`}`;
    this.metaService.updateTag({ property: 'og:image', content: absoluteImageUrl });
    this.metaService.updateTag({ name: 'twitter:image', content: absoluteImageUrl });

    if (config.robots) {
      this.metaService.updateTag({ name: 'robots', content: config.robots });
    } else {
      this.metaService.updateTag({ name: 'robots', content: 'index, follow' });
    }

    this.setCanonicalPath(config.canonicalPath);
    this.setJsonLd(config.jsonLd ?? null);
  }

  /** Každá stránka musí ukazovať na seba, inak ju vyhľadávač považuje za kópiu úvodnej stránky. */
  setCanonicalPath(path?: string): void {
    const canonicalUrl = this.resolveCanonicalUrl(path);
    this.metaService.updateTag({ property: 'og:url', content: canonicalUrl });
    this.setCanonicalLink(canonicalUrl);
  }

  private resolveCanonicalUrl(canonicalPath?: string): string {
    if (canonicalPath) {
      const normalized = canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`;
      return `${DEFAULT_SITE_URL}${normalized}`;
    }
    if (this.isBrowser && this.document.defaultView?.location) {
      return `${DEFAULT_SITE_URL}${this.document.defaultView.location.pathname}`;
    }
    return `${DEFAULT_SITE_URL}/`;
  }

  private setCanonicalLink(url: string): void {
    const head = this.document.head;
    if (!head) {
      return;
    }
    let link = head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!link) {
      link = this.document.createElement('link');
      link.rel = 'canonical';
      head.appendChild(link);
    }
    link.href = url;
  }

  private setJsonLd(payload: Record<string, unknown> | null): void {
    const head = this.document.head;
    if (!head) {
      return;
    }
    const existing = this.document.getElementById(JSON_LD_SCRIPT_ID);
    if (existing) {
      existing.remove();
    }
    if (!payload) {
      return;
    }
    const script = this.document.createElement('script');
    script.id = JSON_LD_SCRIPT_ID;
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(payload);
    head.appendChild(script);
  }
}
