import { router } from 'expo-router';
import { PageShell } from '@/components/layout/page-shell';
import { routes } from '@/config/app';
import { copy } from '@/content/en';
import { useSaveErrorToast } from '@/hooks/use-save-error-toast';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { View } from 'react-native';
import { WorkspaceCard } from './workspace-card';
import { TaxonomySection } from './taxonomy-section';
import { AppearanceSection } from './appearance-section';
import { AccountSection } from './account-section';
import { createStyles } from './settings-screen.styles';

export default function SettingsScreen() {
    useSaveErrorToast();
    const styles = useThemedStyles(createStyles);
    const back = () => (router.canGoBack() ? router.back() : router.replace(routes.labeling));
    return (
        <PageShell title={copy.settings} backLabel={copy.backToLabeling} onBack={back}>
            <View style={styles.page}>
                <WorkspaceCard />
                <TaxonomySection />
                <AppearanceSection />
                <AccountSection />
            </View>
        </PageShell>
    );
}
