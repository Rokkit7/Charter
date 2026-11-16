import { copy } from '@/content/en';
import { styles } from './image-viewer.styles';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import type { ComponentRef } from 'react';
import { useState } from 'react';
import type { AccessibilityActionEvent } from 'react-native';
import { Animated, Modal, Platform, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { DisplayImage } from '@/application/display-image';
import { downloadImage } from '@/lib/download-image';
import { useTheme } from '@/providers/theme-provider';
import { useViewerMotion } from './use-viewer-motion';
import { useViewerInput } from '@/hooks/use-viewer-input';
import { IconButton } from './controls';

export function ImageViewer({ image, onClose }: { image: DisplayImage; onClose: () => void }) {
    const { colors, dark } = useTheme();
    const { motion, controller, setViewport, setImageSize } = useViewerMotion();
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [surface, setSurface] = useState<ComponentRef<typeof View> | null>(null);
    const handlers = useViewerInput(surface, controller);
    const save = async () => {
        setSaving(true);
        setError('');
        try {
            await downloadImage(image);
        } catch {
            setError('Could not download this image. Try again.');
        } finally {
            setSaving(false);
        }
    };
    const accessibility =
        Platform.OS === 'web'
            ? {}
            : {
                  accessibilityActions: [
                      { name: 'increment' as const, label: 'Zoom in' },
                      {
                          name: 'decrement' as const,
                          label: 'Zoom out',
                      },
                      { name: 'activate' as const, label: 'Fit image' },
                  ],
                  onAccessibilityAction: (event: AccessibilityActionEvent) => {
                      if (event.nativeEvent.actionName === 'activate') controller.reset();
                      else {
                          controller.wheel(
                              event.nativeEvent.actionName === 'increment' ? -150 : 150,
                          );
                          controller.settle();
                      }
                  },
              };
    return (
        <Modal animationType="fade" onRequestClose={onClose}>
            <StatusBar style={dark ? 'light' : 'dark'} />
            <SafeAreaView style={[styles.page, { backgroundColor: colors.background }]}>
                <View style={styles.header}>
                    <IconButton label={copy.closeFullscreen} icon="close" onPress={onClose} />
                    <Text numberOfLines={1} style={[styles.name, { color: colors.ink }]}>
                        {image.title}
                    </Text>
                    <IconButton
                        label={saving ? 'Downloading image' : 'Download image'}
                        icon="download"
                        disabled={saving}
                        onPress={save}
                    />
                </View>
                <View
                    ref={setSurface}
                    testID="zoom-viewport"
                    {...handlers}
                    {...accessibility}
                    accessibilityRole="image"
                    accessibilityLabel={`Fullscreen image: ${image.title}`}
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
                            source={image.source}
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
                {!!error && (
                    <Text
                        accessibilityLiveRegion="polite"
                        style={[styles.error, { color: colors.red }]}
                    >
                        {error}
                    </Text>
                )}
                <Text style={[styles.hint, { color: colors.muted }]}>{copy.viewerHint}</Text>
            </SafeAreaView>
        </Modal>
    );
}
