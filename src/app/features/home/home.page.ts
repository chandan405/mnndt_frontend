import { Component, computed, inject, OnInit, signal } from '@angular/core';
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

  protected readonly loading = signal(true);
  protected readonly profile = signal<CompanyProfile | null>(null);
  protected readonly industries = signal<IndustryItem[]>([]);
  protected readonly galleryItems = signal<GalleryItem[]>([]);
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
      }
      if (clients?.data) {
        this.clients.set(clients.data);
      }
      this.loading.set(false);
    });
  }

  protected collageSpanClass(index: number, total: number): string {
    if (total <= 1) return 'sm:col-span-2 lg:col-span-12';
    if (total === 2) return index === 0 ? 'lg:col-span-7' : 'lg:col-span-5';
    return index === 0 ? 'sm:col-span-2 lg:col-span-6' : 'lg:col-span-3';
  }

  protected resolveUrl(url?: string): string {
    return resolveMediaUrl(url);
  }
}
