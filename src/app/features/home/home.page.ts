import { isPlatformBrowser } from '@angular/common';
import {
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  PLATFORM_ID,
  signal,
} from '@angular/core';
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
export class HomePage implements OnInit {
  private readonly publicApi = inject(PublicApiService);
  private readonly seo = inject(SeoService);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly loading = signal(true);
  protected readonly profile = signal<CompanyProfile | null>(null);
  protected readonly industries = signal<IndustryItem[]>([]);
  protected readonly galleryItems = signal<GalleryItem[]>([]);
  protected readonly clients = signal<ClientItem[]>([]);

  protected readonly welcomeSlides = [
    {
      src: '/images/what-is-non-destructive-testing.jpg',
      alt: 'Malla NDT Ultrasonic Flaw Detection & Field Inspection',
    },
    {
      src: '/assets/images/services/conventional-ndt.jpg',
      alt: 'Industrial Weld & Pipeline Non-Destructive Testing',
    },
    {
      src: '/assets/images/services/advanced-ndt.jpg',
      alt: 'Advanced Phased Array Ultrasonic Inspection',
    },
    {
      src: '/assets/images/gallery/field-inspection-service.jpg',
      alt: 'On-Site Field Inspection & Thickness Monitoring Operations',
    },
  ];
  protected readonly activeWelcomeSlide = signal(0);
  protected readonly welcomeSlideshowPaused = signal(false);

  protected readonly activeGalleryIndex = signal(0);
  protected readonly gallerySlideshowPaused = signal(false);
  protected readonly activeGalleryItem = computed(() => {
    const items = this.galleryItems();
    if (items.length === 0) return null;
    return items[this.activeGalleryIndex() % items.length];
  });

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
        'Malla NDT Pvt. Ltd. provides Conventional & Advanced NDT, Civil NDT, Third Party Inspection, Level 3 Consultancy, and NDT Training across India.',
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
        this.startGallerySlideshow();
      }
      if (clients?.data) {
        this.clients.set(clients.data);
      }
      this.startWelcomeSlideshow();
      this.loading.set(false);
    });
  }

  protected selectWelcomeSlide(idx: number): void {
    this.activeWelcomeSlide.set(idx);
  }

  protected pauseWelcomeSlideshow(paused: boolean): void {
    this.welcomeSlideshowPaused.set(paused);
  }

  protected nextGallerySlide(): void {
    const count = this.galleryItems().length;
    if (count <= 1) return;
    this.activeGalleryIndex.set((this.activeGalleryIndex() + 1) % count);
  }

  protected prevGallerySlide(): void {
    const count = this.galleryItems().length;
    if (count <= 1) return;
    this.activeGalleryIndex.set((this.activeGalleryIndex() - 1 + count) % count);
  }

  protected selectGallerySlide(idx: number): void {
    this.activeGalleryIndex.set(idx);
  }

  protected pauseGallerySlideshow(paused: boolean): void {
    this.gallerySlideshowPaused.set(paused);
  }

  private startWelcomeSlideshow(): void {
    if (!isPlatformBrowser(this.platformId) || this.welcomeSlides.length <= 1) {
      return;
    }
    const intervalId = setInterval(() => {
      if (!this.welcomeSlideshowPaused()) {
        this.activeWelcomeSlide.set((this.activeWelcomeSlide() + 1) % this.welcomeSlides.length);
      }
    }, 3200);

    this.destroyRef.onDestroy(() => clearInterval(intervalId));
  }

  private startGallerySlideshow(): void {
    if (!isPlatformBrowser(this.platformId) || this.galleryItems().length <= 1) {
      return;
    }
    const intervalId = setInterval(() => {
      if (!this.gallerySlideshowPaused()) {
        this.nextGallerySlide();
      }
    }, 3600);

    this.destroyRef.onDestroy(() => clearInterval(intervalId));
  }

  protected resolveUrl(url?: string): string {
    return resolveMediaUrl(url);
  }
}
