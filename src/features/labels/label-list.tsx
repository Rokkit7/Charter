import { useRef, type ReactElement, type ReactNode } from 'react';
import { FlatList, Platform, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LoadingState } from '@/components/feedback/loading-state';
import { PageHeading } from '@/components/layout/page-shell';
import { ScreenTransition } from '@/components/layout/screen-transition';
import { Button } from '@/components/labeling/controls';
import { GroupedCard } from '@/components/lists/grouped-card';
import { copy } from '@/content/en';
import { groupGap } from '@/ui/grouped-corners';
import { useErrorToast } from '@/hooks/use-error-toast';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { useManifestExport } from './use-manifest-export';
import { createStyles } from './labels-screen.styles';
import { ListScrubber, useListScrubber } from './list-scrubber';
import type { LabelReview } from './use-label-review';

/** The page chrome shared by personal and team review: heading, list states and the download bar. */
export function LabelList<T>({
    team,
    review,
    onBack,
    controls,
    data,
    keyExtractor,
    renderItem,
    footer,
}: {
    team: boolean;
    review: LabelReview;
    onBack: () => void;
    controls: ReactNode;
    data: T[];
    keyExtractor: (item: T) => string;
    renderItem: (item: T) => ReactElement;
    /** Replaces the download button, e.g. with the actions for a multi-selection. */
    footer?: ReactNode;
}) {
    const styles = useThemedStyles(createStyles);
    const { height: windowHeight } = useWindowDimensions();
    // The web stack lets a screen grow with its content; the list must scroll inside the window.
    const boundedOnWeb =
        Platform.OS === 'web'
            ? { flexGrow: 0, flexShrink: 0, flexBasis: 'auto' as const, height: windowHeight }
            : undefined;
    const list = useRef<FlatList<T>>(null);
    const scrubber = useListScrubber(list);
    const { exporting, error: exportError, exportLabels } = useManifestExport();
    useErrorToast(exportError);
    return (
        <ScreenTransition>
            <SafeAreaView style={[styles.page, boundedOnWeb]}>
                <View style={styles.frame}>
                    <View style={styles.listHost}>
                        <FlatList
                            ref={list}
                            {...scrubber.listProps}
                            data={data}
                            keyExtractor={keyExtractor}
                            renderItem={({ item, index }) => (
                                <GroupedCard index={index} count={data.length}>
                                    {renderItem(item)}
                                </GroupedCard>
                            )}
                            contentContainerStyle={styles.listContent}
                            ItemSeparatorComponent={Gap}
                            keyboardShouldPersistTaps="handled"
                            initialNumToRender={8}
                            windowSize={7}
                            ListHeaderComponent={
                                <View style={styles.header}>
                                    <PageHeading
                                        title={copy.reviewLabels}
                                        backLabel={copy.backToSettings}
                                        onBack={onBack}
                                    />
                                    {controls}
                                </View>
                            }
                            ListEmptyComponent={<ListNotice review={review} />}
                        />
                        <ListScrubber scrubber={scrubber} count={data.length} />
                    </View>
                    <View style={styles.footer}>
                        {footer ?? (
                            <Button
                                disabled={exporting || review.loading || !review.entries.length}
                                onPress={() => void exportLabels(team)}
                            >
                                {exporting
                                    ? copy.preparingDownload
                                    : team
                                      ? copy.downloadTeamLabels
                                      : copy.downloadMetadata}
                            </Button>
                        )}
                    </View>
                </View>
            </SafeAreaView>
        </ScreenTransition>
    );
}

const Gap = () => <View style={{ height: groupGap }} />;

function ListNotice({ review }: { review: LabelReview }) {
    const styles = useThemedStyles(createStyles);
    if (review.loading) return <LoadingState label={copy.loadingLabels} compact />;
    if (review.error)
        return (
            <View style={styles.notice}>
                <Text accessibilityLiveRegion="polite" style={styles.error}>
                    {review.error}
                </Text>
                <Button tone="secondary" onPress={review.reload}>
                    {copy.retry}
                </Button>
            </View>
        );
    if (!review.entries.length)
        return (
            <View style={styles.notice}>
                <Text style={styles.noticeTitle}>{copy.noLabelsYet}</Text>
                <Text style={styles.noticeText}>{copy.noLabelsHint}</Text>
            </View>
        );
    return (
        <View style={styles.notice}>
            <Text style={styles.noticeText}>{copy.noMatchingLabels}</Text>
        </View>
    );
}
