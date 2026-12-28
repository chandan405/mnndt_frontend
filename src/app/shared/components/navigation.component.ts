import { Component, input, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

export interface NavItem {
  label: string;
  route: string;
  children?: Array<{ label: string; route: string }>;
}

export const PUBLIC_NAV_ITEMS: NavItem[] = [
  { label: 'Home', route: '/' },
  {
    label: 'About',
    route: '/about/company-profile',
    children: [
      { label: 'Company Profile', route: '/about/company-profile' },
      { label: 'Our Vision', route: '/about/vision-mission' },
      { label: 'Leadership', route: '/about/leadership' },
      { label: 'Quality Policy', route: '/about/quality-policy' },
      { label: 'Safety Commitment', route: '/about/safety-commitment' },
    ],
  },
  {
    label: 'Services',
    route: '/services/conventional-ndt',
    children: [
      { label: 'Conventional NDT', route: '/services/conventional-ndt' },
      { label: 'Advanced NDT', route: '/services/advanced-ndt' },
      { label: 'Civil NDT', route: '/services/civil-ndt' },
      { label: 'Condition Monitoring', route: '/services/condition-monitoring' },
      { label: 'Consultancy', route: '/services/consultancy' },
      { label: 'Third Party Inspection', route: '/services/third-party-inspection' },
      { label: 'Man Power Supply (Qualified and Trained Professionals)', route: '/services/man-power-supply' },
      { label: 'Others', route: '/services/others' },
    ],
  },
  { label: 'Industries', route: '/industries' },
  {
    label: 'Training',
    route: '/training',
    children: [
      { label: 'Training Overview', route: '/training' },
      { label: 'NDT Courses', route: '/training/courses' },
      { label: 'Candidate Registration', route: '/training/registration' },
      { label: 'Profile / Login', route: '/training/profile' },
    ],
  },
  { label: 'Gallery', route: '/gallery' },
  { label: 'Clients', route: '/clients' },
  { label: 'Contact', route: '/contact' },
];

@Component({
  selector: 'malla-navigation',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './navigation.component.html',
})
export class NavigationComponent {
  readonly items = input<NavItem[]>(PUBLIC_NAV_ITEMS);
  protected readonly openMenu = signal<string | null>(null);
}
