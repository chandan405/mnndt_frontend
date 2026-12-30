import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { resolveMediaUrl } from '../../core/utils/media-url.util';

const INDUSTRY_FALLBACK_IMAGES: Readonly<Record<string, string>> = {
  aerospace: '/assets/images/services/advanced-ndt.jpg',
  defence: '/assets/images/services/consultancy-tpi.jpg',
  oil: '/assets/images/hero-industrial-facility.jpg',
  power: '/assets/images/gallery/field-inspection-service.jpg',
  steel: '/images/Non-Destructive-Testing-In-Welding-1-1024x538.webp',
  cement: '/assets/images/services/civil-ndt.jpg',
  refiner: '/assets/images/hero-industrial-facility.jpg',
  railway: '/images/ndt-jobs-for-ut.webp.webp',
  marine: '/assets/images/services/conventional-ndt.jpg',
  mining: '/images/image-869.jpg',
  heavy: '/images/1-IMG-1-.webp',
  infrastructure: '/assets/images/services/civil-ndt.jpg',
  civil: '/assets/images/services/civil-ndt.jpg',
  stability: '/assets/images/gallery/industrial-event.jpg',
  third: '/assets/images/services/consultancy-tpi.jpg',
};

const FALLBACK_IMAGE_POOL: readonly string[] = [
  '/assets/images/hero-industrial-facility.jpg',
  '/assets/images/services/conventional-ndt.jpg',
  '/assets/images/services/advanced-ndt.jpg',
  '/assets/images/services/civil-ndt.jpg',
  '/assets/images/services/consultancy-tpi.jpg',
  '/assets/images/gallery/field-inspection-service.jpg',
  '/images/Non-Destructive-Testing-In-Welding-1-1024x538.webp',
  '/images/what-is-non-destructive-testing.jpg',
];

@Component({
  selector: 'malla-industry-card',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './industry-card.component.html',
})
export class IndustryCardComponent {
  readonly name = input.required<string>();
  readonly description = input.required<string>();
  readonly link = input.required<string>();
  readonly imageUrl = input<string>('');

  protected readonly resolvedImage = computed(() => {
    const explicit = resolveMediaUrl(this.imageUrl());
    if (explicit) {
      return explicit;
    }

    const keySource = `${this.link()} ${this.name()}`.toLowerCase();
    for (const [keyword, path] of Object.entries(INDUSTRY_FALLBACK_IMAGES)) {
      if (keySource.includes(keyword)) {
        return path;
      }
    }

    let hash = 0;
    for (let i = 0; i < keySource.length; i += 1) {
      hash = (hash * 31 + keySource.charCodeAt(i)) >>> 0;
    }
    return FALLBACK_IMAGE_POOL[hash % FALLBACK_IMAGE_POOL.length];
  });
}
