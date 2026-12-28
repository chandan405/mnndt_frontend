import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, map, Observable, of, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiSuccessResponse } from '../../shared/models/api-response.model';
import { TraineeProfileItem } from '../../shared/models/domain.models';

export interface AuthUser {
  userId: string;
  email: string;
  firstName: string;
  lastName: string;
  roles: string[];
  permissions: string[];
  userType: string;
}

interface LoginPayload {
  accessToken: string;
  refreshToken: string;
  expiresIn: string;
  user: AuthUser;
}

const ACCESS_TOKEN_KEY = 'malla_ndt_access_token';
const REFRESH_TOKEN_KEY = 'malla_ndt_refresh_token';
const USER_KEY = 'malla_ndt_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly baseUrl = `${environment.apiBaseUrl}/auth`;

  private readonly _accessToken = signal<string | null>(this.readStorage(ACCESS_TOKEN_KEY));
  private readonly _user = signal<AuthUser | null>(this.readUserStorage());

  readonly accessToken = this._accessToken.asReadonly();
  readonly user = this._user.asReadonly();
  readonly isAuthenticated = computed(() => Boolean(this._accessToken() && this._user()));
  readonly isSuperAdmin = computed(() => this._user()?.roles.includes('SUPER_ADMIN') ?? false);
  readonly isTrainee = computed(() => this._user()?.userType === 'TRAINEE');
  readonly isStaff = computed(() => Boolean(this._user() && this._user()?.userType !== 'TRAINEE'));
  readonly isAdminOrSuperAdmin = computed(() => {
    const roles = this._user()?.roles ?? [];
    return roles.includes('SUPER_ADMIN') || roles.includes('ADMIN');
  });

  login(email: string, password: string): Observable<AuthUser> {
    return this.http
      .post<ApiSuccessResponse<LoginPayload>>(
        `${this.baseUrl}/login`,
        { email, password },
        { withCredentials: true },
      )
      .pipe(
        tap((res) => this.persistSession(res.data)),
        map((res) => res.data.user),
      );
  }

  traineeSignup(payload: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    password: string;
    highestQualification?: string;
    companyOrOrganization?: string;
    ndtExperienceYears?: number;
    city?: string;
    state?: string;
    address?: string;
  }): Observable<AuthUser> {
    return this.http
      .post<ApiSuccessResponse<LoginPayload>>(`${this.baseUrl}/trainee/signup`, payload, {
        withCredentials: true,
      })
      .pipe(
        tap((res) => this.persistSession(res.data)),
        map((res) => res.data.user),
      );
  }

  traineeLogin(email: string, password: string): Observable<AuthUser> {
    return this.http
      .post<ApiSuccessResponse<LoginPayload>>(
        `${this.baseUrl}/trainee/login`,
        { email, password },
        { withCredentials: true },
      )
      .pipe(
        tap((res) => this.persistSession(res.data)),
        map((res) => res.data.user),
      );
  }

  getTraineeProfile(): Observable<ApiSuccessResponse<TraineeProfileItem>> {
    return this.http.get<ApiSuccessResponse<TraineeProfileItem>>(`${this.baseUrl}/trainee/profile`);
  }

  updateTraineeProfile(
    payload: Partial<TraineeProfileItem>,
  ): Observable<ApiSuccessResponse<TraineeProfileItem>> {
    return this.http
      .patch<ApiSuccessResponse<TraineeProfileItem>>(`${this.baseUrl}/trainee/profile`, payload)
      .pipe(
        tap((res) => {
          const current = this._user();
          if (current && res.data) {
            const updated: AuthUser = {
              ...current,
              firstName: res.data.firstName,
              lastName: res.data.lastName,
            };
            this._user.set(updated);
            if (isPlatformBrowser(this.platformId)) {
              sessionStorage.setItem(USER_KEY, JSON.stringify(updated));
            }
          }
        }),
      );
  }

  refreshToken(): Observable<string | null> {
    const storedRefresh = this.readStorage(REFRESH_TOKEN_KEY);
    return this.http
      .post<ApiSuccessResponse<LoginPayload>>(
        `${this.baseUrl}/refresh`,
        storedRefresh ? { refreshToken: storedRefresh } : {},
        { withCredentials: true },
      )
      .pipe(
        tap((res) => this.persistSession(res.data)),
        map((res) => res.data.accessToken),
        catchError((err) => {
          this.clearSession();
          return throwError(() => err);
        }),
      );
  }

  logout(redirectTo?: string): Observable<void> {
    const targetRoute = redirectTo ?? (this.isTrainee() ? '/training/login' : '/admin/login');
    const storedRefresh = this.readStorage(REFRESH_TOKEN_KEY);
    return this.http
      .post<ApiSuccessResponse<null>>(
        `${this.baseUrl}/logout`,
        storedRefresh ? { refreshToken: storedRefresh } : {},
        { withCredentials: true },
      )
      .pipe(
        catchError(() => of(null)),
        tap(() => {
          this.clearSession();
          void this.router.navigate([targetRoute]);
        }),
        map(() => undefined),
      );
  }

  forgotPassword(email: string): Observable<ApiSuccessResponse<null>> {
    return this.http.post<ApiSuccessResponse<null>>(`${this.baseUrl}/forgot-password`, { email });
  }

  syncProfile(): Observable<AuthUser> {
    return this.http.get<ApiSuccessResponse<AuthUser>>(`${this.baseUrl}/me`).pipe(
      tap((res) => {
        this._user.set(res.data);
        if (isPlatformBrowser(this.platformId)) {
          sessionStorage.setItem(USER_KEY, JSON.stringify(res.data));
        }
      }),
      map((res) => res.data),
    );
  }

  hasPermission(permission: string): boolean {
    const current = this._user();
    if (!current) return false;
    if (current.roles.includes('SUPER_ADMIN') || current.permissions.includes('*')) {
      return true;
    }
    return current.permissions.includes(permission);
  }

  hasAnyPermission(permissions: string[]): boolean {
    if (!permissions || permissions.length === 0) return true;
    return permissions.some((p) => this.hasPermission(p));
  }

  clearSession(): void {
    this._accessToken.set(null);
    this._user.set(null);
    if (isPlatformBrowser(this.platformId)) {
      sessionStorage.removeItem(ACCESS_TOKEN_KEY);
      sessionStorage.removeItem(REFRESH_TOKEN_KEY);
      sessionStorage.removeItem(USER_KEY);
    }
  }

  private persistSession(payload: LoginPayload): void {
    this._accessToken.set(payload.accessToken);
    this._user.set(payload.user);
    if (isPlatformBrowser(this.platformId)) {
      sessionStorage.setItem(ACCESS_TOKEN_KEY, payload.accessToken);
      if (payload.refreshToken) {
        sessionStorage.setItem(REFRESH_TOKEN_KEY, payload.refreshToken);
      }
      sessionStorage.setItem(USER_KEY, JSON.stringify(payload.user));
    }
  }

  private readStorage(key: string): string | null {
    if (!isPlatformBrowser(this.platformId)) return null;
    return sessionStorage.getItem(key);
  }

  private readUserStorage(): AuthUser | null {
    const raw = this.readStorage(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as AuthUser;
    } catch {
      return null;
    }
  }
}
