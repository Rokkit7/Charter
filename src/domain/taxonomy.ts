export type TaxonomyId = string;
export type Pitfall = { id: string; label: string; category: string };
export type Taxonomy = {
    id: TaxonomyId;
    name: string;
    version: string;
    entries: Pitfall[];
};
export const defaultTaxonomyId = 'lan-liu';
