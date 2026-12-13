import type { Sheet, Item } from './geometry';
import type { Logo } from './image';
import { r3 } from './util';

/** Your own name and logo, printed small at the top of every page of a printable sheet. */
export interface Brand { name: string; logo: Logo | null }

export const NO_BRAND: Brand = { name: '', logo: null };
export const BRAND_KEY = 'mdu_saved_brand_v1';
/** Height in mm that the header needs above or below the content. */
export const BRAND_BAND_MM = 10;

/** Accepts anything read from storage and returns a safe Brand, or null when it is not one. */
export function readBrand(value: unknown): Brand | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const v = value as Record<string, unknown>;
  const name = typeof v.name === 'string' ? v.name.slice(0, 60) : '';
  const l = v.logo as Record<string, unknown> | null | undefined;
  const logo = l && typeof l.src === 'string' && l.src.startsWith('data:image/') && typeof l.ratio === 'number' && l.ratio > 0 && Number.isFinite(l.ratio) ? { src: l.src, ratio: l.ratio } : null;
  return { name, logo };
}

export const hasBrand = (brand: Brand): boolean => Boolean(brand.name.trim() || brand.logo);

/**
 * Adds the name and logo to every page, in the top margin when it is at least 10 mm tall, otherwise along the bottom edge.
 * Returns the pages unchanged when there is no name or logo, or when neither margin has room (`fits` says which).
 */
export function applyBrand(pages: Sheet[], brand: Brand, color = '#555555'): Sheet[] {
  const name = brand.name.trim().slice(0, 60);
  if (!name && !brand.logo) return pages;
  return pages.map((page) => {
    const top = page.area.y;
    const bottom = page.height - page.area.y - page.area.h;
    const atTop = top >= BRAND_BAND_MM;
    if (!atTop && bottom < BRAND_BAND_MM) return page;
    const band = atTop ? 0 : page.height - BRAND_BAND_MM;
    const midY = band + BRAND_BAND_MM / 2;
    const items: Item[] = [];
    let x = page.area.x;
    if (brand.logo) {
      const h = 6.5;
      const w = Math.min(28, h * brand.logo.ratio);
      items.push({ t: 'image', x: r3(x), y: r3(midY - h / 2), w: r3(w), h: r3(w / brand.logo.ratio), src: brand.logo.src });
      x += w + 2.5;
    }
    if (name) items.push({ t: 'text', x: r3(x), y: r3(midY + 1.2), size: 8.5, text: name, c: color, bold: true, anchor: 'start' });
    return { ...page, fixed: [...page.fixed, ...items] };
  });
}

/** True when the header has room on these pages (the top or bottom margin is at least 10 mm). */
export function brandFits(pages: Sheet[]): boolean {
  return pages.every((page) => page.area.y >= BRAND_BAND_MM || page.height - page.area.y - page.area.h >= BRAND_BAND_MM);
}

/** Extra room for a binding edge: 12 mm on the left of a portrait page and on the top of a landscape one. */
export function bindingInset(binding: boolean | undefined, landscape: boolean, mm = 12): { left: number; top: number } {
  if (!binding) return { left: 0, top: 0 };
  return landscape ? { left: 0, top: mm } : { left: mm, top: 0 };
}
