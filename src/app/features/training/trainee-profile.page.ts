import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { PublicApiService } from '../../core/services/public-api.service';
import { SeoService } from '../../core/services/seo.service';
import { ToastService } from '../../core/services/toast.service';
import { saveBlobAsFile } from '../../core/utils/download-blob.util';
import { resolveMediaUrl } from '../../core/utils/media-url.util';
import { LoadingIndicatorComponent } from '../../shared/components/loading-indicator.component';
import { ModalComponent } from '../../shared/components/modal.component';
import {
  TraineeProfileItem,
  TrainingRegistrationItem,
} from '../../shared/models/domain.models';

@Component({
  selector: 'malla-trainee-profile-page',
  standalone: true,
  imports: [DatePipe, FormsModule, RouterLink, LoadingIndicatorComponent, ModalComponent],
  templateUrl: './trainee-profile.page.html',
})
export class TraineeProfilePage implements OnInit {
  protected readonly authService = inject(AuthService);
  private readonly publicApi = inject(PublicApiService);
  private readonly seo = inject(SeoService);
  private readonly toast = inject(ToastService);

  protected readonly loading = signal(true);
  protected readonly profile = signal<TraineeProfileItem | null>(null);
  protected readonly registrations = signal<TrainingRegistrationItem[]>([]);
  protected readonly downloadingId = signal<string | null>(null);

  protected readonly editModalOpen = signal(false);
  protected readonly savingProfile = signal(false);
  protected editForm = {
    firstName: '',
    lastName: '',
    phone: '',
    highestQualification: '',
    companyOrOrganization: '',
    ndtExperienceYears: 0,
    city: '',
    state: '',
    address: '',
  };

  protected readonly completedCount = computed(
    () => this.registrations().filter((r) => r.status === 'COMPLETED' && r.certificateIssued).length,
  );

  ngOnInit(): void {
    this.seo.update({
      title: 'My Trainee Profile | Malla NDT Pvt. Ltd.',
      description: 'View your NDT training enrollments, profile details, and completion certificates.',
      canonicalPath: '/training/profile',
    });
    this.loadPortalData();
  }

  protected loadPortalData(): void {
    this.loading.set(true);
    forkJoin({
      profile: this.authService.getTraineeProfile().pipe(catchError(() => of(null))),
      registrations: this.publicApi.getMyTrainingRegistrations().pipe(catchError(() => of(null))),
    }).subscribe(({ profile, registrations }) => {
      if (profile?.data) this.profile.set(profile.data);
      if (registrations?.data) this.registrations.set(registrations.data);
      this.loading.set(false);
    });
  }

  protected openEditModal(): void {
    const p = this.profile();
    if (!p) return;
    this.editForm = {
      firstName: p.firstName,
      lastName: p.lastName,
      phone: p.phone ?? '',
      highestQualification: p.highestQualification ?? '',
      companyOrOrganization: p.companyOrOrganization ?? '',
      ndtExperienceYears: p.ndtExperienceYears ?? 0,
      city: p.city ?? '',
      state: p.state ?? '',
      address: p.address ?? '',
    };
    this.editModalOpen.set(true);
  }

  protected saveProfile(): void {
    if (!this.editForm.firstName.trim() || !this.editForm.lastName.trim() || !this.editForm.phone.trim()) {
      this.toast.error('Validation Error', 'First name, last name, and phone are required.');
      return;
    }

    this.savingProfile.set(true);
    this.authService
      .updateTraineeProfile({
        firstName: this.editForm.firstName.trim(),
        lastName: this.editForm.lastName.trim(),
        phone: this.editForm.phone.trim(),
        highestQualification: this.editForm.highestQualification.trim(),
        companyOrOrganization: this.editForm.companyOrOrganization.trim(),
        ndtExperienceYears: Math.max(0, Math.trunc(Number(this.editForm.ndtExperienceYears) || 0)),
        city: this.editForm.city.trim(),
        state: this.editForm.state.trim(),
        address: this.editForm.address.trim(),
      })
      .subscribe({
        next: (res) => {
          this.savingProfile.set(false);
          if (res.data) this.profile.set(res.data);
          this.editModalOpen.set(false);
          this.toast.success('Profile Updated', 'Your trainee details have been saved.');
        },
        error: (err: { error?: { message?: string } }) => {
          this.savingProfile.set(false);
          this.toast.error('Update Failed', err.error?.message ?? 'Could not save profile.');
        },
      });
  }

  protected downloadCertificate(reg: TrainingRegistrationItem): void {
    this.downloadingId.set(reg._id);
    this.publicApi.downloadMyCertificate(reg._id).subscribe({
      next: (blob) => {
        this.downloadingId.set(null);
        const cert = reg.certificateNumber ?? reg.registrationNumber;
        saveBlobAsFile(blob, `Malla-NDT-Certificate-${cert}.pdf`);
        this.toast.success('Certificate Downloaded', `${cert}.pdf`);
      },
      error: (err: { error?: { message?: string } }) => {
        this.downloadingId.set(null);
        this.toast.error(
          'Download Unavailable',
          err.error?.message ?? 'Certificate is available once training is marked COMPLETED.',
        );
      },
    });
  }

  protected courseTitle(reg: TrainingRegistrationItem): string {
    if (typeof reg.courseId === 'string') return reg.courseId;
    return `${reg.courseId.code} — ${reg.courseId.title}`;
  }

  protected batchLabel(reg: TrainingRegistrationItem): string {
    if (typeof reg.batchId === 'string') return reg.batchId;
    return `${reg.batchId.batchCode}${reg.batchId.locationName ? ` (${reg.batchId.locationName})` : ''}`;
  }

  protected resolveUrl(url?: string): string {
    return resolveMediaUrl(url);
  }

  protected onSignOut(): void {
    this.authService.logout('/training/login').subscribe();
  }
}
