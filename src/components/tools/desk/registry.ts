import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

export const DESK_COMPONENTS: Record<string, LazyExoticComponent<ComponentType>> = {
  desk: lazy(() => import('./DeskPage')),
};
