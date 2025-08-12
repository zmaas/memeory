import React, { useEffect, useMemo } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useImageProcessing } from '../src/hooks/useImageProcessing';
import { useMediaAccess } from '../src/hooks/useMediaAccess';
import { useTheme } from '../src/theme';

export default function SettingsScreen() {
  const { processedCount, totalCount, updateStats, setTotalCount, incrementProcessed, processImages, isProcessing } = useImageProcessing();
  const { folders, isLoading, addFolder, removeFolder, rescanFolder, hasPermission, requestPermissions } = useMediaAccess(updateStats, {
    setTotalCount,
    incrementProcessed,
  });
  const { colors, spacing, radius, elevation, typography } = useTheme();

  useEffect(() => {
    // Update stats on component mount
    updateStats();
  }, [updateStats]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {
          flex: 1,
          backgroundColor: colors.background,
        },
        content: {
          padding: spacing.md,
        },
        sectionTitle: {
          ...typography.headline,
          color: colors.onSurface,
          marginBottom: spacing.md,
        },
        folderCard: {
          flexDirection: 'row',
          backgroundColor: colors.surface,
          padding: spacing.md,
          marginBottom: spacing.sm,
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
        processingStats: {
          ...typography.caption,
          color: colors.onSurfaceVariant,
          fontStyle: 'italic',
        },
        statsContainer: {
          backgroundColor: colors.surface,
          padding: spacing.md,
          borderRadius: radius.md,
          marginBottom: spacing.md,
          ...elevation.level1,
        },
        statsRow: {
          flexDirection: 'row',
          justifyContent: 'space-between',
          marginBottom: spacing.xs,
        },
        statsLabel: {
          ...typography.body,
          color: colors.onSurfaceVariant,
        },
        statsValue: {
          ...typography.body,
          color: colors.onSurface,
          fontWeight: '600',
        },
      }),
    [colors, spacing, radius, elevation, typography],
  );

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.sectionTitle}>Settings</Text>
        
        <TouchableOpacity 
          onPress={() => processImages()}
          disabled={isProcessing}
          style={[styles.addButton, isProcessing && styles.addButtonDisabled]}
        >
          <Text style={styles.buttonText}>{isProcessing ? 'Processing...' : 'Process Images'}</Text>
        </TouchableOpacity>
        
        {/* Processing Stats */}
        <View style={styles.statsContainer}>
          <Text style={[styles.sectionTitle, { fontSize: 18, marginBottom: spacing.sm }]}>Processing Status</Text>
          <View style={styles.statsRow}>
            <Text style={styles.statsLabel}>Total Images:</Text>
            <Text style={styles.statsValue}>{totalCount}</Text>
          </View>
          <View style={styles.statsRow}>
            <Text style={styles.statsLabel}>Processed:</Text>
            <Text style={styles.statsValue}>{processedCount}</Text>
          </View>
          <View style={styles.statsRow}>
            <Text style={styles.statsLabel}>Remaining:</Text>
            <Text style={styles.statsValue}>{totalCount - processedCount}</Text>
          </View>
        </View>

        {/* Folder Management */}
        <Text style={styles.sectionTitle}>Managed Folders ({folders.length})</Text>
        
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
    </ScrollView>
  );
}

/* styles moved to dynamic useMemo-based factory to support theming */
