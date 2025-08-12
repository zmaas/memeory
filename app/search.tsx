import * as Sharing from 'expo-sharing';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  FlatList,
  Image,
  PanResponder,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import ImageViewing from 'react-native-image-viewing';
import { useSemanticSearch } from '../src/hooks/useSemanticSearch';
import { useTheme } from '../src/theme';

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
          shadowColor: '#000',
          shadowOpacity: 0.05,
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
          shadowColor: '#000',
          shadowOpacity: 0.05,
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
      }),
    [colors, spacing, radius, elevation, typography],
  );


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

  const ImageViewerHeader = ({ imageIndex }: { imageIndex: number }) => {
    const panResponder = PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderMove: (e, gestureState) => {
        // Handle horizontal swipe to dismiss
        if (Math.abs(gestureState.dx) > 30) {
          setImageViewVisible(false);
        }
      },
    });

    return (
      <Animated.View
        {...panResponder.panHandlers}
        style={styles.imageViewerHeader}
      >
        <Text style={styles.imageViewerTitle}>
          {searchResults[imageIndex]?.filename || 'Image'}
        </Text>
        <TouchableOpacity style={styles.shareButton} onPress={handleShareImage}>
          <Text style={styles.shareButtonText}>Share</Text>
        </TouchableOpacity>
      </Animated.View>
    );
  }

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
          <Text style={styles.noResultsHint}>Process your images first to enable OCR text search</Text>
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
