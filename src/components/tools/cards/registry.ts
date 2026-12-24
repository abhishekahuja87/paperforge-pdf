import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

export const CARDS_COMPONENTS: Record<string, LazyExoticComponent<ComponentType>> = {
  kidsCardMaker: lazy(() => import('./CardMakerPage')),
  kidsEnvelopeMaker: lazy(() => import('./EnvelopeMakerPage')),
  kidsPopUpCard: lazy(() => import('./PopUpCardPage')),
  kidsColouringCard: lazy(() => import('./ColouringCardPage')),
};
