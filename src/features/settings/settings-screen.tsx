import { router } from 'expo-router';
import { PageShell } from '@/components/layout/page-shell';
import { SaveFeedback } from '@/components/labeling/controls';
import { routes } from '@/config/app';
import { copy } from '@/content/en';
import { useLabeling } from '@/providers/labeling-provider';
import { WorkspaceSection } from './workspace-section';
import { TaxonomySection } from './taxonomy-section';
import { ProgressSection } from './progress-section';
import { AppearanceSection } from './appearance-section';

export default function SettingsScreen() {
    const { error } = useLabeling();
    const back = () => (router.canGoBack() ? router.back() : router.replace(routes.labeling));
    return (
        <PageShell title={copy.settings} backLabel={copy.backToLabeling} onBack={back}>
            <WorkspaceSection />
            <TaxonomySection />
            <ProgressSection />
            <AppearanceSection />
            {error && <SaveFeedback />}
        </PageShell>
    );
}
