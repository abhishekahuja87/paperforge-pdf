import type { FontId } from '../paper/geometry';

/** Colour themes: the picture lines and the border use `ink`; the greeting to trace uses `tint`. */
export type ThemeId = 'grey' | 'pink' | 'blue' | 'green' | 'orange' | 'purple';
export const THEMES: Record<ThemeId, { label: string; ink: string; tint: string; swatch: string }> = {
  grey: { label: 'Grey', ink: '#737373', tint: '#c7c7c7', swatch: '#9a9a9a' },
  pink: { label: 'Pink', ink: '#c9708e', tint: '#efbdd0', swatch: '#e58bab' },
  blue: { label: 'Blue', ink: '#5b88c4', tint: '#b9d0ec', swatch: '#6f9fdc' },
  green: { label: 'Green', ink: '#56a073', tint: '#b8dfc6', swatch: '#6dbb8a' },
  orange: { label: 'Orange', ink: '#d68a3c', tint: '#f2d2a8', swatch: '#f0a04b' },
  purple: { label: 'Purple', ink: '#8f6bbd', tint: '#d5c5ea', swatch: '#a883d6' },
};

/** Letter styles for the greeting. Hindi script cannot be printed, so these are all Latin typefaces. */
export type LetterId = 'rounded' | 'elegant' | 'hand' | 'serif' | 'plain';
export const LETTERS: Record<LetterId, { label: string; font: FontId }> = {
  rounded: { label: 'Round', font: 'rounded' },
  elegant: { label: 'Fancy', font: 'elegant' },
  hand: { label: 'Handwriting', font: 'hand' },
  serif: { label: 'Book', font: 'serif' },
  plain: { label: 'Plain', font: 'sans' },
};

export interface Look { theme: ThemeId; letters: LetterId }
export const DEFAULT_LOOK: Look = { theme: 'grey', letters: 'rounded' };

/** How the cover is arranged. */
export type Design = 'classic' | 'banner' | 'corners' | 'big';
export const DESIGNS: { id: Design; label: string }[] = [
  { id: 'classic', label: 'Picture and words' }, { id: 'banner', label: 'Banner on top' }, { id: 'corners', label: 'Corner pictures' }, { id: 'big', label: 'Big picture' },
];
