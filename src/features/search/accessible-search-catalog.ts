import type { IconName } from '@/components/ui/icon';
import {
  accessibleNavSectionsForSearch,
  type NavMenuSection,
} from '@/components/layout/shell-nav-items';
import type { NavItem } from '@/constants/nav';

export type AccessibleSearchEntry = {
  href: string;
  label: string;
  icon: IconName;
  section: string;
  /** Lowercase blob used for matching (label, section, path tokens, aliases). */
  haystack: string;
};

/** Extra terms users type that may not appear in the nav label. */
const HREF_ALIASES: Record<string, readonly string[]> = {
  '/permission': ['permission', 'permissions', 'short leave', 'gate pass'],
  '/hr/permissions': ['permission', 'permissions', 'short leave'],
  '/gm/permissions': ['permission', 'permissions', 'short leave'],
  '/qms/submissions': ['submission', 'submissions', 'review', 'approve'],
  '/qms': ['qms', 'document register', 'documents'],
  '/qms/forms': [
    'qms forms',
    'audit report',
    'download form',
    'master register',
    'leave policy',
    'salary policy',
    'finance policy',
    'purchase policy',
    'daily sample processing report',
    'daily sample processing',
    'qc weekly audit report',
    'weekly audit report',
    'change control form',
    'change control',
  ],
  '/inventory/dna-samples': ['dna sample', 'dna samples', 'nanodrop', 'sample entry'],
  '/inventory/lots': ['lot', 'lots', 'qr lot', 'stock lot', 'item lab id'],
  '/inventory/master-mix': ['master mix', 'mastermix', 'freezer vials'],
  '/inventory/kits': ['kit', 'kits', 'kit status'],
  '/inventory/glassware': ['glassware', 'flask', 'glass'],
  '/inventory/pre-lots': ['prelot', 'pre-lot', 'pre lots'],
  '/inventory/user-added': ['added by user', 'user added', 'qr added'],
  '/inventory/distilled-water': ['distilled water', 'autoclave', 'ph', 'tds'],
  '/inventory/catalog': ['catalog', 'catalogue', 'materials'],
  '/inventory/plastic': ['plastic', 'consumables'],
  '/inventory/receive': ['receive', 'receiving', 'inbound'],
  '/inventory/alerts': ['alert', 'alerts', 'expiry'],
  '/inventory/scan': ['scan', 'qr', 'barcode'],
  '/inventory/authorizations': ['authorization', 'authorizations', 'access'],
  '/work/projects': ['project', 'projects', 'my project'],
  '/work/team-permissions': ['team permission', 'team request'],
  '/work/priorities/review': ['team priorities', 'priority review'],
  '/leave': ['leave', 'time off', 'vacation'],
  '/attendance': ['attendance', 'punch', 'check in'],
  '/hr/attendance': ['attendance report', 'published attendance'],
  '/payslips': ['payslip', 'payslips', 'salary'],
  '/shift-change': ['shift change', 'shift'],
  '/grievance': ['grievance', 'complaint'],
};

function pathTokens(href: string): string[] {
  return href
    .split('/')
    .filter(Boolean)
    .flatMap((segment) => segment.split('-'))
    .map((token) => token.toLowerCase());
}

function buildHaystack(item: NavItem, section: string): string {
  const aliases = HREF_ALIASES[item.href] ?? [];
  return [item.label, section, ...pathTokens(item.href), ...aliases].join(' ').toLowerCase();
}

function flattenSections(sections: readonly NavMenuSection[]): AccessibleSearchEntry[] {
  const seen = new Set<string>();
  const entries: AccessibleSearchEntry[] = [];

  for (const section of sections) {
    for (const group of section.groups) {
      const sectionLabel = group.label ? `${section.title} · ${group.label}` : section.title;
      for (const item of group.items) {
        if (seen.has(item.href)) continue;
        seen.add(item.href);
        entries.push({
          href: item.href,
          label: item.label,
          icon: item.icon,
          section: sectionLabel,
          haystack: buildHaystack(item, sectionLabel),
        });
      }
    }
  }

  return entries;
}

export function buildAccessibleSearchCatalog(input: {
  roles: readonly string[];
  myProjectItems?: readonly NavItem[];
  qmsItems?: readonly NavItem[];
  workItems?: readonly NavItem[];
}): AccessibleSearchEntry[] {
  return flattenSections(accessibleNavSectionsForSearch(input));
}

export function filterAccessibleSearchCatalog(
  entries: readonly AccessibleSearchEntry[],
  query: string,
): AccessibleSearchEntry[] {
  const normalized = query.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!normalized) return [...entries];

  const tokens = normalized.split(' ').filter(Boolean);
  return entries.filter((entry) => tokens.every((token) => entry.haystack.includes(token)));
}
