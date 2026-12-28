import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { catchError, of } from 'rxjs';
import { PublicApiService } from '../../core/services/public-api.service';
import { SeoService } from '../../core/services/seo.service';
import { resolveMediaUrl } from '../../core/utils/media-url.util';
import { EnquiryFormComponent } from '../../shared/components/enquiry-form.component';
import { HeroComponent } from '../../shared/components/hero.component';
import { LoadingIndicatorComponent } from '../../shared/components/loading-indicator.component';
import { ServiceItem } from '../../shared/models/domain.models';

type ManagedServiceCategory =
  | 'CONSULTANCY'
  | 'THIRD_PARTY_INSPECTION'
  | 'MANPOWER_SUPPLY'
  | 'OTHER';

const SERVICE_PAGE_META: Record<
  ManagedServiceCategory,
  { title: string; subtitle: string; defaultService: string; heroImage: string }
> = {
  CONSULTANCY: {
    title: 'ASNT Level III & AWS Consultancy',
    subtitle:
      'Level III consultancy, NDT procedure preparation, AWS welding & certification support, inspection planning, and technical audits.',
    defaultService: 'ASNT Level III Consultancy',
    heroImage: '/assets/images/services/consultancy-tpi.jpg',
  },
  THIRD_PARTY_INSPECTION: {
    title: 'Third Party Inspection (TPI)',
    subtitle:
      'Independent stage and final inspection services for fabrication, manufacturing, AWS D1.1 welding, and pressure equipment.',
    defaultService: 'Third Party Inspection (TPI)',
    heroImage: '/images/ndt-jobs-for-ut.webp.webp',
  },
  MANPOWER_SUPPLY: {
    title: 'Man Power Supply (Qualified & Trained Professionals)',
    subtitle:
      'Rapid deployment of ASNT Level II / Level III NDT professionals, AWS Certified Welding Inspectors, QA/QC engineers, and trained technicians across India.',
    defaultService: 'Man Power Supply (Qualified and Trained Professionals)',
    heroImage: '/assets/images/gallery/industrial-event.jpg',
  },
  OTHER: {
    title: 'Other Inspection & Engineering Services',
    subtitle:
      'Custom shutdown QA/QC support, AWS structural weld verification, vendor surveillance, and specialized non-destructive testing packages.',
    defaultService: 'Others',
    heroImage: '/images/1-IMG-1-.webp',
  },
};

@Component({
  selector: 'malla-consultancy-tpi-page',
  standalone: true,
  imports: [HeroComponent, EnquiryFormComponent, LoadingIndicatorComponent],
  templateUrl: './consultancy-tpi.page.html',
})
export class ConsultancyTpiPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly publicApi = inject(PublicApiService);
  private readonly seo = inject(SeoService);

  protected readonly loading = signal(true);
  protected readonly services = signal<ServiceItem[]>([]);
  protected readonly category = signal<ManagedServiceCategory>('CONSULTANCY');

  ngOnInit(): void {
    this.route.data.subscribe((data) => {
      const cat = (data['category'] as ManagedServiceCategory | undefined) ?? 'CONSULTANCY';
      this.category.set(cat);
      this.seo.update({
        title: `${this.pageTitle()} | Malla NDT Pvt. Ltd.`,
        description: this.pageSubtitle(),
      });

      this.loading.set(true);
      this.publicApi
        .getServices(cat)
        .pipe(catchError(() => of(null)))
        .subscribe((res) => {
          this.services.set(res?.data ?? []);
          this.loading.set(false);
        });
    });
  }

  protected pageTitle(): string {
    return SERVICE_PAGE_META[this.category()].title;
  }

  protected pageSubtitle(): string {
    return SERVICE_PAGE_META[this.category()].subtitle;
  }

  protected defaultServiceLabel(): string {
    return SERVICE_PAGE_META[this.category()].defaultService;
  }

  protected heroBackgroundImage(): string {
    return SERVICE_PAGE_META[this.category()].heroImage;
  }

  protected resolveUrl(url: string): string {
    return resolveMediaUrl(url);
  }
}
