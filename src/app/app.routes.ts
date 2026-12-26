import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth/auth.guards';
import { AppLayoutComponent } from './layout/app-layout.component';
import { AuthLayoutComponent } from './layout/auth-layout.component';

export const routes: Routes = [
  {
    path: 'auth',
    component: AuthLayoutComponent,
    canActivate: [guestGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'login' },
      {
        path: 'login',
        title: 'Log in · Tracking',
        loadComponent: () => import('./auth/login/login.component').then((m) => m.LoginComponent),
      },
    ],
  },
  {
    path: '',
    component: AppLayoutComponent,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'map' },
      {
        path: 'map',
        title: 'Map · Tracking',
        loadComponent: () =>
          import('./features/map/map-page.component').then((m) => m.MapPageComponent),
      },
      {
        path: 'alerts',
        title: 'Alerts · Tracking',
        loadComponent: () =>
          import('./features/alerts/alert-list/alert-list.component').then(
            (m) => m.AlertListComponent,
          ),
      },
      {
        path: 'trolleys',
        title: 'Trolleys · Tracking',
        loadComponent: () =>
          import('./features/trolleys/trolley-list/trolley-list.component').then(
            (m) => m.TrolleyListComponent,
          ),
      },
      {
        path: 'zones',
        title: 'Zones · Tracking',
        loadComponent: () =>
          import('./features/zones/zone-list/zone-list.component').then((m) => m.ZoneListComponent),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
