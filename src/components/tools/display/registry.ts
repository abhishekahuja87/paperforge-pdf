import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

const hub = lazy(() => import('./DisplayHub'));
/** One component for the four display tools; it reads the address (config/displayTools.ts). */
export const DISPLAY_COMPONENTS: Record<string, LazyExoticComponent<ComponentType>> = { displayTv: hub, displayTimer: hub, displayGames: hub, displayScores: hub };
