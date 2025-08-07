import AsyncStorage from '@react-native-async-storage/async-storage';
import { pickDirectory } from '@react-native-documents/picker';
import * as Crypto from 'expo-crypto';
import * as FileSystem from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';
import { useCallback, useEffect, useState } from 'react';
import { database } from '../services/database';

interface FolderInfo {
  id: string;
  name: string;
  uri: string;
  imageCount: number;
  lastScanned: number;
}

type ProgressCallbacks = {
  setTotalCount?: (count: number | ((prev: number) => number)) => void;
  incrementProcessed?: (delta?: number) => void;
};

export const useMediaAccess = (
  onImagesUpdated?: () => void,
  progress?: ProgressCallbacks
) => {
  const [folders, setFolders] = useState<FolderInfo[]>([]);
  const [allImages, setAllImages] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);

  useEffect(() => {
    checkPermissions();
    loadSavedFolders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const checkPermissions = async () => {
    try {
      const { status } = await MediaLibrary.getPermissionsAsync();
      setHasPermission(status === 'granted');
    } catch (error) {
      console.error('Error checking media permissions:', error);
      setHasPermission(false);
    }
  };

  const requestPermissions = async () => {
    try {
      const { status } = await MediaLibrary.requestPermissionsAsync();
      const granted = status === 'granted';
      setHasPermission(granted);
      return granted;
    } catch (error) {
      console.error('Error requesting media permissions:', error);
      setHasPermission(false);
      return false;
    }
  };

  const loadSavedFolders = useCallback(async () => {
    setIsLoading(true);
    try {
      const saved = await AsyncStorage.getItem('selectedFolders');
      if (saved) {
        const folderData = JSON.parse(saved);
        setFolders(folderData);

        // rescan all folders to get current images
        for (const folder of folderData) {
          await scanFolder(folder, false); // don't save again
        }
      }
    } catch (error) {
      console.error('Error loading folders:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const saveFolders = async (folderData: FolderInfo[]) => {
    try {
      await AsyncStorage.setItem('selectedFolders', JSON.stringify(folderData));
    } catch (error) {
      console.error('Error saving folders:', error);
    }
  };

  // Compute a stable SHA-256 hash for an image at a given URI.
  // We use digestStringAsync over base64-encoded content for compatibility with content:// and file:// URIs.
  const computeImageHash = async (uri: string): Promise<string> => {
    // Read file as base64 to handle both file:// and content:// uniformly
    const base64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
    return await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, base64);
  };

  const scanFolder = async (folder: FolderInfo, shouldSave = true) => {
    try {
      let dirInfo: string[] = [];

      // Check if this is a content URI (Android Document Provider)
      if (folder.uri.startsWith('content://')) {
        console.log('Content URI detected, using MediaLibrary album approach:', folder.uri);
        
        try {
          // Request media library permissions
          const { status } = await MediaLibrary.requestPermissionsAsync();
          if (status !== 'granted') {
            console.warn('Media library permission not granted');
            return 0;
          }
          console.log('Media library permission granted');

          // Get all available albums
          const albums = await MediaLibrary.getAlbumsAsync();
          console.log('Available MediaLibrary albums:');
          albums.forEach(album => {
            console.log(`  - ${album.title} (${album.assetCount} items)`);
          });
          
          // Try to find an album matching our folder name
          const matchingAlbum = albums.find(album => 
            album.title.toLowerCase() === folder.name.toLowerCase()
          );
          
          if (!matchingAlbum) {
            console.log(`No album found matching "${folder.name}"`);
            console.log('Available albums:', albums.map(a => a.title).join(', '));
            
            // Update folder info to show we tried
            const updatedFolder = {
              ...folder,
              imageCount: 0,
              lastScanned: Date.now(),
            };

            if (shouldSave) {
              const updatedFolders = folders.map(f => 
                f.id === folder.id ? updatedFolder : f
              );
              setFolders(updatedFolders);
              saveFolders(updatedFolders);
            }
            
            return 0;
          }

          console.log(`Found matching album: ${matchingAlbum.title} with ${matchingAlbum.assetCount} items`);

          // Get all images from this specific album
          const albumAssets = await MediaLibrary.getAssetsAsync({
            album: matchingAlbum,
            mediaType: MediaLibrary.MediaType.photo,
            first: 10000, // Should be safe since we know the album size
          });

          console.log(`Retrieved ${albumAssets.assets.length} images from album ${matchingAlbum.title}`);

          // Convert MediaLibrary assets to our image format (without IDs yet; we'll hash contents)
          const images = albumAssets.assets.map((asset, index) => ({
            uri: asset.uri,
            filename: asset.filename,
            folderId: folder.id,
            folderName: folder.name,
            mediaType: 'photo' as const,
            creationTime: asset.creationTime || Date.now() - index,
          }));

          // Store images in database
          // Update total count up-front so denominator reflects discovery
          if (images.length > 0) {
            progress?.setTotalCount?.((prev: number) => (typeof prev === 'number' ? prev : 0) + images.length);
          }

          console.log(`Storing ${images.length} images in database...`);
          for (const image of images) {
            try {
              // Compute hash ID from file contents
              const id = await computeImageHash(image.uri);

              await database.insertImage({
                id,
                uri: image.uri,
                filename: image.filename,
                album_title: image.folderName,
              });

              // Increment processed count as we successfully add/havehed each image
              progress?.incrementProcessed?.(1);
            } catch (dbError) {
              console.error('Error storing image in database:', dbError);
            }
          }
          console.log('Database storage complete');

          // Notify parent component that images were updated
          onImagesUpdated?.();

          // Update folder info
          const updatedFolder = {
            ...folder,
            imageCount: images.length,
            lastScanned: Date.now(),
          };

          if (shouldSave) {
            const updatedFolders = folders.map(f => 
              f.id === folder.id ? updatedFolder : f
            );
            setFolders(updatedFolders);
            saveFolders(updatedFolders);
          }

          // Add to all images (remove old ones from this folder first)
          setAllImages(prev => [
            ...prev.filter(img => img.folderId !== folder.id),
            ...images
          ]);

          console.log(`Successfully loaded ${images.length} images from album ${matchingAlbum.title}`);
          
          // Log some sample URIs for debugging
          if (images.length > 0) {
            console.log('Sample image URIs:');
            images.slice(0, 3).forEach((img, i) => {
              console.log(`  ${i + 1}: ${img.uri}`);
            });
          }
          
          return images.length;
          
        } catch (mediaError) {
          console.error('Error accessing media library:', mediaError);
          return 0;
        }
      }

      try {
        // Try to read directory contents using FileSystem (for regular file URIs)
        dirInfo = await FileSystem.readDirectoryAsync(folder.uri);
      } catch (fsError) {
        console.warn('FileSystem failed for regular URI:', fsError);
        return 0;
      }

      // filter for image files
      const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.tiff'];
      const imageFiles = dirInfo.filter(file => {
        const lowerFile = file.toLowerCase();
        return imageExtensions.some(ext => lowerFile.endsWith(ext));
      });

      // create image objects with proper URI construction (IDs will be computed via hash)
      const images = imageFiles.map((filename, index) => {
        const imageUri = folder.uri.endsWith('/')
          ? `${folder.uri}${filename}`
          : `${folder.uri}/${filename}`;

        return {
          uri: imageUri,
          filename,
          folderId: folder.id,
          folderName: folder.name,
          mediaType: 'photo' as const,
          creationTime: Date.now() - index,
        };
      });

      // Update total count up-front so denominator reflects discovery
      if (images.length > 0) {
        progress?.setTotalCount?.((prev: number) => (typeof prev === 'number' ? prev : 0) + images.length);
      }

      // Store images in database
      for (const image of images) {
        try {
          const id = await computeImageHash(image.uri);

          await database.insertImage({
            id,
            uri: image.uri,
            filename: image.filename,
            album_title: image.folderName,
          });

          // Increment processed for each successfully added image
          progress?.incrementProcessed?.(1);
        } catch (dbError) {
          console.error('Error storing image in database:', dbError);
        }
      }

      // update folder info
      const updatedFolder = {
        ...folder,
        imageCount: images.length,
        lastScanned: Date.now(),
      };

      if (shouldSave) {
        const updatedFolders = folders.map(f =>
          f.id === folder.id ? updatedFolder : f
        );
        setFolders(updatedFolders);
        saveFolders(updatedFolders);
      }

      // add to all images (remove old ones from this folder first)
      setAllImages(prev => [
        ...prev.filter(img => img.folderId !== folder.id),
        ...images
      ]);

      // Notify parent component that images were updated
      onImagesUpdated?.();

      console.log(`Scanned folder ${folder.name}: found ${images.length} images`);
      return images.length;
    } catch (error) {
      console.error('Error scanning folder:', folder.name, error);
      
      // For content URIs, this is expected - update the folder anyway
      if (folder.uri.startsWith('content://')) {
        const updatedFolder = {
          ...folder,
          imageCount: 0,
          lastScanned: Date.now(),
        };

        if (shouldSave) {
          const updatedFolders = folders.map(f => 
            f.id === folder.id ? updatedFolder : f
          );
          setFolders(updatedFolders);
          saveFolders(updatedFolders);
        }
      }
      
      return 0;
    }
  };

  const addFolder = async () => {
    try {
      setIsLoading(true);

      const result = await pickDirectory({
        requestLongTermAccess: true,
      });

      if (!result || !result.uri) {
        console.log('No folder selected');
        return;
      }

      const { uri } = result;
      console.log('Selected folder URI:', uri);

      // extract folder name from URI - handle different URI formats
      let folderName = 'Unknown Folder';
      try {
        if (uri.startsWith('content://')) {
          // Handle Android Document Provider URIs
          console.log('Processing content URI:', uri);
          
          // First decode the URI
          const decodedUri = decodeURIComponent(uri);
          console.log('Decoded URI:', decodedUri);

          if (decodedUri.includes('/tree/')) {
            // Extract everything after /tree/
            const treeStartIndex = decodedUri.indexOf('/tree/') + 6;
            const treePart = decodedUri.substring(treeStartIndex);
            console.log('Tree part:', treePart);

            if (treePart) {
              // Handle primary:Path/SubPath format
              if (treePart.startsWith('primary:')) {
                // Remove 'primary:' prefix
                const pathPart = treePart.substring(8);
                console.log('Path after removing primary:', pathPart);
                
                if (pathPart) {
                  // Split by / and get the last segment
                  const pathSegments = pathPart.split('/');
                  const lastSegment = pathSegments[pathSegments.length - 1];
                  folderName = lastSegment || 'Primary Storage';
                  console.log('Path segments:', pathSegments, 'Last segment:', lastSegment);
                } else {
                  folderName = 'Primary Storage';
                }
              } else {
                // For other storage providers (SD cards, etc.)
                const segments = treePart.split('/');
                folderName = segments[segments.length - 1] || 'External Storage';
              }
            }
          }
        } else {
          // Handle regular file URIs
          const pathParts = uri.split('/');
          folderName = pathParts[pathParts.length - 1] || pathParts[pathParts.length - 2] || 'Unknown Folder';
        }

        // Clean up folder name (remove invalid file name characters but keep useful ones)
        folderName = folderName.replace(/[<>:"|?*\\]/g, '').trim();
        if (!folderName) {
          folderName = 'Selected Folder';
        }

        console.log('Extracted folder name:', folderName);
      } catch (nameError) {
        console.warn('Error extracting folder name:', nameError);
        folderName = 'Selected Folder';
      }

      const newFolder: FolderInfo = {
        id: Date.now().toString(),
        name: folderName,
        uri,
        imageCount: 0,
        lastScanned: Date.now(),
      };

      // scan the folder for images
      const imageCount = await scanFolder(newFolder, false);
      newFolder.imageCount = imageCount;

      const newFolders = [...folders, newFolder];
      setFolders(newFolders);
      saveFolders(newFolders);

      console.log(`Added folder: ${folderName} with ${imageCount} images`);

    } catch (error) {
      const err = error as Error;
      if ((err as any)?.message?.includes('cancelled')) {
        console.log('Folder selection cancelled');
      } else {
        console.error('Error adding folder:', err);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const removeFolder = async (folderId: string) => {
    // Find folder to get its name (album_title in DB)
    const folder = folders.find(f => f.id === folderId);

    // Update saved folders list
    const newFolders = folders.filter(f => f.id !== folderId);
    setFolders(newFolders);
    saveFolders(newFolders);

    // Remove images from in-memory state immediately
    setAllImages(prev => prev.filter(img => img.folderId !== folderId));

    // Also remove from database if we can map to album title
    try {
      if (folder?.name) {
        await database.deleteImagesByAlbum(folder.name);
      }
    } catch (err) {
      console.error('Failed to delete images for removed folder from database:', err);
    }

    // Notify parent that images/DB changed
    onImagesUpdated?.();
  };

  const rescanFolder = async (folderId: string) => {
    const folder = folders.find(f => f.id === folderId);
    if (folder) {
      await scanFolder(folder);
    }
  };

  return {
    folders,
    allImages,
    isLoading,
    addFolder,
    removeFolder,
    rescanFolder,
    hasPermission,
    requestPermissions,
  };
};
