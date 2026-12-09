import { useState } from 'react';
import { Text, View } from 'react-native';
import { FormField } from '@/components/forms/form-field';
import { Button } from '@/components/labeling/controls';
import { copy } from '@/content/en';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createStyles } from './sign-in-screen.styles';
import type { SignInFormModel } from './use-sign-in-form';

/** Typing an address: shown on its own when nothing is saved yet, or from the server sheet. */
export function AddServer({ form, onDone }: { form: SignInFormModel; onDone?: () => void }) {
    const styles = useThemedStyles(createStyles);
    const [draft, setDraft] = useState('');
    const [error, setError] = useState('');
    const save = async () => {
        const problem = await form.addServer(draft);
        setError(problem ?? '');
        if (!problem) {
            setDraft('');
            onDone?.();
        }
    };
    return (
        <View style={styles.addServer}>
            <FormField
                accessibilityLabel={copy.serverURL}
                value={draft}
                onChangeText={setDraft}
                onSubmitEditing={() => void save()}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
                placeholder={copy.serverPlaceholder}
            />
            {!!error && (
                <Text accessibilityLiveRegion="polite" style={styles.error}>
                    {error}
                </Text>
            )}
            <View style={styles.addServerActions}>
                {onDone && (
                    <Button tone="quiet" onPress={onDone}>
                        {copy.cancel}
                    </Button>
                )}
                <Button disabled={!draft.trim()} onPress={() => void save()}>
                    {copy.saveServer}
                </Button>
            </View>
        </View>
    );
}
