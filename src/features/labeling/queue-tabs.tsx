import { Pressable, Text, View } from 'react-native';
import { copy } from '@/content/en';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createQueueTabStyles } from './queue-tabs.styles';
import type { LabelingScreenModel } from './use-labeling-screen';
import type { QueueMode } from '@/features/workspace/use-labeling-store';

type Tab = { id: QueueMode; label: string; count?: number };

/** Switches between new charts and the charts sent back for another look; hidden until one exists. */
export function QueueTabs({ model }: { model: LabelingScreenModel }) {
    const { store, transitioning } = model;
    const styles = useThemedStyles(createQueueTabStyles);
    if (!store.rereviewCount && !model.rereviewing) return null;
    const tabs: Tab[] = [
        { id: 'new', label: copy.newCharts },
        { id: 'rereview', label: copy.reReview, count: store.rereviewCount },
    ];
    return (
        <View
            accessibilityRole="radiogroup"
            accessibilityLabel={copy.chartQueue}
            style={styles.host}
        >
            {tabs.map((tab) => {
                const selected = tab.id === store.queueMode;
                const waiting = tab.id === 'rereview' && !!tab.count;
                return (
                    <Pressable
                        key={tab.id}
                        accessibilityRole="radio"
                        accessibilityLabel={waiting ? copy.reReviewWaiting(tab.count!) : tab.label}
                        aria-checked={selected}
                        accessibilityState={{ checked: selected, disabled: transitioning }}
                        disabled={transitioning}
                        onPress={() => store.setQueueMode(tab.id)}
                        style={[styles.tab, selected && styles.tabSelected]}
                    >
                        <Text style={[styles.label, selected && styles.labelSelected]}>
                            {tab.label}
                        </Text>
                        {waiting && (
                            <View style={styles.badge}>
                                <Text style={styles.badgeText}>{tab.count}</Text>
                            </View>
                        )}
                    </Pressable>
                );
            })}
        </View>
    );
}
