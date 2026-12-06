export type DisplaySourceKind = 'pdf' | 'docx' | 'pptx' | 'image';

export interface DisplaySlide {
  id: string;
  title: string;
  sourceName: string;
  sourceKind: DisplaySourceKind;
  pageNumber: number;
  imageDataUrl: string;
  durationSeconds: number | null;
  caption: string;
  included: boolean;
  /** Things that could not be drawn on this slide, in plain words (PowerPoint files only). */
  warnings?: string[];
}
