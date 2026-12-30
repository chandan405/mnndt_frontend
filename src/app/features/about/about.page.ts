import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { PublicApiService } from '../../core/services/public-api.service';
import { SeoService } from '../../core/services/seo.service';
import { resolveMediaUrl } from '../../core/utils/media-url.util';
import { LoadingIndicatorComponent } from '../../shared/components/loading-indicator.component';
import { CompanyProfile, TeamMemberItem } from '../../shared/models/domain.models';

export type AboutSection =
  | 'company-profile'
  | 'vision-mission'
  | 'leadership'
  | 'our-team';

@Component({
  selector: 'malla-about-page',
  standalone: true,
  imports: [RouterLink, LoadingIndicatorComponent],
  templateUrl: './about.page.html',
})
export class AboutPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly publicApi = inject(PublicApiService);
  private readonly seo = inject(SeoService);

  protected readonly loading = signal(true);
  protected readonly section = signal<AboutSection>('company-profile');
  protected readonly profile = signal<CompanyProfile | null>(null);
  protected readonly team = signal<TeamMemberItem[]>([]);
  protected readonly selectedLeaderId = signal<string | null>(null);

  protected readonly selectedLeader = computed(() => {
    const id = this.selectedLeaderId();
    if (!id) return null;
    return this.team().find((m) => m._id === id) ?? null;
  });

  protected readonly tabs: Array<{ key: AboutSection; label: string; imageUrl: string }> = [
    { key: 'company-profile', label: 'Company Profile', imageUrl: '/images/image-869.jpg' },
    {
      key: 'vision-mission',
      label: 'Our Vision',
      imageUrl: '/images/what-is-non-destructive-testing.jpg',
    },
    { key: 'leadership', label: 'Leadership', imageUrl: '/assets/images/gallery/industrial-event.jpg' },
  ];

  ngOnInit(): void {
    this.route.data.subscribe((data) => {
      const sec = (data['section'] as AboutSection | undefined) ?? 'company-profile';
      this.section.set(sec);
      this.seo.update({
        title: `${this.heroTitle()} | Malla NDT Pvt. Ltd.`,
        description: `Learn about Malla NDT Pvt. Ltd. — ${this.heroTitle()}.`,
        canonicalPath: `/about/${sec}`,
      });
    });

    this.route.queryParamMap.subscribe((params) => {
      this.selectedLeaderId.set(params.get('leader'));
    });

    forkJoin({
      profile: this.publicApi.getCompanyProfile().pipe(catchError(() => of(null))),
      team: this.publicApi.getTeam().pipe(catchError(() => of(null))),
    }).subscribe(({ profile, team }) => {
      if (profile?.data) this.profile.set(profile.data);
      if (team?.data) this.team.set(team.data);
      this.loading.set(false);
    });
  }

  protected openLeaderProfile(member: TeamMemberItem): void {
    this.selectedLeaderId.set(member._id);
    void this.router.navigate(['/about/leadership'], {
      queryParams: { leader: member._id },
    });
  }

  protected closeLeaderProfile(): void {
    this.selectedLeaderId.set(null);
    void this.router.navigate(['/about/leadership']);
  }

  protected resolveUrl(url?: string): string {
    return resolveMediaUrl(url);
  }

  protected firstName(fullName: string): string {
    const cleaned = fullName.replace(/^(mr|mrs|ms|dr|er)\.?\s+/i, '').trim();
    return cleaned.split(/\s+/)[0] || fullName;
  }

  protected initials(fullName: string): string {
    const cleaned = fullName.replace(/^(mr|mrs|ms|dr|er)\.?\s+/i, '').trim();
    return cleaned
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('');
  }

  protected heroTitle(): string {
    return this.tabs.find((t) => t.key === this.section())?.label ?? 'Company Profile';
  }

  protected heroBackgroundImage(): string {
    return this.tabs.find((t) => t.key === this.section())?.imageUrl ?? '/images/image-869.jpg';
  }
}
