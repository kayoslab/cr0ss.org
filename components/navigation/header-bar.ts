/**
 * Geometry shared by the site header and the mobile menu's top bar. The menu
 * covers the header, so any difference in padding, height or button offset
 * shows as the logo and the menu/close button jumping on open and close.
 */

/** The bar's row: fixed height, centred items, the header's side padding. */
export const HEADER_ROW =
  'flex h-16 items-center justify-between gap-4 px-5 sm:px-6 lg:px-8';

/** Bottom rule of the bar, on a wrapper so it doesn't eat into h-16. */
export const HEADER_RULE = 'border-rule/80 border-b';

/** Right-hand group: theme toggle, then the menu or close button. */
export const HEADER_ACTIONS =
  'flex flex-1 items-center justify-end gap-1 sm:gap-2';

export const BRAND_LINK =
  'text-ink inline-flex min-h-11 items-center text-sm font-semibold tracking-tight transition-opacity hover:opacity-70';

/**
 * 44px touch target pulled out by -m-2, so the 20px icon lines up with the
 * row's padding edge rather than sitting 12px inside it.
 */
export const HEADER_ICON_BUTTON =
  'text-ink-muted hover:bg-surface hover:text-ink -m-2 inline-flex size-11 items-center justify-center rounded-full transition-colors';
