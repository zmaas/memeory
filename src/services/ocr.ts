import TextRecognition from '@react-native-ml-kit/text-recognition';
import * as FileSystem from 'expo-file-system';
import Fuse from 'fuse.js';

interface OCRResult {
  text: string;
  confidence: number;
}

class OCRService {
  private isInitialized: boolean = false;

  async init(): Promise<void> {
    try {
      console.log('Initializing ML Kit Text Recognition...');
      // ML Kit doesn't need explicit initialization
      this.isInitialized = true;
      console.log('ML Kit Text Recognition initialized successfully');
    } catch (error) {
      console.error('Failed to initialize ML Kit:', error);
      this.isInitialized = false;
    }
  }

  isConfigured(): boolean {
    return this.isInitialized;
  }

  async extractText(imageUri: string): Promise<OCRResult> {
    if (!this.isConfigured()) {
      throw new Error('ML Kit OCR service not initialized');
    }

    try {
      // Convert image URI to a format ML Kit can handle
      let actualUri = imageUri;
      
      // Handle content:// URIs on Android
      if (imageUri.startsWith('content://')) {
        const tempUri = `${FileSystem.cacheDirectory}temp_ocr_image.jpg`;
        await FileSystem.copyAsync({
          from: imageUri,
          to: tempUri,
        });
        actualUri = tempUri;
      }

      console.log('Extracting text from:', actualUri);
      
      // Use ML Kit Text Recognition
      const result = await TextRecognition.recognize(actualUri);
      
      // Extract all text from the result
      const extractedText = result.text;
      
      // Calculate average confidence from blocks if available
      let totalConfidence = 0;
      let blockCount = 0;
      
      if (result.blocks && result.blocks.length > 0) {
        result.blocks.forEach(block => {
          if (block.confidence !== undefined) {
            totalConfidence += block.confidence;
            blockCount++;
          }
        });
      }
      
      const averageConfidence = blockCount > 0 ? totalConfidence / blockCount : 0.8;

      return {
        text: extractedText.trim(),
        confidence: averageConfidence
      };
    } catch (error) {
      console.error('Error extracting text:', error);
      throw new Error(`Failed to extract text: ${error.message}`);
    }
  }

  // Advanced fuzzy text search using Fuse.js
  searchText(query: string, texts: {id: string, text: string}[]): {id: string, similarity: number, text: string}[] {
    if (!query || query.length < 2) {
      return [];
    }

    // Configure Fuse.js for fuzzy searching
    const options = {
      keys: ['text'],
      includeScore: true,
      threshold: 0.6, // 0.0 = perfect match, 1.0 = match anything
      distance: 1000, // Maximum allowed distance for matching
      minMatchCharLength: 2,
      shouldSort: true,
      findAllMatches: true,
      ignoreLocation: true, // Don't consider position in string
      useExtendedSearch: true, // Enable extended search operators
    };

    const fuse = new Fuse(texts, options);
    const fuseResults = fuse.search(query);

    // Convert Fuse.js results to our format
    const results = fuseResults.map(result => ({
      id: result.item.id,
      text: result.item.text,
      similarity: 1 - (result.score || 0) // Convert score to similarity (higher is better)
    }));

    return results;
  }
}

export const ocrService = new OCRService();