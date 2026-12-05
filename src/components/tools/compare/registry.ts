import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

export const COMPARE_COMPONENTS: Record<string, LazyExoticComponent<ComponentType>> = {
  productCompare: lazy(() => import('./ProductCompareMaker')),
};
