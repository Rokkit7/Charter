import { Image } from 'expo-image';
import { View } from 'react-native';
import { appConfig } from '@/config/app';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createStyles } from './labeling-screen.styles';
import type { LabelingScreenModel } from './use-labeling-screen';
export function ImageBuffer({ model }: { model: LabelingScreenModel }) {
    const styles = useThemedStyles(createStyles);
    return (
        <View
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={styles.preload}
        >
            {model.ready &&
                model.queue
                    .slice(1, appConfig.preloadCount + 1)
                    .map((image) => (
                        <Image
                            key={image.id}
                            source={image.source}
                            style={styles.bufferImage}
                            cachePolicy="memory-disk"
                        />
                    ))}
        </View>
    );
}
