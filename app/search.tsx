import * as Sharing from 'expo-sharing';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import ImageViewing from 'react-native-image-viewing';
import { useImageProcessing } from '../src/hooks/useImageProcessing';
import { useSemanticSearch } from '../src/hooks/useSemanticSearch';
import { useTheme } from '../src/theme';
import { database } from '../src/services/database';

export default function SearchScreen() {
  const [query, setQuery] = useState('');
  const [isImageViewVisible, setImageViewVisible] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const { colors, spacing, radius, elevation, typography } = useTheme();

    const {
        searchResults,
        isSearching,
        useSemanticMode,
        performSearch,
        clearSearch,
        toggleSearchMode,
        hasResults,
        isSemanticReady
    } = useSemanticSearch();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {
          flex: 1,
          backgroundColor: colors.background,
        },
        statusSection: {
          padding: spacing.md,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: colors.outline,
          backgroundColor: colors.surface,
        },
        statusText: {
          ...typography.body,
          color: colors.onSurfaceVariant,
          marginBottom: spacing.xs,
        },
        configButton: {
          backgroundColor: '#ff6b35',
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.xs,
          borderRadius: radius.sm,
          alignSelf: 'flex-start',
          ...elevation.level1,
        },
        configButtonText: {
          color: 'white',
          fontSize: 14,
          fontWeight: '500',
        },
        processButton: {
          backgroundColor: colors.primary,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.xs,
          borderRadius: radius.sm,
          alignSelf: 'flex-start',
          ...elevation.level1,
        },
        processButtonDisabled: {
          backgroundColor: '#ccc',
        },
        processButtonText: {
          color: 'white',
          fontSize: 14,
          fontWeight: '500',
        },
        processingStatus: {
          flexDirection: 'row',
          alignItems: 'center',
          marginTop: spacing.xs,
        },
        processingText: {
          marginLeft: spacing.xs,
          ...typography.caption,
          color: colors.onSurfaceVariant,
        },
        searchInput: {
          height: 50,
          borderWidth: 1,
          borderColor: colors.outline,
          borderRadius: radius.md,
          paddingHorizontal: spacing.md,
          ...typography.body,
          margin: spacing.md,
          backgroundColor: colors.surface,
          color: colors.onSurface,
        },
        loader: {
          marginTop: spacing.md,
        },
        resultsCount: {
          paddingHorizontal: spacing.md,
          ...typography.caption,
          color: colors.onSurfaceVariant,
          marginBottom: spacing.sm,
        },
        resultsList: {
          flex: 1,
          paddingHorizontal: spacing.md,
        },
        resultItem: {
          flexDirection: 'row',
          marginBottom: spacing.md,
          backgroundColor: colors.surface,
          borderRadius: radius.md,
          padding: spacing.sm,
          ...elevation.level1,
        },
        resultImage: {
          width: 80,
          height: 80,
          borderRadius: radius.md,
          marginRight: spacing.sm,
        },
        resultInfo: {
          flex: 1,
          justifyContent: 'space-between',
        },
        resultFilename: {
          ...typography.body,
          fontWeight: '600',
          color: colors.onSurface,
        },
        resultAlbum: {
          ...typography.caption,
          color: colors.onSurfaceVariant,
          marginTop: 2,
        },
        resultScore: {
          ...typography.caption,
          color: colors.primary,
          fontWeight: '500',
          marginTop: 4,
        },
        resultCaption: {
          ...typography.caption,
          color: colors.onSurfaceVariant,
          marginTop: 4,
          fontStyle: 'italic',
        },
        noResults: {
          alignItems: 'center',
          padding: 40,
        },
        noResultsText: {
          ...typography.body,
          color: colors.onSurfaceVariant,
          textAlign: 'center',
        },
        noResultsHint: {
          ...typography.caption,
          color: colors.onSurfaceVariant,
          textAlign: 'center',
          marginTop: spacing.xs,
        },
        imageViewerHeader: {
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.md,
          backgroundColor: 'rgba(0, 0, 0, 0.8)',
        },
        imageViewerTitle: {
          color: 'white',
          fontSize: 16,
          fontWeight: '500',
          flex: 1,
        },
        shareButton: {
          backgroundColor: colors.primary,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.xs,
          borderRadius: radius.sm,
        },
        shareButtonText: {
          color: 'white',
          fontSize: 14,
          fontWeight: '500',
        },
        embeddingSection: {
          marginTop: spacing.md,
          paddingTop: spacing.md,
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: colors.outline,
        },
        errorText: {
          ...typography.caption,
          color: '#ff4444',
          marginTop: spacing.xs,
          fontStyle: 'italic',
        },
        searchModeSection: {
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.sm,
          backgroundColor: colors.surface,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: colors.outline,
        },
        searchModeLabel: {
          ...typography.body,
          color: colors.onSurfaceVariant,
          marginRight: spacing.sm,
        },
        modeButton: {
          paddingHorizontal: spacing.sm,
          paddingVertical: spacing.xs,
          borderRadius: radius.sm,
          borderWidth: 1,
          marginRight: spacing.sm,
        },
        modeButtonActive: {
          backgroundColor: colors.primary,
          borderColor: colors.primary,
        },
        modeButtonInactive: {
          backgroundColor: colors.surface,
          borderColor: colors.outline,
        },
        modeButtonText: {
          fontSize: 12,
          fontWeight: '500',
        },
        modeButtonTextActive: {
          color: 'white',
        },
        modeButtonTextInactive: {
          color: colors.onSurfaceVariant,
        },
        modeWarning: {
          fontSize: 11,
          color: '#ff6b35',
          fontStyle: 'italic',
        },
      }),
    [colors, spacing, radius, elevation, typography],
  );

    const {
        processedCount,
        totalCount,
        isProcessing,
        currentImage,
        isConfigured,
        processImages,
        configureOCR,
        progress
    } = useImageProcessing();


    useEffect(() => {
        if (query.length > 2) {
            const timeoutId = setTimeout(() => {
                performSearch(query);
            }, 500); // Debounce search

            return () => clearTimeout(timeoutId);
        } else if (query.length === 0) {
            clearSearch();
        }
    }, [query, performSearch, clearSearch]);

    const handleConfigureOCR = async () => {
        try {
            await configureOCR();
            Alert.alert('Success', 'OCR service configured successfully!');
        } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            Alert.alert('Error', `Failed to configure OCR: ${message}`);
        }
    };

    const handleStartProcessing = async () => {
        if (!isConfigured) {
            await handleConfigureOCR();
            return;
        }

        try {
            await processImages();
            Alert.alert('Complete', 'Image processing completed!');
        } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            Alert.alert('Error', `Processing failed: ${message}`);
        }
    };

    const handleDebugDatabase = async () => {
        try {
            console.log('=== DATABASE DEBUG START ===');
            await database.debugDatabase();
            console.log('=== DATABASE DEBUG END ===');
            Alert.alert('Debug', 'Check console for database debug info');
        } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            Alert.alert('Error', `Debug failed: ${message}`);
        }
    };




  const handleImagePress = (_imageItem: { uri: string }, index: number) => {
    setCurrentImageIndex(index);
    setImageViewVisible(true);
  };

    const handleShareImage = async () => {
        try {
            const currentImage = searchResults[currentImageIndex];
            if (currentImage && await Sharing.isAvailableAsync()) {
                await Sharing.shareAsync(currentImage.uri, {
                    mimeType: 'image/jpeg',
                    dialogTitle: 'Share Image'
                });
            } else {
                Alert.alert('Error', 'Sharing not available on this device');
            }
        } catch (error) {
            Alert.alert('Error', 'Failed to share image');
            console.error('Share error:', error);
        }
    };

  const ImageViewerHeader = ({ imageIndex }: { imageIndex: number }) => (
    <View style={styles.imageViewerHeader}>
      <Text style={styles.imageViewerTitle}>
        {searchResults[imageIndex]?.filename || 'Image'}
      </Text>
      <TouchableOpacity style={styles.shareButton} onPress={handleShareImage}>
        <Text style={styles.shareButtonText}>Share</Text>
      </TouchableOpacity>
    </View>
  );

    const renderImageResult = ({ item, index }: { item: any; index: number }) => (
        <TouchableOpacity 
            style={styles.resultItem} 
            onPress={() => handleImagePress(item, index)}
            activeOpacity={0.7}
        >
            <Image source={{ uri: item.uri }} style={styles.resultImage} resizeMode="cover" />
            <View style={styles.resultInfo}>
                <Text style={styles.resultFilename} numberOfLines={1}>{item.filename}</Text>
                <Text style={styles.resultAlbum} numberOfLines={1}>{item.album_title}</Text>
                {item.similarity && (
                    <Text style={styles.resultScore}>Match: {Math.round(item.similarity * 100)}%</Text>
                )}
                {item.caption && (
                    <Text style={styles.resultCaption} numberOfLines={2}>{item.caption}</Text>
                )}
            </View>
        </TouchableOpacity>
    );

  return (
    <View style={styles.container}>
            {/* Processing Status */}
            <View style={styles.statusSection}>
                <Text style={styles.statusText}>
                    OCR: {processedCount}/{totalCount} processed {progress > 0 && `(${Math.round(progress * 100)}%)`}
                </Text>

                {!isConfigured && (
                    <TouchableOpacity
                        style={styles.configButton}
                        onPress={handleConfigureOCR}
                    >
                        <Text style={styles.configButtonText}>Initialize OCR</Text>
                    </TouchableOpacity>
                )}

                {isConfigured && (
                    <TouchableOpacity
                        style={[styles.processButton, isProcessing && styles.processButtonDisabled]}
                        onPress={handleStartProcessing}
                        disabled={isProcessing}
                    >
                        <Text style={styles.processButtonText}>
                            {isProcessing ? 'Processing...' : 
                             totalCount > processedCount ? 'Process Images' : 'Reprocess All'}
                        </Text>
                    </TouchableOpacity>
                )}

                {isProcessing && (
                    <View style={styles.processingStatus}>
                        <ActivityIndicator size="small" color="#007AFF" />
                        <Text style={styles.processingText}>Processing: {currentImage}</Text>
                    </View>
                )}

                {/* Semantic Search Note */}
                <View style={styles.embeddingSection}>
                    <Text style={styles.statusText}>
                        Semantic search (embeddings) — coming soon
                    </Text>
                    <TouchableOpacity 
                        style={[styles.configButton, { marginTop: 8 }]}
                        onPress={handleDebugDatabase}
                    >
                        <Text style={styles.configButtonText}>Debug Database</Text>
                    </TouchableOpacity>
                </View>
            </View>


            {/* Search Mode Toggle */}
            <View style={styles.searchModeSection}>
                <Text style={styles.searchModeLabel}>Search Mode:</Text>
                <View style={[styles.modeButton, styles.modeButtonInactive]}>
                    <Text style={[styles.modeButtonText, styles.modeButtonTextInactive]}>
                        Text
                    </Text>
                </View>
                <Text style={styles.modeWarning}>Semantic mode coming soon</Text>
            </View>

            {/* Search Input */}
            <TextInput
                style={styles.searchInput}
                placeholder={"Search your memes..."}
                value={query}
                onChangeText={setQuery}
            />

            {/* Search Results */}
            {isSearching && <ActivityIndicator size="large" color="#007AFF" style={styles.loader} />}

            {hasResults && !isSearching && (
                <Text style={styles.resultsCount}>{searchResults.length} results found</Text>
            )}

            <FlatList
                data={searchResults}
                renderItem={renderImageResult}
                keyExtractor={(item) => item.id}
                style={styles.resultsList}
                showsVerticalScrollIndicator={false}
            />

            {query.length > 2 && !hasResults && !isSearching && (
                <View style={styles.noResults}>
                    <Text style={styles.noResultsText}>No results found for &ldquo;{query}&rdquo;</Text>
                    {processedCount === 0 && (
                        <Text style={styles.noResultsHint}>Process your images first to enable OCR text search</Text>
                    )}
                </View>
            )}

            {/* Image Viewer */}
            <ImageViewing
                images={searchResults.map(item => ({ uri: item.uri }))}
                imageIndex={currentImageIndex}
                visible={isImageViewVisible}
                onRequestClose={() => setImageViewVisible(false)}
                HeaderComponent={ImageViewerHeader}
                presentationStyle="fullScreen"
                animationType="fade"
                swipeToCloseEnabled={true}
                doubleTapToZoomEnabled={true}
            />
        </View>
    );
}
 
/* styles migrated to theme-driven useMemo styles above */
