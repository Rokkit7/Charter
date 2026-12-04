import type { Taxonomy } from '../domain/taxonomy.ts';
import { lanLiu } from './taxonomies/lan-liu.ts';
import { lo } from './taxonomies/lo.ts';

export type { TaxonomyId, Pitfall, Taxonomy } from '../domain/taxonomy.ts';
export const taxonomies: Taxonomy[] = [lanLiu, lo];
