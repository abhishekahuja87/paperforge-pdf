/** How big the words, pictures and timer are on a big screen. Shared by every display tool so they all offer the same choices. */
import { isRecord, oneOf } from './read';

export type SizeId = 's' | 'm' | 'l' | 'xl';
export const SIZE_IDS: SizeId[] = ['s', 'm', 'l', 'xl'];
export const SIZE_LABEL: Record<SizeId, string> = { s: 'Small', m: 'Medium', l: 'Large', xl: 'Extra large' };

export interface ScreenSizes { text: SizeId; picture: SizeId; timer: SizeId }
export const MEDIUM_SIZES: ScreenSizes = { text: 'm', picture: 'm', timer: 'm' };

/** Multiplies the words and the timer. Medium is the size the screens had before the choice existed. */
export const SIZE_FACTOR: Record<SizeId, number> = { s: 0.75, m: 1, l: 1.25, xl: 1.5 };
/** The tallest a picture may be, as a share of the screen height (vh). */
export const PICTURE_VH: Record<SizeId, number> = { s: 24, m: 34, l: 46, xl: 58 };

export const readSizes = (value: unknown, fallback: ScreenSizes = MEDIUM_SIZES): ScreenSizes => (isRecord(value)
  ? { text: oneOf(value.text, SIZE_IDS, fallback.text), picture: oneOf(value.picture, SIZE_IDS, fallback.picture), timer: oneOf(value.timer, SIZE_IDS, fallback.timer) }
  : fallback);

/** A CSS font size that grows with the screen width, between a smallest and largest size in rem, scaled by the chosen size. */
export const fluid = (min: number, vw: number, max: number, factor: number): string => `clamp(${(min * factor).toFixed(2)}rem, ${(vw * factor).toFixed(2)}vw, ${(max * factor).toFixed(2)}rem)`;

/** Read one saved size, for screens that only offer the Words size. */
export const readSize = (value: unknown, fallback: SizeId = 'm'): SizeId => (SIZE_IDS.includes(value as SizeId) ? (value as SizeId) : fallback);
