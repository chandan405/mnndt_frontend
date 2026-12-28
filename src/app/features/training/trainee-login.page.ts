import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/auth/auth.service';
import { SeoService } from '../../core/services/seo.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'malla-trainee-login-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './trainee-login.page.html',
})
export class TraineeLoginPage implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly seo = inject(SeoService);
  private readonly toast = inject(ToastService);

  protected readonly loading = signal(false);
  protected readonly showPassword = signal(false);
  protected readonly forgotMode = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly showDemoHint = !environment.production;

  protected readonly loginForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  protected readonly forgotForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  ngOnInit(): void {
    this.seo.update({
      title: 'Login | Malla NDT Pvt. Ltd.',
      description: 'Sign in to your Malla NDT account to track training courses and download certificates.',
      canonicalPath: '/training/login',
    });

    if (this.authService.isAuthenticated()) {
      void this.router.navigate([
        this.authService.isTrainee() ? '/training/profile' : '/admin/dashboard',
      ]);
    }
  }

  protected onLogin(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);
    const { email, password } = this.loginForm.getRawValue();

    this.authService.traineeLogin(email, password).subscribe({
      next: () => {
        this.loading.set(false);
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') || '/training/profile';
        void this.router.navigateByUrl(returnUrl);
      },
      error: (err: { error?: { message?: string } }) => {
        this.loading.set(false);
        this.errorMessage.set(err.error?.message ?? 'Invalid email or password.');
      },
    });
  }

  protected fillDemoTrainee(email: string): void {
    this.loginForm.patchValue({ email, password: 'Trainee@2026!' });
  }

  protected onForgot(): void {
    if (this.forgotForm.invalid) {
      this.forgotForm.markAllAsTouched();
      return;
    }
    this.authService.forgotPassword(this.forgotForm.controls.email.value).subscribe({
      next: () => {
        this.toast.success('Reset Instructions Sent', 'Check your inbox if the account exists.');
        this.forgotMode.set(false);
      },
      error: () => {
        this.toast.error('Request Failed', 'Unable to process password reset right now.');
      },
    });
  }
}
