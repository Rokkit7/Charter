import type { ComponentProps } from 'react';
import { TextInput } from 'react-native';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createStyles } from './form-field.styles';

export function FormField({
    style,
    placeholderTextColor,
    ...props
}: ComponentProps<typeof TextInput>) {
    const styles = useThemedStyles(createStyles);
    return (
        <TextInput
            {...props}
            placeholderTextColor={placeholderTextColor ?? styles.placeholder.color}
            style={[styles.input, style]}
        />
    );
}
