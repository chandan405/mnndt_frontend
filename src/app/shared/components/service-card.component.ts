import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { resolveMediaUrl } from '../../core/utils/media-url.util';

const SERVICE_FALLBACK_IMAGES: Readonly<Record<string, string>> = {
  ultrasonic: '/assets/images/services/conventional-ndt.jpg',
  'ut-': '/assets/images/services/conventional-ndt.jpg',
  magnetic: '/images/what-is-non-destructive-testing.jpg',
  penetrant: '/images/Non-Destructive-Testing-In-Welding-1-1024x538.webp',
  radiograph: '/assets/images/services/advanced-ndt.jpg',
  eddy: '/assets/images/gallery/training-lab.jpg',
  paut: '/assets/images/services/advanced-ndt.jpg',
  tofd: '/assets/images/services/advanced-ndt.jpg',
  civil: '/assets/images/services/civil-ndt.jpg',
  rebound: '/assets/images/services/civil-ndt.jpg',
  upv: '/assets/images/services/civil-ndt.jpg',
  vibration: '/assets/images/gallery/field-inspection-service.jpg',
  thermograph: '/assets/images/hero-industrial-facility.jpg',
};

const SERVICE_FALLBACK_POOL: readonly string[] = [
  '/assets/images/services/conventional-ndt.jpg',
  '/assets/images/services/advanced-ndt.jpg',
  '/assets/images/services/civil-ndt.jpg',
  '/assets/images/gallery/field-inspection-service.jpg',
  '/assets/images/gallery/training-lab.jpg',
  '/images/what-is-non-destructive-testing.jpg',
  '/images/Non-Destructive-Testing-In-Welding-1-1024x538.webp',
];

@Component({
  selector: 'malla-service-card',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './service-card.component.html',
})
export class ServiceCardComponent {
  readonly code = input<string>('');
  readonly badge = input<string>('');
  readonly title = input.required<string>();
  readonly summary = input.required<string>();
  readonly link = input.required<string>();
  readonly imageUrl = input<string>('');

  protected readonly resolvedImage = computed(() => {
    const explicit = resolveMediaUrl(this.imageUrl());
    if (explicit) {
      return explicit;
    }

    const keySource = `${this.code()} ${this.link()} ${this.title()}`.toLowerCase();
    for (const [keyword, path] of Object.entries(SERVICE_FALLBACK_IMAGES)) {
      if (keySource.includes(keyword)) {
        return path;
      }
    }

    let hash = 0;
    for (let i = 0; i < keySource.length; i += 1) {
      hash = (hash * 31 + keySource.charCodeAt(i)) >>> 0;
    }
    return SERVICE_FALLBACK_POOL[hash % SERVICE_FALLBACK_POOL.length];
  });
}
