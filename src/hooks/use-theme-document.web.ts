import { useEffect } from 'react';

export function useThemeDocument(background: string, dark: boolean) {
    useEffect(() => {
        document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
        document.documentElement.style.backgroundColor = background;
        document.body.style.backgroundColor = background;
        document.querySelector('meta[name="theme-color"]')?.setAttribute('content', background);
    }, [background, dark]);
}
