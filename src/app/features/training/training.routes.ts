import { Routes } from '@angular/router';
import { traineeGuard } from '../../core/guards/auth.guard';
import { TraineeLoginPage } from './trainee-login.page';
import { TraineeProfilePage } from './trainee-profile.page';
import { TrainingCourseDetailPage } from './training-course-detail.page';
import { TrainingCoursesPage } from './training-courses.page';
import { TrainingOverviewPage } from './training-overview.page';
import { TrainingRegistrationPage } from './training-registration.page';

export const TRAINING_ROUTES: Routes = [
  { path: '', component: TrainingOverviewPage },
  { path: 'courses', component: TrainingCoursesPage },
  { path: 'course/:slug', component: TrainingCourseDetailPage },
  { path: 'registration', component: TrainingRegistrationPage },
  { path: 'login', component: TraineeLoginPage },
  { path: 'signup', redirectTo: 'login', pathMatch: 'full' },
  { path: 'profile', canActivate: [traineeGuard], component: TraineeProfilePage },
];
