import OpenAI from 'openai';
import * as FileSystem from 'expo-file-system';

interface CaptionResult {
  caption: string;
  confidence: number;
}

class OpenAIService {
  private client: OpenAI | null = null;
  private apiKey: string | null = null;

  init(apiKey: string) {
    this.apiKey = apiKey;
    this.client = new OpenAI({
      apiKey: this.apiKey,
    });
  }

  isConfigured(): boolean {
    return this.client !== null && this.apiKey !== null;
  }

  async captionImage(imageUri: string): Promise<CaptionResult> {
    if (!this.client) {
      throw new Error('OpenAI client not initialized. Call init() first.');
    }

    try {
      // Convert image to base64
      const base64Image = await this.convertImageToBase64(imageUri);
      
      const response = await this.client.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Describe this image in detail. Focus on text content if present, main objects, actions, and context. Be concise but thorough. This is for semantic search, so include keywords that someone might search for."
              },
              {
                type: "image_url",
                image_url: {
                  url: `data:image/jpeg;base64,${base64Image}`,
                  detail: "low" // Use low detail for faster processing
                }
              }
            ]
          }
        ],
        max_tokens: 300,
      });

      const caption = response.choices[0]?.message?.content || 'No description available';
      
      return {
        caption,
        confidence: 0.8, // OpenAI doesn't provide confidence scores, so we use a default
      };
    } catch (error) {
      console.error('Error captioning image:', error);
      throw new Error(`Failed to caption image: ${error.message}`);
    }
  }

  private async convertImageToBase64(imageUri: string): Promise<string> {
    try {
      // For React Native, we need to handle different URI formats
      let actualUri = imageUri;
      
      // Handle content:// URIs on Android
      if (imageUri.startsWith('content://')) {
        // For content URIs, we'll need to copy to a temporary location first
        // This is a simplified approach - in production you might want more robust handling
        const tempUri = `${FileSystem.cacheDirectory}temp_image.jpg`;
        await FileSystem.copyAsync({
          from: imageUri,
          to: tempUri,
        });
        actualUri = tempUri;
      }

      // Convert to base64
      const base64 = await FileSystem.readAsStringAsync(actualUri, {
        encoding: FileSystem.EncodingType.Base64,
      });
      
      return base64;
    } catch (error) {
      console.error('Error converting image to base64:', error);
      throw new Error(`Failed to convert image to base64: ${error.message}`);
    }
  }

  async generateEmbedding(text: string): Promise<number[]> {
    if (!this.client) {
      throw new Error('OpenAI client not initialized. Call init() first.');
    }

    try {
      const response = await this.client.embeddings.create({
        model: "text-embedding-3-small",
        input: text,
      });

      return response.data[0].embedding;
    } catch (error) {
      console.error('Error generating embedding:', error);
      throw new Error(`Failed to generate embedding: ${error.message}`);
    }
  }

  async vectorSearch(queryEmbedding: number[], imageEmbeddings: {id: string, embedding: number[], caption: string}[]): Promise<{id: string, similarity: number, caption: string}[]> {
    // Simple cosine similarity calculation
    const results = imageEmbeddings.map(item => ({
      id: item.id,
      caption: item.caption,
      similarity: this.cosineSimilarity(queryEmbedding, item.embedding)
    }));

    // Sort by similarity (highest first)
    return results.sort((a, b) => b.similarity - a.similarity);
  }

  private cosineSimilarity(a: number[], b: number[]): number {
    if (a.length !== b.length) {
      throw new Error('Vectors must have the same length');
    }

    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < a.length; i++) {
      dotProduct += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }

    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }
}

export const openaiService = new OpenAIService();