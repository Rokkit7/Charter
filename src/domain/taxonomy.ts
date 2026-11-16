export type TaxonomyId = string;
export type Pitfall = { id: string; label: string; category: string };
export type Taxonomy = {
    id: TaxonomyId;
    name: string;
    version: string;
    expectedCount: number;
    entries: Pitfall[];
};
