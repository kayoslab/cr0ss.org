export interface NavLink {
  href: string;
  label: string;
}

export function isNavLinkActive(href: string, pathname: string): boolean {
  return href === '/'
    ? pathname === '/'
    : pathname === href || pathname.startsWith(`${href}/`);
}
