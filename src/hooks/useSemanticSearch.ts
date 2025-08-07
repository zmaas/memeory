import { useCallback, useState } from 'react';
import { database, ImageRecord } from '../services/database';

interface SearchResult extends ImageRecord {
  relevanceScore?: number;
}

export const useSemanticSearch = () => {
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Simplified, reliable search that works after app restarts.
  // Uses SQLite LIKE query only; no dependency on OCR/embedding services.
  const performSearch = useCallback(async (query: string) => {
    const q = query.trim();
    if (!q) {
      setSearchResults([]);
      setSearchQuery('');
      return;
    }

    setIsSearching(true);
    setSearchQuery(q);

    try {
      console.log(`Performing text search for: "${q}"`);
      
      // Ensure database is initialized before searching
      await database.init();
      const textResults = await database.searchImages(q);

      const mapped: SearchResult[] = textResults.map(result => ({
        ...result,
        relevanceScore: 100, // basic text search; no similarity provided
      }));

      setSearchResults(mapped);
      console.log(`Found ${mapped.length} text search matches for "${q}"`);
    } catch (error) {
      console.error('Error performing text search:', error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  }, []);

  const clearSearch = useCallback(() => {
    setSearchResults([]);
    setSearchQuery('');
  }, []);

  const searchByAlbum = useCallback(async (albumTitle: string) => {
    setIsSearching(true);
    setSearchQuery(`album:${albumTitle}`);

    try {
      // Ensure database is initialized before searching
      await database.init();
      const albumResults = await database.getImagesByAlbum(albumTitle);
      setSearchResults(albumResults);
      console.log(`Found ${albumResults.length} images in album "${albumTitle}"`);
    } catch (error) {
      console.error('Error searching by album:', error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  }, []);

  return {
    searchResults,
    isSearching,
    searchQuery,
    // maintain the same API consumed by SearchScreen
    useSemanticMode: false,
    performSearch,
    clearSearch,
    searchByAlbum,
    toggleSearchMode: () => {},
    hasResults: searchResults.length > 0,
    isSemanticReady: false,
  };
};
