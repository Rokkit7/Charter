import { router } from 'expo-router';
import { Text } from 'react-native';
import { PageShell } from '@/components/page-shell';
import { SaveFeedback } from '@/components/controls';
import { routes } from '@/config/app';
import { copy } from '@/content/en';
import { useLabeling } from '@/providers/labeling-provider';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createStyles } from './settings-screen.styles';
import { WorkspaceSection } from './workspace-section';
import { TaxonomySection } from './taxonomy-section';
import { ProgressSection } from './progress-section';
import { AppearanceSection } from './appearance-section';

function SettingsFooter() {
    const styles = useThemedStyles(createStyles);
    const { mode } = useLabeling();
    return (
        <>
            <Text style={styles.localNote}>
                {mode === 'local' ? copy.demoStorageHint : copy.serverStorageHint}
            </Text>
            <Text style={styles.version}>{copy.developmentVersion}</Text>
        </>
    );
}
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
            <SettingsFooter />
        </PageShell>
    );
}
