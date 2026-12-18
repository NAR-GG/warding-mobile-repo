import type { Product } from '../config/options';

export type DraftTexts = { headline: string; date?: string; note?: string };

export type DraftRequest = {
  style: string;
  product: Product;
  texts: DraftTexts;
  photo: string;
};

export type DraftResult = {
  id: string;
  image: string;
  revisions: number;
  maxRevisions: number;
};
