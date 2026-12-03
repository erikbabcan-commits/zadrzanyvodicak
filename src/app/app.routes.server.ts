import { RenderMode, ServerRoute } from '@angular/ssr';
import { SEO_GUIDE_SLUGS } from './core/seo-content';

export const serverRoutes: ServerRoute[] = [
  {
    path: 'poradna/:slug',
    renderMode: RenderMode.Prerender,
    async getPrerenderParams() {
      return SEO_GUIDE_SLUGS.map((slug) => ({ slug }));
    },
  },
  {
    path: '**',
    renderMode: RenderMode.Prerender,
  },
];
