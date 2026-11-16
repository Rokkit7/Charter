import { routes } from '@/config/app';
import { router } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { IconButton, SaveFeedback } from '@/components/controls';
import { ScreenTransition } from '@/components/screen-transition';
import { copy } from '@/content/en';
import { useLabeling } from '@/providers/labeling-provider';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createStyles } from './settings-screen.styles';
import {
    WorkspaceSection,
    TaxonomySection,
    ProgressSection,
    AppearanceSection,
} from './settings-sections';
export default function SettingsScreen() {
    const styles = useThemedStyles(createStyles);
    const { error, mode } = useLabeling();
    return (
        <ScreenTransition>
            <SafeAreaView style={styles.page}>
                <ScrollView contentContainerStyle={styles.scroll}>
                    <View style={styles.frame}>
                        <View style={styles.header}>
                            <IconButton
                                label={copy.backToLabeling}
                                icon="back"
                                size={44}
                                onPress={() =>
                                    router.canGoBack()
                                        ? router.back()
                                        : router.replace(routes.labeling)
                                }
                            />
                            <Text accessibilityRole="header" style={styles.title}>
                                {copy.settings}
                            </Text>
                        </View>
                        <WorkspaceSection />
                        <TaxonomySection />
                        <ProgressSection />
                        <AppearanceSection />
                        {error && <SaveFeedback />}
                        <Text style={styles.localNote}>
                            {mode === 'local'
                                ? 'Sample dataset · Progress saved on this device'
                                : 'Shared dataset · Progress saved on the server'}
                        </Text>
                        <Text style={styles.version}>{copy.developmentVersion}</Text>
                    </View>
                </ScrollView>
            </SafeAreaView>
        </ScreenTransition>
    );
}
