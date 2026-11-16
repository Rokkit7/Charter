// Preview vocabulary only. These are NOT the verified publication catalogs.
import type { Taxonomy } from '../domain/taxonomy.ts';

export type { TaxonomyId, Pitfall, Taxonomy } from '../domain/taxonomy.ts';
export const taxonomies: Taxonomy[] = [
    {
        id: 'lan-liu-preview',
        name: 'Lan & Liu',
        version: 'demo-1',
        expectedCount: 76,
        entries: [
            { id: 'demo-ll-01', label: 'Unclear labels', category: 'Annotation' },
            { id: 'demo-ll-02', label: 'Missing context', category: 'Annotation' },
            { id: 'demo-ll-03', label: 'Missing units', category: 'Annotation' },
            { id: 'demo-ll-04', label: 'Truncated axis', category: 'Scales & axes' },
            { id: 'demo-ll-05', label: 'Inconsistent scales', category: 'Scales & axes' },
            { id: 'demo-ll-06', label: 'Low color contrast', category: 'Visual design' },
            { id: 'demo-ll-07', label: 'Unnecessary decoration', category: 'Visual design' },
            { id: 'demo-ll-08', label: 'Overlapping marks', category: 'Visual design' },
        ],
    },
    {
        id: 'lo-preview',
        name: 'Lo et al.',
        version: 'demo-1',
        expectedCount: 74,
        entries: [
            { id: 'demo-lo-01', label: 'Omitted baseline', category: 'Visual encoding' },
            { id: 'demo-lo-02', label: 'Distorted proportions', category: 'Visual encoding' },
            { id: 'demo-lo-03', label: 'Misleading color', category: 'Visual encoding' },
            { id: 'demo-lo-04', label: 'Selective data', category: 'Data & context' },
            { id: 'demo-lo-05', label: 'Missing uncertainty', category: 'Data & context' },
            { id: 'demo-lo-06', label: 'Inappropriate aggregation', category: 'Data & context' },
            { id: 'demo-lo-07', label: 'Misleading title', category: 'Communication' },
            { id: 'demo-lo-08', label: 'Unclear source', category: 'Communication' },
        ],
    },
];
