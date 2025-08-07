import React, { useEffect, useMemo } from 'react';
import { ActivityIndicator, FlatList, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useImageProcessing } from '../src/hooks/useImageProcessing';
import { useMediaAccess } from '../src/hooks/useMediaAccess';
import { useTheme } from '../src/theme';

export default function GalleryScreen() {
  const { processedCount, totalCount, updateStats, setTotalCount, incrementProcessed } = useImageProcessing();
  const { folders, allImages, isLoading, addFolder, removeFolder, rescanFolder, hasPermission, requestPermissions } = useMediaAccess(updateStats, {
    setTotalCount,
    incrementProcessed,
  });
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
        folderSection: {
          padding: spacing.md,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: colors.outline,
          backgroundColor: colors.surface,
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
        folderCard: {
          flexDirection: 'row',
          backgroundColor: colors.surface,
          padding: spacing.md,
          marginBottom: spacing.xs,
          borderRadius: radius.md,
          alignItems: 'center',
          ...elevation.level1,
        },
        folderInfo: {
          flex: 1,
          marginRight: spacing.md,
        },
        folderActions: {
          flexDirection: 'row',
          gap: spacing.xs as any,
        },
        folderPath: {
          ...typography.caption,
          color: colors.onSurfaceVariant,
          marginBottom: spacing.xs,
        },
        folderName: {
          ...typography.body,
          fontWeight: '700',
          color: colors.onSurface,
          marginBottom: spacing.xs,
        },
        folderCount: {
          ...typography.caption,
          color: colors.onSurfaceVariant,
          marginBottom: spacing.xs,
        },
        rescanButton: {
          backgroundColor: colors.primary,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.xs,
          borderRadius: radius.sm,
        },
        removeButton: {
          backgroundColor: '#ff4444',
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.xs,
          borderRadius: radius.sm,
        },
        actionText: {
          color: colors.onPrimary,
          fontSize: 12,
          fontWeight: '500',
        },
        removeText: {
          color: 'white',
          fontSize: 12,
          textAlign: 'center',
        },
        addButton: {
          backgroundColor: colors.primary,
          padding: spacing.md,
          borderRadius: radius.md,
          marginTop: spacing.sm,
        },
        addButtonDisabled: {
          backgroundColor: '#ccc',
        },
        permissionButton: {
          backgroundColor: '#ff6b35',
          padding: spacing.md,
          borderRadius: radius.md,
          marginTop: spacing.sm,
          marginBottom: spacing.xs,
        },
        progressContainer: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: spacing.xs as any,
          marginTop: spacing.sm,
          padding: spacing.xs,
          backgroundColor: colors.surface,
          borderRadius: radius.sm,
        },
        permissionNote: {
          ...typography.caption,
          color: colors.onSurfaceVariant,
          fontStyle: 'italic',
          marginTop: spacing.xs,
          textAlign: 'center',
        },
        buttonText: {
          color: colors.onPrimary,
          textAlign: 'center',
          fontWeight: 'bold',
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
      {/* Folder Management */}
      <View style={styles.folderSection}>
        <Text style={styles.sectionTitle}>Folders ({folders.length})</Text>
        
        {folders.map(folder => (
          <View key={folder.id} style={styles.folderCard}>
            <View style={styles.folderInfo}>
              <Text style={styles.folderName}>{folder.name}</Text>
              <Text style={styles.folderPath} numberOfLines={1}>{folder.uri}</Text>
              <Text style={styles.folderCount}>
                {folder.imageCount} images • Last scanned: {new Date(folder.lastScanned).toLocaleDateString()}
              </Text>
            </View>
            <View style={styles.folderActions}>
              <TouchableOpacity 
                onPress={() => rescanFolder(folder.id)}
                style={styles.rescanButton}
              >
                <Text style={styles.actionText}>Rescan</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                onPress={() => removeFolder(folder.id)}
                style={styles.removeButton}
              >
                <Text style={styles.removeText}>Remove</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
        
        {hasPermission === false && (
          <TouchableOpacity 
            style={styles.permissionButton} 
            onPress={requestPermissions}
          >
            <Text style={styles.buttonText}>Grant Media Access</Text>
          </TouchableOpacity>
        )}
        
        <TouchableOpacity 
          style={[styles.addButton, hasPermission === false && styles.addButtonDisabled]} 
          onPress={addFolder}
          disabled={isLoading || hasPermission === false}
        >
          <Text style={styles.buttonText}>
            {isLoading ? 'Adding...' : '+ Add Folder'}
          </Text>
        </TouchableOpacity>

        {isLoading && (
          <View style={styles.progressContainer}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={styles.processingStats}>
              {processedCount}/{totalCount} images processed
            </Text>
          </View>
        )}
        
        {hasPermission === false && (
          <Text style={styles.permissionNote}>
            Media access permission required to scan folders
          </Text>
        )}
      </View>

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
