import { Text, View } from 'react-native';
import { Icon } from '@/components/icon';
import { copy } from '@/content/en';
import type { Verdict } from '@/domain/label-review';
import { useTheme } from '@/providers/theme-provider';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createStyles } from './labels-screen.styles';
import { verdictStyle } from './verdict-style';

/** The outcome as a colored icon and word; no container, so lists stay calm. */
export function VerdictMark({
    verdict,
    pitfallCount = 0,
}: {
    verdict: Verdict;
    pitfallCount?: number;
}) {
    const { colors } = useTheme();
    const styles = useThemedStyles(createStyles);
    const look = verdictStyle(verdict, colors);
    const text = verdict === 'pitfalls' ? copy.pitfallCount(pitfallCount) : look.label;
    return (
        <View style={styles.mark}>
            <Icon
                name={look.icon}
                color={look.color}
                size={15}
                filled={verdict === 'high_quality'}
            />
            <Text style={[styles.markText, { color: look.color }]}>{text}</Text>
        </View>
    );
}
