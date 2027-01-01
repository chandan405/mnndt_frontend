import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { AdminApiService } from '../../core/services/admin-api.service';
import { ToastService } from '../../core/services/toast.service';
import { resolveMediaUrl } from '../../core/utils/media-url.util';
import { ConfirmationDialogComponent } from '../../shared/components/confirmation-dialog.component';
import { DataTableComponent } from '../../shared/components/data-table.component';
import { LoadingIndicatorComponent } from '../../shared/components/loading-indicator.component';
import { ModalComponent } from '../../shared/components/modal.component';
import {
  ClientItem,
  IndustryItem,
  NdtCategory,
  NdtServiceItem,
  ProjectItem,
  ServiceItem,
  TeamMemberItem,
} from '../../shared/models/domain.models';

type CatalogSection = 'ndt' | 'services' | 'industries' | 'projects' | 'clients' | 'team';

interface NdtFormState {
  code: string;
  title: string;
  category: NdtCategory;
  heroImageUrl: string;
  introduction: string;
  technicalExplanation: string;
  workingPrinciple: string;
  applicationsText: string;
  benefitsText: string;
  inspectionProcessText: string;
  equipmentInfoText: string;
  standardsText: string;
  displayOrder: number;
  isVerified: boolean;
  isPublished: boolean;
}

const createEmptyNdtForm = (): NdtFormState => ({
  code: '',
  title: '',
  category: 'CONVENTIONAL_NDT',
  heroImageUrl: '',
  introduction: '',
  technicalExplanation: '',
  workingPrinciple: '',
  applicationsText: '',
  benefitsText: '',
  inspectionProcessText: '',
  equipmentInfoText: '',
  standardsText: '',
  displayOrder: 0,
  isVerified: true,
  isPublished: true,
});

interface ServiceFormState {
  title: string;
  category: string;
  shortDescription: string;
  fullDescription: string;
  heroImageUrl: string;
  keyOfferingsText: string;
  deliverablesText: string;
  applicableStandardsText: string;
  displayOrder: number;
  isPublished: boolean;
}

const createEmptyServiceForm = (): ServiceFormState => ({
  title: '',
  category: 'CONSULTANCY',
  shortDescription: '',
  fullDescription: '',
  heroImageUrl: '',
  keyOfferingsText: '',
  deliverablesText: '',
  applicableStandardsText: '',
  displayOrder: 0,
  isPublished: true,
});

interface IndustryFormState {
  name: string;
  shortDescription: string;
  overview: string;
  clarificationNote: string;
  inspectionRequirementsText: string;
  verifiedCapabilitiesText: string;
  heroImageUrl: string;
  displayOrder: number;
  isPublished: boolean;
}

const createEmptyIndustryForm = (): IndustryFormState => ({
  name: '',
  shortDescription: '',
  overview: '',
  clarificationNote: '',
  inspectionRequirementsText: '',
  verifiedCapabilitiesText: '',
  heroImageUrl: '',
  displayOrder: 0,
  isPublished: true,
});

interface TeamFormState {
  fullName: string;
  designation: string;
  department: string;
  category: TeamMemberItem['category'];
  qualificationsText: string;
  certificationsText: string;
  experienceYears: number | null;
  expertiseText: string;
  bio: string;
  photoUrl: string;
  displayOrder: number;
  isVerified: boolean;
  isPublished: boolean;
}

const createEmptyTeamForm = (): TeamFormState => ({
  fullName: '',
  designation: '',
  department: '',
  category: 'LEADERSHIP',
  qualificationsText: '',
  certificationsText: '',
  experienceYears: null,
  expertiseText: '',
  bio: '',
  photoUrl: '',
  displayOrder: 0,
  isVerified: false,
  isPublished: false,
});

@Component({
  selector: 'malla-admin-catalog-page',
  standalone: true,
  imports: [
    FormsModule,
    ConfirmationDialogComponent,
    DataTableComponent,
    ModalComponent,
    LoadingIndicatorComponent,
  ],
  templateUrl: './admin-catalog.page.html',
})
export class AdminCatalogPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly adminApi = inject(AdminApiService);
  private readonly toast = inject(ToastService);
  protected readonly authService = inject(AuthService);

  protected readonly section = signal<CatalogSection>('ndt');
  protected readonly loading = signal(true);
  protected readonly ndtServices = signal<NdtServiceItem[]>([]);
  protected readonly services = signal<ServiceItem[]>([]);
  protected readonly industries = signal<IndustryItem[]>([]);
  protected readonly projects = signal<ProjectItem[]>([]);
  protected readonly clients = signal<ClientItem[]>([]);
  protected readonly team = signal<TeamMemberItem[]>([]);
  protected readonly ndtModalOpen = signal(false);
  protected readonly editingNdtId = signal<string | null>(null);
  protected readonly ndtSaving = signal(false);
  protected readonly ndtUploading = signal(false);
  protected readonly ndtDeletingItem = signal<NdtServiceItem | null>(null);

  protected readonly serviceModalOpen = signal(false);
  protected readonly editingServiceId = signal<string | null>(null);
  protected readonly serviceSaving = signal(false);
  protected readonly serviceUploading = signal(false);
  protected readonly serviceDeletingItem = signal<ServiceItem | null>(null);

  protected readonly industryModalOpen = signal(false);
  protected readonly editingIndustryId = signal<string | null>(null);
  protected readonly industrySaving = signal(false);
  protected readonly industryUploading = signal(false);
  protected readonly industryDeletingItem = signal<IndustryItem | null>(null);

  protected readonly projectModalOpen = signal(false);
  protected readonly teamModalOpen = signal(false);
  protected readonly editingTeamId = signal<string | null>(null);
  protected readonly teamSaving = signal(false);
  protected readonly teamDeletingMember = signal<TeamMemberItem | null>(null);

  protected ndtForm: NdtFormState = createEmptyNdtForm();
  protected serviceForm: ServiceFormState = createEmptyServiceForm();
  protected industryForm: IndustryFormState = createEmptyIndustryForm();
  protected newProject = { title: '', location: '', scopeSummary: '', isPublished: true };
  protected teamForm: TeamFormState = createEmptyTeamForm();

  ngOnInit(): void {
    this.route.data.subscribe((d) => {
      const sec = (d['section'] as CatalogSection | undefined) ?? 'ndt';
      this.section.set(sec);
      this.loadSection(sec);
    });
  }

  protected heading(): string {
    const map: Record<CatalogSection, string> = {
      ndt: 'NDT Service Catalog',
      services: 'Consultancy & Third Party Inspection',
      industries: 'Industries Management',
      projects: 'Projects Showcase',
      clients: 'Client Verification & Publishing',
      team: 'Leadership & Team Directory',
    };
    return map[this.section()];
  }

  private loadSection(sec: CatalogSection): void {
    this.loading.set(true);
    switch (sec) {
      case 'ndt':
        this.adminApi.getNdtServices().subscribe({
          next: (r) => {
            this.ndtServices.set(r.data);
            this.loading.set(false);
          },
          error: () => this.loading.set(false),
        });
        break;
      case 'services':
        this.adminApi.getServices().subscribe({
          next: (r) => {
            this.services.set(r.data);
            this.loading.set(false);
          },
          error: () => this.loading.set(false),
        });
        break;
      case 'industries':
        this.adminApi.getIndustries().subscribe({
          next: (r) => {
            this.industries.set(r.data);
            this.loading.set(false);
          },
          error: () => this.loading.set(false),
        });
        break;
      case 'projects':
        this.adminApi.getProjects().subscribe({
          next: (r) => {
            this.projects.set(r.data);
            this.loading.set(false);
          },
          error: () => this.loading.set(false),
        });
        break;
      case 'clients':
        this.adminApi.getClients().subscribe({
          next: (r) => {
            this.clients.set(r.data);
            this.loading.set(false);
          },
          error: () => this.loading.set(false),
        });
        break;
      case 'team':
        this.adminApi.getTeam().subscribe({
          next: (r) => {
            this.team.set(r.data);
            this.loading.set(false);
          },
          error: () => this.loading.set(false),
        });
        break;
    }
  }

  protected toggleNdtVerified(item: NdtServiceItem): void {
    this.adminApi
      .updateNdtService(item._id, { isVerified: !item.isVerified })
      .subscribe(() => {
        this.toast.success('Updated', `${item.code} verification toggled`);
        this.loadSection('ndt');
      });
  }

  protected toggleNdtPublished(item: NdtServiceItem): void {
    this.adminApi
      .updateNdtService(item._id, { isPublished: !item.isPublished })
      .subscribe(() => {
        this.toast.success('Updated', `${item.code} visibility toggled`);
        this.loadSection('ndt');
      });
  }

  protected openAddNdtModal(): void {
    this.editingNdtId.set(null);
    this.ndtForm = createEmptyNdtForm();
    this.ndtModalOpen.set(true);
  }

  protected openEditNdtModal(item: NdtServiceItem): void {
    this.editingNdtId.set(item._id);
    this.ndtForm = {
      code: item.code,
      title: item.title,
      category: item.category,
      heroImageUrl: item.heroImageUrl ?? '',
      introduction: item.introduction,
      technicalExplanation: item.technicalExplanation,
      workingPrinciple: item.workingPrinciple ?? '',
      applicationsText: (item.applications ?? []).join('\n'),
      benefitsText: (item.benefits ?? []).join('\n'),
      inspectionProcessText: (item.inspectionProcess ?? []).join('\n'),
      equipmentInfoText: (item.equipmentInfo ?? []).join('\n'),
      standardsText: (item.standards ?? []).join(', '),
      displayOrder: item.displayOrder ?? 0,
      isVerified: item.isVerified,
      isPublished: item.isPublished,
    };
    this.ndtModalOpen.set(true);
  }

  protected closeNdtModal(): void {
    this.ndtModalOpen.set(false);
    this.editingNdtId.set(null);
  }

  protected uploadNdtFormPhoto(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.ndtUploading.set(true);
    this.adminApi.uploadMediaDirect(file, 'SERVICE', this.ndtForm.title || file.name).subscribe({
      next: (res) => {
        input.value = '';
        this.ndtForm.heroImageUrl = res.data.url;
        this.ndtUploading.set(false);
        this.toast.success('Image Uploaded', file.name);
      },
      error: (err: { error?: { message?: string } }) => {
        input.value = '';
        this.ndtUploading.set(false);
        this.toast.error('Upload Failed', err.error?.message ?? 'Unsupported image or too large.');
      },
    });
  }

  protected saveNdtService(): void {
    const code = this.ndtForm.code.trim().toUpperCase();
    const title = this.ndtForm.title.trim();
    const introduction = this.ndtForm.introduction.trim();
    const technicalExplanation = this.ndtForm.technicalExplanation.trim();

    if ((!this.editingNdtId() && !code) || !title || !introduction || !technicalExplanation) {
      this.toast.error(
        'Validation Error',
        'Code, Title, Introduction, and Technical Explanation are required.',
      );
      return;
    }

    const basePayload: Partial<NdtServiceItem> = {
      title,
      category: this.ndtForm.category,
      heroImageUrl: this.ndtForm.heroImageUrl.trim() || undefined,
      introduction,
      technicalExplanation,
      workingPrinciple: this.ndtForm.workingPrinciple.trim() || undefined,
      applications: this.splitMultiValue(this.ndtForm.applicationsText, /\r?\n/),
      benefits: this.splitMultiValue(this.ndtForm.benefitsText, /\r?\n/),
      inspectionProcess: this.splitMultiValue(this.ndtForm.inspectionProcessText, /\r?\n/),
      equipmentInfo: this.splitMultiValue(this.ndtForm.equipmentInfoText, /\r?\n/),
      standards: this.splitMultiValue(this.ndtForm.standardsText, /[,\r\n]+/),
      displayOrder: Math.trunc(Number(this.ndtForm.displayOrder) || 0),
      isVerified: this.ndtForm.isVerified,
      isPublished: this.ndtForm.isPublished,
    };

    this.ndtSaving.set(true);
    const id = this.editingNdtId();
    const request$ = id
      ? this.adminApi.updateNdtService(id, basePayload)
      : this.adminApi.createNdtService({ ...basePayload, code });

    request$.subscribe({
      next: () => {
        this.ndtSaving.set(false);
        this.closeNdtModal();
        this.toast.success(id ? 'NDT Service Updated' : 'NDT Service Added', title);
        this.loadSection('ndt');
      },
      error: (err: { error?: { message?: string } }) => {
        this.ndtSaving.set(false);
        this.toast.error('Save Failed', err.error?.message ?? 'Could not save NDT service.');
      },
    });
  }

  protected confirmDeleteNdt(item: NdtServiceItem): void {
    this.ndtDeletingItem.set(item);
  }

  protected deleteNdtService(): void {
    const item = this.ndtDeletingItem();
    if (!item) return;
    this.adminApi.deleteNdtService(item._id).subscribe({
      next: () => {
        this.ndtDeletingItem.set(null);
        this.toast.success('NDT Service Removed', item.title);
        this.loadSection('ndt');
      },
      error: (err: { error?: { message?: string } }) => {
        this.ndtDeletingItem.set(null);
        this.toast.error('Delete Failed', err.error?.message ?? 'Could not delete NDT service.');
      },
    });
  }

  protected toggleServicePublished(srv: ServiceItem): void {
    this.adminApi
      .updateService(srv._id, { isPublished: !(srv.isPublished ?? true) })
      .subscribe(() => {
        this.toast.success('Updated', `${srv.title} visibility toggled`);
        this.loadSection('services');
      });
  }

  protected openAddServiceModal(): void {
    this.editingServiceId.set(null);
    this.serviceForm = createEmptyServiceForm();
    this.serviceModalOpen.set(true);
  }

  protected openEditServiceModal(srv: ServiceItem): void {
    this.editingServiceId.set(srv._id);
    this.serviceForm = {
      title: srv.title,
      category: srv.category,
      shortDescription: srv.shortDescription,
      fullDescription: srv.fullDescription,
      heroImageUrl: srv.heroImageUrl ?? '',
      keyOfferingsText: (srv.keyOfferings ?? []).join('\n'),
      deliverablesText: (srv.deliverables ?? []).join('\n'),
      applicableStandardsText: (srv.applicableStandards ?? []).join(', '),
      displayOrder: srv.displayOrder ?? 0,
      isPublished: srv.isPublished ?? true,
    };
    this.serviceModalOpen.set(true);
  }

  protected closeServiceModal(): void {
    this.serviceModalOpen.set(false);
    this.editingServiceId.set(null);
  }

  protected uploadServiceFormPhoto(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.serviceUploading.set(true);
    this.adminApi
      .uploadMediaDirect(file, 'SERVICE', this.serviceForm.title || file.name)
      .subscribe({
        next: (res) => {
          input.value = '';
          this.serviceForm.heroImageUrl = res.data.url;
          this.serviceUploading.set(false);
          this.toast.success('Image Uploaded', file.name);
        },
        error: (err: { error?: { message?: string } }) => {
          input.value = '';
          this.serviceUploading.set(false);
          this.toast.error('Upload Failed', err.error?.message ?? 'Unsupported image or too large.');
        },
      });
  }

  protected saveService(): void {
    const title = this.serviceForm.title.trim();
    const shortDescription = this.serviceForm.shortDescription.trim();
    const fullDescription = this.serviceForm.fullDescription.trim();
    if (!title || !shortDescription || !fullDescription) {
      this.toast.error(
        'Validation Error',
        'Title, Short Description, and Full Description are required.',
      );
      return;
    }

    const payload: Partial<ServiceItem> = {
      title,
      category: this.serviceForm.category,
      shortDescription,
      fullDescription,
      heroImageUrl: this.serviceForm.heroImageUrl.trim() || undefined,
      keyOfferings: this.splitMultiValue(this.serviceForm.keyOfferingsText, /\r?\n/),
      deliverables: this.splitMultiValue(this.serviceForm.deliverablesText, /\r?\n/),
      applicableStandards: this.splitMultiValue(
        this.serviceForm.applicableStandardsText,
        /[,\r\n]+/,
      ),
      displayOrder: Math.trunc(Number(this.serviceForm.displayOrder) || 0),
      isPublished: this.serviceForm.isPublished,
    };

    this.serviceSaving.set(true);
    const id = this.editingServiceId();
    const request$ = id
      ? this.adminApi.updateService(id, payload)
      : this.adminApi.createService(payload);

    request$.subscribe({
      next: () => {
        this.serviceSaving.set(false);
        this.closeServiceModal();
        this.toast.success(id ? 'Service Updated' : 'Service Added', title);
        this.loadSection('services');
      },
      error: (err: { error?: { message?: string } }) => {
        this.serviceSaving.set(false);
        this.toast.error('Save Failed', err.error?.message ?? 'Could not save service.');
      },
    });
  }

  protected confirmDeleteService(srv: ServiceItem): void {
    this.serviceDeletingItem.set(srv);
  }

  protected deleteService(): void {
    const srv = this.serviceDeletingItem();
    if (!srv) return;
    this.adminApi.deleteService(srv._id).subscribe({
      next: () => {
        this.serviceDeletingItem.set(null);
        this.toast.success('Service Removed', srv.title);
        this.loadSection('services');
      },
      error: (err: { error?: { message?: string } }) => {
        this.serviceDeletingItem.set(null);
        this.toast.error('Delete Failed', err.error?.message ?? 'Could not delete service.');
      },
    });
  }

  private splitMultiValue(raw: string, delimiter: RegExp): string[] {
    return raw
      .split(delimiter)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  protected toggleProjectPublish(proj: ProjectItem): void {
    this.adminApi
      .updateProject(proj._id, { isPublished: !proj.isPublished })
      .subscribe(() => {
        this.toast.success('Updated', proj.title);
        this.loadSection('projects');
      });
  }

  protected createProject(): void {
    if (!this.newProject.title || !this.newProject.scopeSummary) return;
    this.adminApi.createProject(this.newProject).subscribe(() => {
      this.projectModalOpen.set(false);
      this.newProject = { title: '', location: '', scopeSummary: '', isPublished: true };
      this.toast.success('Project Created', 'Added to showcase.');
      this.loadSection('projects');
    });
  }

  protected verifyAndPublishClient(client: ClientItem): void {
    const nextPublish = !client.isPublished;
    this.adminApi
      .updateClient(client._id, {
        verificationStatus: nextPublish ? 'VERIFIED' : 'PENDING_CONFIRMATION',
        isPublished: nextPublish,
      })
      .subscribe(() => {
        this.toast.success('Client Updated', client.name);
        this.loadSection('clients');
      });
  }

  protected toggleTeamVerified(member: TeamMemberItem): void {
    this.adminApi
      .updateTeamMember(member._id, { isVerified: !member.isVerified })
      .subscribe(() => {
        this.toast.success('Team Updated', member.fullName);
        this.loadSection('team');
      });
  }

  protected toggleTeamPublished(member: TeamMemberItem): void {
    this.adminApi
      .updateTeamMember(member._id, { isPublished: !member.isPublished })
      .subscribe(() => {
        this.toast.success('Visibility Updated', member.fullName);
        this.loadSection('team');
      });
  }

  protected openAddTeamModal(): void {
    this.editingTeamId.set(null);
    this.teamForm = createEmptyTeamForm();
    this.teamModalOpen.set(true);
  }

  protected openEditTeamModal(member: TeamMemberItem): void {
    this.editingTeamId.set(member._id);
    this.teamForm = {
      fullName: member.fullName,
      designation: member.designation,
      department: member.department ?? '',
      category: member.category,
      qualificationsText: (member.qualifications ?? []).join(', '),
      certificationsText: (member.certifications ?? []).join(', '),
      experienceYears: member.experienceYears ?? null,
      expertiseText: (member.expertise ?? []).join(', '),
      bio: member.bio ?? '',
      photoUrl: member.photoUrl ?? '',
      displayOrder: member.displayOrder ?? 0,
      isVerified: member.isVerified,
      isPublished: member.isPublished,
    };
    this.teamModalOpen.set(true);
  }

  protected closeTeamModal(): void {
    this.teamModalOpen.set(false);
    this.editingTeamId.set(null);
  }

  protected uploadTeamFormPhoto(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const alt = this.teamForm.fullName.trim() || 'Team Member Photo';
    this.adminApi.uploadMediaDirect(file, 'TEAM', alt).subscribe({
      next: (res) => {
        input.value = '';
        this.teamForm.photoUrl = res.data.url;
        this.toast.success('Photo Uploaded', file.name);
      },
      error: (err: { error?: { message?: string } }) => {
        input.value = '';
        this.toast.error('Upload Failed', err.error?.message ?? 'Unsupported image or too large.');
      },
    });
  }

  protected saveTeamMember(): void {
    const fullName = this.teamForm.fullName.trim();
    const designation = this.teamForm.designation.trim();
    if (!fullName || !designation) {
      this.toast.error('Validation Error', 'Full Name and Designation are required.');
      return;
    }

    const splitCsv = (raw: string): string[] =>
      raw
        .split(/,(?![^()]*\))/)
        .map((v) => v.trim())
        .filter(Boolean);

    const payload: Partial<TeamMemberItem> = {
      fullName,
      designation,
      department: this.teamForm.department.trim() || undefined,
      category: this.teamForm.category,
      qualifications: splitCsv(this.teamForm.qualificationsText),
      certifications: splitCsv(this.teamForm.certificationsText),
      expertise: splitCsv(this.teamForm.expertiseText),
      bio: this.teamForm.bio.trim() || undefined,
      photoUrl: this.teamForm.photoUrl.trim(),
      displayOrder: Math.trunc(Number(this.teamForm.displayOrder) || 0),
      isVerified: this.teamForm.isVerified,
      isPublished: this.teamForm.isPublished,
    };

    if (
      this.teamForm.experienceYears !== null &&
      this.teamForm.experienceYears !== undefined &&
      `${this.teamForm.experienceYears}` !== ''
    ) {
      payload.experienceYears = Math.max(0, Math.trunc(Number(this.teamForm.experienceYears)));
    }

    this.teamSaving.set(true);
    const id = this.editingTeamId();
    const request$ = id
      ? this.adminApi.updateTeamMember(id, payload)
      : this.adminApi.createTeamMember(payload);

    request$.subscribe({
      next: () => {
        this.teamSaving.set(false);
        this.closeTeamModal();
        this.toast.success(id ? 'Team Member Updated' : 'Team Member Added', fullName);
        this.loadSection('team');
      },
      error: (err: { error?: { message?: string } }) => {
        this.teamSaving.set(false);
        this.toast.error('Save Failed', err.error?.message ?? 'Could not save team member.');
      },
    });
  }

  protected confirmDeleteTeamMember(member: TeamMemberItem): void {
    this.teamDeletingMember.set(member);
  }

  protected deleteTeamMember(): void {
    const member = this.teamDeletingMember();
    if (!member) return;
    this.adminApi.deleteTeamMember(member._id).subscribe({
      next: () => {
        this.teamDeletingMember.set(null);
        this.toast.success('Team Member Removed', member.fullName);
        this.loadSection('team');
      },
      error: (err: { error?: { message?: string } }) => {
        this.teamDeletingMember.set(null);
        this.toast.error('Delete Failed', err.error?.message ?? 'Could not delete team member.');
      },
    });
  }

  protected resolveUrl(url?: string): string {
    return resolveMediaUrl(url);
  }

  protected uploadNdtImage(item: NdtServiceItem, event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.adminApi.uploadMediaDirect(file, 'SERVICE', item.title).subscribe({
      next: (res) => {
        input.value = '';
        this.adminApi.updateNdtService(item._id, { heroImageUrl: res.data.url }).subscribe({
          next: () => {
            this.toast.success('Service Image Updated', item.code);
            this.loadSection('ndt');
          },
          error: (err: { error?: { message?: string } }) =>
            this.toast.error('Update Failed', err.error?.message ?? 'Could not save image URL.'),
        });
      },
      error: (err: { error?: { message?: string } }) => {
        input.value = '';
        this.toast.error('Upload Failed', err.error?.message ?? 'Unsupported image or too large.');
      },
    });
  }

  protected removeNdtImage(item: NdtServiceItem): void {
    this.adminApi.updateNdtService(item._id, { heroImageUrl: '' }).subscribe({
      next: () => {
        this.toast.success('Image Removed', `${item.code} image deleted. Upload a new one anytime.`);
        this.loadSection('ndt');
      },
      error: (err: { error?: { message?: string } }) =>
        this.toast.error('Delete Failed', err.error?.message ?? 'Could not delete image.'),
    });
  }

  protected uploadServiceImage(srv: ServiceItem, event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.adminApi.uploadMediaDirect(file, 'SERVICE', srv.title).subscribe({
      next: (res) => {
        input.value = '';
        this.adminApi.updateService(srv._id, { heroImageUrl: res.data.url }).subscribe({
          next: () => {
            this.toast.success('Service Image Updated', srv.title);
            this.loadSection('services');
          },
          error: (err: { error?: { message?: string } }) =>
            this.toast.error('Update Failed', err.error?.message ?? 'Could not save image URL.'),
        });
      },
      error: (err: { error?: { message?: string } }) => {
        input.value = '';
        this.toast.error('Upload Failed', err.error?.message ?? 'Unsupported image or too large.');
      },
    });
  }

  protected removeServiceImage(srv: ServiceItem): void {
    this.adminApi.updateService(srv._id, { heroImageUrl: '' }).subscribe({
      next: () => {
        this.toast.success('Image Removed', `${srv.title} image deleted. Upload a new one anytime.`);
        this.loadSection('services');
      },
      error: (err: { error?: { message?: string } }) =>
        this.toast.error('Delete Failed', err.error?.message ?? 'Could not delete image.'),
    });
  }

  protected uploadClientLogo(client: ClientItem, event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.adminApi.uploadMediaDirect(file, 'CLIENT', client.name).subscribe({
      next: (res) => {
        input.value = '';
        this.adminApi.updateClient(client._id, { logoUrl: res.data.url }).subscribe({
          next: () => {
            this.toast.success('Client Logo Uploaded', client.name);
            this.loadSection('clients');
          },
          error: (err: { error?: { message?: string } }) =>
            this.toast.error('Update Failed', err.error?.message ?? 'Could not save client logo.'),
        });
      },
      error: (err: { error?: { message?: string } }) => {
        input.value = '';
        this.toast.error('Upload Failed', err.error?.message ?? 'Unsupported image or too large.');
      },
    });
  }

  protected removeClientLogo(client: ClientItem): void {
    this.adminApi.updateClient(client._id, { logoUrl: '' }).subscribe({
      next: () => {
        this.toast.success('Logo Removed', `${client.name} logo deleted. Upload a new one anytime.`);
        this.loadSection('clients');
      },
      error: (err: { error?: { message?: string } }) =>
        this.toast.error('Delete Failed', err.error?.message ?? 'Could not delete logo.'),
    });
  }

  protected toggleIndustryPublished(ind: IndustryItem): void {
    this.adminApi
      .updateIndustry(ind._id, { isPublished: !(ind.isPublished ?? true) })
      .subscribe(() => {
        this.toast.success('Updated', `${ind.name} visibility toggled`);
        this.loadSection('industries');
      });
  }

  protected openAddIndustryModal(): void {
    this.editingIndustryId.set(null);
    this.industryForm = createEmptyIndustryForm();
    this.industryModalOpen.set(true);
  }

  protected openEditIndustryModal(ind: IndustryItem): void {
    this.editingIndustryId.set(ind._id);
    this.industryForm = {
      name: ind.name,
      shortDescription: ind.shortDescription,
      overview: ind.overview,
      clarificationNote: ind.clarificationNote ?? '',
      inspectionRequirementsText: (ind.inspectionRequirements ?? []).join('\n'),
      verifiedCapabilitiesText: (ind.verifiedCapabilities ?? []).join('\n'),
      heroImageUrl: ind.heroImageUrl ?? '',
      displayOrder: ind.displayOrder ?? 0,
      isPublished: ind.isPublished ?? true,
    };
    this.industryModalOpen.set(true);
  }

  protected closeIndustryModal(): void {
    this.industryModalOpen.set(false);
    this.editingIndustryId.set(null);
  }

  protected uploadIndustryFormPhoto(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.industryUploading.set(true);
    this.adminApi
      .uploadMediaDirect(file, 'GENERAL', this.industryForm.name || file.name)
      .subscribe({
        next: (res) => {
          input.value = '';
          this.industryForm.heroImageUrl = res.data.url;
          this.industryUploading.set(false);
          this.toast.success('Image Uploaded', file.name);
        },
        error: (err: { error?: { message?: string } }) => {
          input.value = '';
          this.industryUploading.set(false);
          this.toast.error('Upload Failed', err.error?.message ?? 'Unsupported image or too large.');
        },
      });
  }

  protected uploadIndustryImage(ind: IndustryItem, event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.adminApi.uploadMediaDirect(file, 'GENERAL', ind.name).subscribe({
      next: (res) => {
        input.value = '';
        this.adminApi.updateIndustry(ind._id, { heroImageUrl: res.data.url }).subscribe({
          next: () => {
            this.toast.success('Industry Image Updated', ind.name);
            this.loadSection('industries');
          },
          error: (err: { error?: { message?: string } }) =>
            this.toast.error('Update Failed', err.error?.message ?? 'Could not save image URL.'),
        });
      },
      error: (err: { error?: { message?: string } }) => {
        input.value = '';
        this.toast.error('Upload Failed', err.error?.message ?? 'Unsupported image or too large.');
      },
    });
  }

  protected removeIndustryImage(ind: IndustryItem): void {
    this.adminApi.updateIndustry(ind._id, { heroImageUrl: '' }).subscribe({
      next: () => {
        this.toast.success('Image Removed', `${ind.name} image deleted. Upload a new one anytime.`);
        this.loadSection('industries');
      },
      error: (err: { error?: { message?: string } }) =>
        this.toast.error('Delete Failed', err.error?.message ?? 'Could not delete image.'),
    });
  }

  protected saveIndustry(): void {
    const name = this.industryForm.name.trim();
    const shortDescription = this.industryForm.shortDescription.trim();
    const overview = this.industryForm.overview.trim();
    if (!name || !shortDescription || !overview) {
      this.toast.error(
        'Validation Error',
        'Industry Name, Short Description, and Overview are required.',
      );
      return;
    }

    const payload: Partial<IndustryItem> = {
      name,
      shortDescription,
      overview,
      clarificationNote: this.industryForm.clarificationNote.trim() || undefined,
      inspectionRequirements: this.splitMultiValue(
        this.industryForm.inspectionRequirementsText,
        /\r?\n/,
      ),
      verifiedCapabilities: this.splitMultiValue(
        this.industryForm.verifiedCapabilitiesText,
        /\r?\n/,
      ),
      heroImageUrl: this.industryForm.heroImageUrl.trim() || undefined,
      displayOrder: Math.trunc(Number(this.industryForm.displayOrder) || 0),
      isPublished: this.industryForm.isPublished,
    };

    this.industrySaving.set(true);
    const id = this.editingIndustryId();
    const request$ = id
      ? this.adminApi.updateIndustry(id, payload)
      : this.adminApi.createIndustry(payload);

    request$.subscribe({
      next: () => {
        this.industrySaving.set(false);
        this.closeIndustryModal();
        this.toast.success(id ? 'Industry Updated' : 'Industry Added', name);
        this.loadSection('industries');
      },
      error: (err: { error?: { message?: string } }) => {
        this.industrySaving.set(false);
        this.toast.error('Save Failed', err.error?.message ?? 'Could not save industry.');
      },
    });
  }

  protected confirmDeleteIndustry(ind: IndustryItem): void {
    this.industryDeletingItem.set(ind);
  }

  protected deleteIndustry(): void {
    const ind = this.industryDeletingItem();
    if (!ind) return;
    this.adminApi.deleteIndustry(ind._id).subscribe({
      next: () => {
        this.industryDeletingItem.set(null);
        this.toast.success('Industry Removed', ind.name);
        this.loadSection('industries');
      },
      error: (err: { error?: { message?: string } }) => {
        this.industryDeletingItem.set(null);
        this.toast.error('Delete Failed', err.error?.message ?? 'Could not delete industry.');
      },
    });
  }
}
