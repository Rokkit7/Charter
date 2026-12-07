import { Modal, Text } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { DisplayImage } from '@/application/display-image';
import { copy } from '@/content/en';
import { useTheme } from '@/providers/theme-provider';
import { styles } from './image-viewer.styles';
import { useImageDownload } from './use-image-download';
import { ViewerHeader, ViewerViewport } from './image-viewer-content';

export function ImageViewer({
    image,
    preview,
    onClose,
}: {
    image: DisplayImage;
    preview?: DisplayImage['source'];
    onClose: () => void;
}) {
    const { colors, dark } = useTheme();
    const download = useImageDownload(image);
    return (
        <Modal animationType="fade" onRequestClose={onClose}>
            <StatusBar style={dark ? 'light' : 'dark'} />
            <SafeAreaView style={[styles.page, { backgroundColor: colors.background }]}>
                <ViewerHeader image={image} onClose={onClose} download={download} />
                <ViewerViewport image={image} source={preview ?? image.source} />
                {!!download.error && (
                    <Text
                        accessibilityLiveRegion="polite"
                        style={[styles.error, { color: colors.red }]}
                    >
                        {download.error}
                    </Text>
                )}
                <Text style={[styles.hint, { color: colors.muted }]}>{copy.viewerHint}</Text>
            </SafeAreaView>
        </Modal>
    );
}
