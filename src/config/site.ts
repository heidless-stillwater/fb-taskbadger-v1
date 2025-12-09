import type { LucideIcon } from 'lucide-react';
import { Home, Repeat, FolderCog, Info, UserCircle, Shield, Mail, ClipboardList, Ruler } from 'lucide-react';

export type NavItem = {
  title: string;
  href: string;
  icon: LucideIcon;
  label: string;
  subItems?: NavItem[];
};

export const navItems: NavItem[] = [
  {
    title: 'Home',
    href: '/',
    icon: Home,
    label: 'Home',
  },
  {
    title: 'Convert',
    href: '/convert',
    icon: Repeat,
    label: 'Convert',
  },
  {
    title: 'File Manager',
    href: '/filemgr',
    icon: FolderCog,
    label: 'Files',
  },
  {
    title: 'Unit Mgr',
    href: '/unitmgr',
    icon: Ruler,
    label: 'Units',
  },
  {
    title: 'About',
    href: '/about',
    icon: Info,
    label: 'About',
  },
  {
    title: 'Admin',
    href: '/admin',
    icon: Shield,
    label: 'Admin',
    subItems: [
        {
            title: 'Contact',
            href: '/contact',
            icon: Mail,
            label: 'Contact'
        },
        {
            title: 'Tasks',
            href: '/todo',
            icon: ClipboardList,
            label: 'Tasks'
        }
    ]
  },
];
