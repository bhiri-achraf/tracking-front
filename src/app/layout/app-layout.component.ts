import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../core/auth/auth.service';
import { OpenAlertsService } from '../features/alerts/open-alerts.service';
import { IconComponent } from '../shared/icon/icon.component';
import { MENU } from './menu';

type OpenMenu = 'user-top' | 'user-side' | null;

const COLLAPSED_KEY = 'tracking.sidebar.collapsed';
const DESKTOP_QUERY = '(min-width: 64rem)'; // Tailwind `lg`

@Component({
  selector: 'app-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, NgTemplateOutlet, IconComponent],
  templateUrl: './app-layout.component.html',
  styleUrl: './app-layout.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'closeAll()',
  },
})
export class AppLayoutComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  private readonly openAlerts = inject(OpenAlertsService);

  protected readonly menu = MENU;
  // the red number next to "Alerts"
  protected readonly alertCount = this.openAlerts.count;

  // desktop: icon-only rail, remembered between visits
  protected readonly collapsed = signal(readCollapsed());
  // mobile: the sidebar slides in over the page
  protected readonly mobileOpen = signal(false);
  protected readonly openMenu = signal<OpenMenu>(null);

  protected readonly email = this.auth.email;
  protected readonly readOnly = this.auth.readOnly;
  protected readonly roleLabel = computed(
    () =>
      ({ ADMIN: 'Administrator', OPERATOR: 'Operator', VIEWER: 'Viewer' })[
        this.auth.role() ?? 'VIEWER'
      ],
  );
  // jane.doe@site.com -> JD
  protected readonly initials = computed(() =>
    this.email()
      .split('@')[0]
      .split(/[\s._-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join(''),
  );

  constructor() {
    this.openAlerts.watch().pipe(takeUntilDestroyed()).subscribe();

    effect(() => {
      try {
        localStorage.setItem(COLLAPSED_KEY, String(this.collapsed()));
      } catch {
        // storage blocked (private mode): just not remembered
      }
    });

    // navigating closes the drawer and the dropdowns
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.closeAll());
  }

  protected toggleSidebar(): void {
    if (isDesktop()) {
      this.collapsed.update((value) => !value);
    } else {
      this.mobileOpen.update((value) => !value);
    }
  }

  protected toggleMenu(menu: Exclude<OpenMenu, null>): void {
    this.openMenu.update((current) => (current === menu ? null : menu));
  }

  protected closeAll(): void {
    this.openMenu.set(null);
    this.mobileOpen.set(false);
  }

  // a click outside any [data-menu] closes the open dropdown
  protected onDocumentClick(event: MouseEvent): void {
    const target = event.target as Element | null;
    if (!target?.closest('[data-menu]')) {
      this.openMenu.set(null);
    }
  }

  protected logout(): void {
    this.auth.logout();
    this.router.navigate(['/auth/login']);
  }
}

function isDesktop(): boolean {
  return window.matchMedia(DESKTOP_QUERY).matches;
}

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(COLLAPSED_KEY) === 'true';
  } catch {
    return false;
  }
}
