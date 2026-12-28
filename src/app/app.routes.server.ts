import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  {
    path: 'admin/**',
    renderMode: RenderMode.Client,
  },
  {
    path: 'training/profile',
    renderMode: RenderMode.Client,
  },
  {
    path: 'ndt-services/:slug',
    renderMode: RenderMode.Server,
  },
  {
    path: 'industries/:slug',
    renderMode: RenderMode.Server,
  },
  {
    path: 'training/course/:slug',
    renderMode: RenderMode.Server,
  },
  {
    path: '**',
    renderMode: RenderMode.Prerender,
  },
];
