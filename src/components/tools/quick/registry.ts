import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

export const QUICK_COMPONENTS: Record<string, LazyExoticComponent<ComponentType>> = {
  quickPhotoColouring: lazy(() => import('./PhotoColouring')),
  quickStatusSplit: lazy(() => import('./StatusSplitter')),
  quickFolderOrganiser: lazy(() => import('./FolderOrganiser')),
  quickHandwriting: lazy(() => import('./HandwritingPages')),
};
