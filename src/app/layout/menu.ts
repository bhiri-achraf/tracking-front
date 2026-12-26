import { IconName } from '../shared/icon/icon.component';

// One link of the sidebar
export interface MenuLink {
  label: string;
  icon: IconName;
  path: string;
}

export interface MenuSection {
  title: string;
  items: MenuLink[];
}

export const MENU: MenuSection[] = [
  {
    title: 'Live',
    items: [
      { label: 'Map', icon: 'map-pin', path: '/map' },
      { label: 'Alerts', icon: 'alert', path: '/alerts' },
    ],
  },
  {
    title: 'Manage',
    items: [
      { label: 'Trolleys', icon: 'truck', path: '/trolleys' },
      { label: 'Zones', icon: 'layers', path: '/zones' },
    ],
  },
];
