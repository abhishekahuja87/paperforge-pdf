import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

export const THENNOW_COMPONENTS: Record<string, LazyExoticComponent<ComponentType>> = {
  thenNow: lazy(() => import('./ThenNowMaker')),
};
