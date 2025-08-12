import React, { useEffect, useMemo } from 'react';
import { FlatList, Image, StyleSheet, Text, View } from 'react-native';
import { useImageProcessing } from '../src/hooks/useImageProcessing';
import { useMediaAccess } from '../src/hooks/useMediaAccess';
import { useTheme } from '../src/theme';

export default function GalleryScreen() {
  const { processedCount, totalCount, updateStats } = useImageProcessing();
  const { allImages } = useMediaAccess(updateStats);
  const { colors, spacing, radius, elevation, typography } = useTheme();

  useEffect(() => {
    // Only update stats on component mount, not when allImages changes
    updateStats();
  }, [updateStats]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {
          flex: 1,
          backgroundColor: colors.background,
        },
        imagesSection: {
          flex: 1,
          padding: spacing.sm,
          backgroundColor: colors.background,
        },
        imagesSectionHeader: {
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: spacing.sm,
        },
        processingStats: {
          ...typography.caption,
          color: colors.onSurfaceVariant,
          fontStyle: 'italic',
        },
        sectionTitle: {
          ...typography.headline,
          color: colors.onSurface,
          marginBottom: spacing.sm,
        },
        imageContainer: {
          flex: 1,
          margin: spacing.xs / 2,
          maxWidth: '48%',
        },
        image: {
          width: '100%',
          aspectRatio: 1,
          borderRadius: radius.md,
        },
        imageLabel: {
          ...typography.caption,
          color: colors.onSurfaceVariant,
          marginTop: spacing.xs,
          textAlign: 'center',
        },
      }),
    [colors, spacing, radius, elevation, typography],
  );

  return (
    <View style={styles.container}>
      {/* Images Grid */}
      <View style={styles.imagesSection}>
        <View style={styles.imagesSectionHeader}>
          <Text style={styles.sectionTitle}>All Images ({allImages.length})</Text>
          {totalCount > 0 && (
            <Text style={styles.processingStats}>
              {processedCount}/{totalCount} processed
            </Text>
          )}
        </View>
        <FlatList
          data={allImages}
          numColumns={2}
          renderItem={({ item }) => (
            <View style={styles.imageContainer}>
              <Image 
                source={{ uri: item.uri }} 
                style={styles.image}
                resizeMode="cover"
              />
              <Text style={styles.imageLabel} numberOfLines={1}>
                {item.folderName}
              </Text>
            </View>
          )}
          // Use stable unique key based on content hash if present; otherwise fallback to uri+filename
          keyExtractor={(item) => item.id ?? `${item.uri}-${item.filename}`}
        />
      </View>
    </View>
  );
}

/* styles moved to dynamic useMemo-based factory to support theming */
