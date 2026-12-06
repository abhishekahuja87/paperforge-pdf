import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

export const LECTURE_COMPONENTS: Record<string, LazyExoticComponent<ComponentType>> = {
  lectureNotes: lazy(() => import('./LectureNotesMaker')),
};
