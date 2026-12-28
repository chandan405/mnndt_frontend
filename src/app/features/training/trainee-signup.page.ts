import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { SeoService } from '../../core/services/seo.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'malla-trainee-signup-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './trainee-signup.page.html',
})
export class TraineeSignupPage implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly seo = inject(SeoService);
  private readonly toast = inject(ToastService);

  protected readonly submitting = signal(false);
  protected readonly submitted = signal(false);
  protected readonly showPassword = signal(false);
  protected readonly showConfirmPassword = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly firstName = signal('');
  protected readonly lastName = signal('');
  protected readonly email = signal('');
  protected readonly phone = signal('');
  protected readonly highestQualification = signal('');
  protected readonly companyOrOrganization = signal('');
  protected readonly ndtExperienceYears = signal(0);
  protected readonly city = signal('');
  protected readonly state = signal('');
  protected readonly address = signal('');
  protected readonly password = signal('');
  protected readonly confirmPassword = signal('');

  protected readonly passwordChecks = computed(() => {
    const val = this.password();
    return {
      minLength: val.length >= 10,
      uppercase: /[A-Z]/.test(val),
      lowercase: /[a-z]/.test(val),
      number: /\d/.test(val),
      special: /[^A-Za-z\d]/.test(val),
    };
  });

  protected readonly passwordStrong = computed(() => {
    const c = this.passwordChecks();
    return c.minLength && c.uppercase && c.lowercase && c.number && c.special;
  });

  protected readonly passwordsMatch = computed(
    () => this.confirmPassword().length > 0 && this.password() === this.confirmPassword(),
  );

  ngOnInit(): void {
    this.seo.update({
      title: 'Trainee Sign Up | Malla NDT Pvt. Ltd.',
      description: 'Create your Malla NDT trainee profile to enroll in NDT courses and download certificates.',
      canonicalPath: '/training/signup',
    });

    if (this.authService.isAuthenticated()) {
      void this.router.navigate([
        this.authService.isTrainee() ? '/training/profile' : '/admin/dashboard',
      ]);
    }
  }

  protected fieldErrors(): Record<string, string> {
    const errors: Record<string, string> = {};
    if (!this.firstName().trim()) errors['firstName'] = 'First name is required.';
    if (!this.lastName().trim()) errors['lastName'] = 'Last name is required.';

    const emailVal = this.email().trim();
    if (!emailVal) {
      errors['email'] = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
      errors['email'] = 'Enter a valid email address.';
    }

    const phoneVal = this.phone().trim();
    if (!phoneVal) {
      errors['phone'] = 'Phone number is required.';
    } else if (!/^[+\d\s()-]{7,25}$/.test(phoneVal)) {
      errors['phone'] = 'Enter a valid phone number.';
    }

    if (!this.password()) {
      errors['password'] = 'Password is required.';
    } else if (!this.passwordStrong()) {
      errors['password'] =
        'Password must be 10+ chars with uppercase, lowercase, number, and special character.';
    }

    if (!this.confirmPassword()) {
      errors['confirmPassword'] = 'Please confirm your password.';
    } else if (!this.passwordsMatch()) {
      errors['confirmPassword'] = 'Passwords do not match.';
    }

    return errors;
  }

  protected onSubmit(): void {
    this.submitted.set(true);
    this.errorMessage.set(null);

    const errors = this.fieldErrors();
    if (Object.keys(errors).length > 0) {
      this.errorMessage.set(Object.values(errors)[0]);
      return;
    }

    this.submitting.set(true);
    this.authService
      .traineeSignup({
        firstName: this.firstName().trim(),
        lastName: this.lastName().trim(),
        email: this.email().trim().toLowerCase(),
        phone: this.phone().trim(),
        password: this.password(),
        highestQualification: this.highestQualification().trim() || undefined,
        companyOrOrganization: this.companyOrOrganization().trim() || undefined,
        ndtExperienceYears: Math.max(0, Math.trunc(Number(this.ndtExperienceYears()) || 0)),
        city: this.city().trim() || undefined,
        state: this.state().trim() || undefined,
        address: this.address().trim() || undefined,
      })
      .subscribe({
        next: () => {
          this.submitting.set(false);
          this.toast.success('Profile Created', 'Welcome to the Malla NDT Trainee Portal.');
          void this.router.navigate(['/training/profile']);
        },
        error: (err: { error?: { message?: string } }) => {
          this.submitting.set(false);
          const msg = err.error?.message ?? 'Could not create trainee profile.';
          this.errorMessage.set(msg);
          this.toast.error('Sign Up Failed', msg);
        },
      });
  }
}
