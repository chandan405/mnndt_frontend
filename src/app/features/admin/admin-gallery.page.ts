import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AdminApiService } from '../../core/services/admin-api.service';
import { ToastService } from '../../core/services/toast.service';
import { resolveMediaUrl } from '../../core/utils/media-url.util';
import { DataTableComponent } from '../../shared/components/data-table.component';
import { LoadingIndicatorComponent } from '../../shared/components/loading-indicator.component';
import { ModalComponent } from '../../shared/components/modal.component';
import { GalleryCategory, GalleryItem } from '../../shared/models/domain.models';

@Component({
  selector: 'malla-admin-gallery-page',
  standalone: true,
  imports: [FormsModule, DataTableComponent, ModalComponent, LoadingIndicatorComponent],
  templateUrl: './admin-gallery.page.html',
})
export class AdminGalleryPage implements OnInit {
  private readonly adminApi = inject(AdminApiService);
  private readonly toast = inject(ToastService);

  protected readonly loading = signal(true);
  protected readonly uploading = signal(false);
  protected readonly saving = signal(false);
  protected readonly items = signal<GalleryItem[]>([]);
  protected readonly modalOpen = signal(false);
  protected readonly editingId = signal<string | null>(null);

  protected form: {
    title: string;
    category: GalleryCategory;
    imageUrl: string;
    location: string;
    description: string;
    displayOrder: number;
    isPublished: boolean;
  } = {
    title: '',
    category: 'TRAINING',
    imageUrl: '',
    location: '',
    description: '',
    displayOrder: 0,
    isPublished: true,
  };

  ngOnInit(): void {
    this.loadItems();
  }

  protected loadItems(): void {
    this.loading.set(true);
    this.adminApi.getGallery().subscribe({
      next: (res) => {
        this.items.set(res.data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected resolveUrl(url: string): string {
    return resolveMediaUrl(url);
  }

  protected onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.uploading.set(true);
    this.adminApi.uploadMediaDirect(file, 'PROJECT', this.form.title || file.name).subscribe({
      next: (res) => {
        input.value = '';
        this.form.imageUrl = res.data.url;
        this.uploading.set(false);
        this.toast.success('Image Uploaded', file.name);
      },
      error: () => {
        input.value = '';
        this.uploading.set(false);
        this.toast.error('Upload Failed', 'Ensure image is JPG/PNG/WebP under 10MB.');
      },
    });
  }

  protected openAddModal(): void {
    this.editingId.set(null);
    this.form = {
      title: '',
      category: 'TRAINING',
      imageUrl: '',
      location: '',
      description: '',
      displayOrder: 0,
      isPublished: true,
    };
    this.modalOpen.set(true);
  }

  protected openEditModal(item: GalleryItem): void {
    this.editingId.set(item._id);
    this.form = {
      title: item.title,
      category: item.category,
      imageUrl: item.imageUrl,
      location: item.location ?? '',
      description: item.description ?? '',
      displayOrder: item.displayOrder ?? 0,
      isPublished: item.isPublished,
    };
    this.modalOpen.set(true);
  }

  protected closeModal(): void {
    this.modalOpen.set(false);
    this.editingId.set(null);
  }

  protected saveItem(): void {
    const title = this.form.title.trim();
    const imageUrl = this.form.imageUrl.trim();
    if (!title || !imageUrl) {
      this.toast.error('Missing Fields', 'Title and Image are required.');
      return;
    }

    const payload: Partial<GalleryItem> = {
      title,
      category: this.form.category,
      imageUrl,
      location: this.form.location.trim(),
      description: this.form.description.trim(),
      displayOrder: Math.trunc(Number(this.form.displayOrder) || 0),
      isPublished: this.form.isPublished,
    };

    this.saving.set(true);
    const id = this.editingId();
    const request$ = id
      ? this.adminApi.updateGalleryItem(id, payload)
      : this.adminApi.createGalleryItem(payload);

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.closeModal();
        this.toast.success(
          'Gallery Updated',
          id ? 'Gallery item changes saved.' : 'New photo added.',
        );
        this.loadItems();
      },
      error: (err: { error?: { message?: string } }) => {
        this.saving.set(false);
        this.toast.error('Save Failed', err.error?.message ?? 'Could not save gallery item.');
      },
    });
  }

  protected togglePublish(item: GalleryItem): void {
    this.adminApi
      .updateGalleryItem(item._id, { isPublished: !item.isPublished })
      .subscribe(() => {
        this.toast.success('Updated', item.title);
        this.loadItems();
      });
  }

  protected removeItem(item: GalleryItem): void {
    this.adminApi.deleteGalleryItem(item._id).subscribe(() => {
      this.toast.success('Deleted', item.title);
      this.loadItems();
    });
  }
}
