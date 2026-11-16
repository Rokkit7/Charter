import { StyleSheet } from 'react-native';
import type { ThemeColors } from '@/constants/palette';
import { layout, radius, typography } from '@/ui/tokens';

export const createStyles = (colors: ThemeColors) =>
    StyleSheet.create({
        input: {
            backgroundColor: colors.surface,
            color: colors.ink,
            borderColor: colors.line,
            borderWidth: 1,
            borderRadius: radius.field,
            paddingHorizontal: 15,
            minHeight: layout.fieldHeight,
            fontSize: typography.body + 2,
        },
        placeholder: { color: colors.muted },
    });
