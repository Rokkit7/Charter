import { useIsFocused } from 'expo-router';
import type { PropsWithChildren } from 'react';
import { useTheme } from '@/providers/theme-provider';
import classes from './screen-transition.module.css';

// Layout stays inline so it never depends on the CSS module having loaded; the CSS only animates.
const fill = { display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 } as const;

export function ScreenTransition({ children }: PropsWithChildren) {
    const focused = useIsFocused();
    const { colors } = useTheme();
    return (
        <div
            data-testid="screen-transition"
            className={classes.screen}
            style={{ ...fill, overflow: 'hidden', backgroundColor: colors.background }}
        >
            <div className={classes.content} data-focused={focused} style={fill}>
                {children}
            </div>
        </div>
    );
}
