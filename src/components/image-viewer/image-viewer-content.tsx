import { Image } from 'expo-image';
import type { ComponentRef } from 'react';
import { useState } from 'react';
import type { AccessibilityActionEvent } from 'react-native';
import { Animated, Platform, StyleSheet, Text, View } from 'react-native';
import type { DisplayImage } from '@/application/display-image';
import { copy } from '@/content/en';
import { useTheme } from '@/providers/theme-provider';
import { useViewerInput } from '@/components/image-viewer/use-viewer-input';
import { useViewerMotion } from './use-viewer-motion';
import { IconButton } from '../labeling/controls';
import { styles } from './image-viewer.styles';
import type { useImageDownload } from './use-image-download';

function viewerAccessibility(controller: ReturnType<typeof useViewerMotion>['controller']) {
    return Platform.OS === 'web'
        ? {}
        : {
              accessibilityActions: [
                  { name: 'increment' as const, label: copy.zoomIn },
                  {
                      name: 'decrement' as const,
                      label: copy.zoomOut,
                  },
                  { name: 'activate' as const, label: copy.fitImage },
              ],
              onAccessibilityAction: (event: AccessibilityActionEvent) => {
                  if (event.nativeEvent.actionName === 'activate') controller.reset();
                  else {
                      controller.wheel(event.nativeEvent.actionName === 'increment' ? -150 : 150);
                      controller.settle();
                  }
              },
          };
}
export function ViewerViewport({
    image,
    source,
}: {
    image: DisplayImage;
    source: DisplayImage['source'];
}) {
    const { motion, controller, setViewport, setImageSize } = useViewerMotion();
    const [surface, setSurface] = useState<ComponentRef<typeof View> | null>(null);
    const handlers = useViewerInput(surface, controller);
    const accessibility = viewerAccessibility(controller);
    return (
        <View
            ref={setSurface}
            testID="zoom-viewport"
            {...handlers}
            {...accessibility}
            accessibilityRole="image"
            accessibilityLabel={copy.fullscreenImage(image.title)}
            accessibilityHint={copy.viewerAccessibilityHint}
            tabIndex={0}
            onLayout={(event) =>
                setViewport({
                    width: event.nativeEvent.layout.width,
                    height: event.nativeEvent.layout.height,
                })
            }
            style={styles.viewport}
        >
            <Animated.View
                pointerEvents="none"
                testID="zoom-image"
                style={[
                    StyleSheet.absoluteFill,
                    {
                        transform: [
                            { translateX: motion.x },
                            { translateY: motion.y },
                            { scale: motion.scale },
                            {
                                rotate: motion.rotation.interpolate({
                                    inputRange: [-360, 360],
                                    outputRange: ['-360deg', '360deg'],
                                }),
                            },
                        ],
                    },
                ]}
            >
                <Image
                    source={source}
                    cachePolicy="memory"
                    contentFit="contain"
                    style={styles.image}
                    draggable={false}
                    onLoad={(event) =>
                        setImageSize({
                            width: event.source.width,
                            height: event.source.height,
                        })
                    }
                />
            </Animated.View>
        </View>
    );
}
export function ViewerHeader({
    image,
    onClose,
    download,
}: {
    image: DisplayImage;
    onClose: () => void;
    download: ReturnType<typeof useImageDownload>;
}) {
    const { colors } = useTheme();
    return (
        <View style={styles.header}>
            <IconButton label={copy.closeFullscreen} icon="close" onPress={onClose} />
            <Text numberOfLines={1} style={[styles.name, { color: colors.ink }]}>
                {image.title}
            </Text>
            <IconButton
                label={download.saving ? copy.downloadingImage : copy.downloadImage}
                icon="download"
                disabled={download.saving}
                onPress={download.save}
            />
        </View>
    );
}
