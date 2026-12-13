import type { Dispatch, SetStateAction } from 'react';
import { usePersisted } from '../../../lib/screens/usePersisted';
import { BRAND_KEY, NO_BRAND, readBrand, type Brand } from '../../../lib/paper/brand';

/** The name and logo for the top of printable sheets, kept in this browser and shared by every printable tool. */
export const useBrand = (): [Brand, Dispatch<SetStateAction<Brand>>, () => void] => {
  const [brand, setBrand] = usePersisted<Brand>(BRAND_KEY, NO_BRAND, readBrand);
  return [brand, setBrand, () => setBrand(NO_BRAND)];
};
