import { isPlatformBrowser } from '@angular/common';
import { Component, computed, inject, OnDestroy, OnInit, PLATFORM_ID, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { PublicApiService } from '../../core/services/public-api.service';
import { SeoService } from '../../core/services/seo.service';
import { resolveMediaUrl } from '../../core/utils/media-url.util';
import { HeroComponent } from '../../shared/components/hero.component';
import { IndustryCardComponent } from '../../shared/components/industry-card.component';
import { RevealOnScrollDirective } from '../../shared/directives/reveal-on-scroll.directive';
import {
  ClientItem,
  CompanyProfile,
  GalleryItem,
  IndustryItem,
} from '../../shared/models/domain.models';

@Component({
  selector: 'malla-home-page',
  standalone: true,
  imports: [
    RouterLink,
    HeroComponent,
    IndustryCardComponent,
    RevealOnScrollDirective,
  ],
  templateUrl: './home.page.html',
})
export class HomePage implements OnInit, OnDestroy {
  private readonly publicApi = inject(PublicApiService);
  private readonly seo = inject(SeoService);
  private readonly platformId = inject(PLATFORM_ID);
  private galleryTimer?: ReturnType<typeof setInterval>;

  protected readonly loading = signal(true);
  protected readonly profile = signal<CompanyProfile | null>(null);
  protected readonly industries = signal<IndustryItem[]>([]);
  protected readonly galleryItems = signal<GalleryItem[]>([]);
  protected readonly activeGalleryIndex = signal(0);
  protected readonly featuredGalleryItem = computed(() => {
    const list = this.galleryItems();
    if (list.length === 0) return null;
    const idx = this.activeGalleryIndex();
    return list[idx >= 0 && idx < list.length ? idx : 0];
  });
  protected readonly visibleGalleryThumbnails = computed(() => {
    const list = this.galleryItems();
    const total = list.length;
    if (total === 0) return [];
    const windowSize = 6;
    const active = Math.min(Math.max(0, this.activeGalleryIndex()), total - 1);
    const start =
      total <= windowSize ? 0 : Math.min(Math.max(0, active - 2), total - windowSize);
    return list.slice(start, start + windowSize).map((item, offset) => ({
      item,
      index: start + offset,
    }));
  });
  protected readonly clients = signal<ClientItem[]>([]);

  protected readonly marqueeClients = computed(
    (): Array<{ key: string; client: ClientItem }> => {
      const list = this.clients();
      if (list.length === 0) return [];
      const base =
        list.length >= 6
          ? list
          : Array.from({ length: Math.ceil(6 / list.length) }, () => list).flat();
      return [0, 1].flatMap((half) =>
        base.map((client, idx) => ({ key: `${half}-${idx}-${client._id}`, client })),
      );
    },
  );

  protected readonly defaultWhyChooseUs = [
    'Experienced ASNT Level III professionals',
    'Qualified and skilled inspection team',
    'Modern NDT equipment and techniques',
    'Quick and accurate report delivery',
    'Competitive pricing',
    'PAN India service support',
    'Strong industrial safety compliance',
    'Customer-focused approach',
  ];

  ngOnInit(): void {
    this.seo.update({
      title: 'Malla NDT Pvt. Ltd. | Precision in Inspection. Confidence in Integrity.',
      description:
        'Malla NDT Pvt. Ltd. provides Conventional & Advanced NDT, Civil NDT, Third Party Inspection, Level III Consultancy, and NDT Training across India.',
      canonicalPath: '/',
    });

    forkJoin({
      profile: this.publicApi.getCompanyProfile().pipe(catchError(() => of(null))),
      industries: this.publicApi.getIndustries().pipe(catchError(() => of(null))),
      gallery: this.publicApi.getGallery().pipe(catchError(() => of(null))),
      clients: this.publicApi.getClients().pipe(catchError(() => of(null))),
    }).subscribe(({ profile, industries, gallery, clients }) => {
      if (profile?.data) this.profile.set(profile.data);
      if (industries?.data) this.industries.set(industries.data);
      if (gallery?.data) {
        this.galleryItems.set(gallery.data.filter((item) => item.category !== 'MACHINES'));
        this.activeGalleryIndex.set(0);
        this.startGalleryRotation();
      }
      if (clients?.data) {
        this.clients.set(clients.data);
      }
      this.loading.set(false);
    });
  }

  ngOnDestroy(): void {
    if (this.galleryTimer) {
      clearInterval(this.galleryTimer);
    }
  }

  protected selectGalleryItem(index: number): void {
    const total = this.galleryItems().length;
    if (total === 0) return;
    this.activeGalleryIndex.set(((index % total) + total) % total);
    this.startGalleryRotation();
  }

  protected prevGalleryItem(): void {
    this.selectGalleryItem(this.activeGalleryIndex() - 1);
  }

  protected nextGalleryItem(): void {
    this.selectGalleryItem(this.activeGalleryIndex() + 1);
  }

  protected galleryCategoryLabel(category: GalleryItem['category']): string {
    const labels: Record<GalleryItem['category'], string> = {
      TRAINING: 'NDT Training',
      EVENTS: 'Events & Seminars',
      SERVICES: 'Field Services',
      MACHINES: 'Equipment',
    };
    return labels[category] ?? category;
  }

  private startGalleryRotation(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    if (this.galleryTimer) {
      clearInterval(this.galleryTimer);
      this.galleryTimer = undefined;
    }
    if (this.galleryItems().length <= 1) return;
    this.galleryTimer = setInterval(() => {
      const total = this.galleryItems().length;
      if (total > 1) {
        this.activeGalleryIndex.update((i) => (i + 1) % total);
      }
    }, 6000);
  }

  protected resolveUrl(url?: string): string {
    return resolveMediaUrl(url);
  }
}
