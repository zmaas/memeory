import { useTextEmbeddings, ALL_MINILM_L6_V2 } from 'react-native-executorch';

interface EmbeddingVector {
    data: number[];
    length: number;
}

interface EmbeddingResult {
    embeddings: EmbeddingVector;
    tokenCount: number;
}

class EmbeddingService {
    private model: any = null;
    private isInitialized = false;

    init(model: any): void {
        this.model = model;
        this.isInitialized = model.isReady;
        if (this.isInitialized) {
            console.log('Embedding service initialized with ALL_MINILM_L6_V2');
        }
    }

    isReady(): boolean {
        return this.model?.isReady || false;
    }

    getError(): string | null {
        return this.model?.error || null;
    }

    getDownloadProgress(): number {
        return this.model?.downloadProgress || 0;
    }

    async generateEmbedding(text: string): Promise<EmbeddingResult> {
        if (!this.model?.isReady) {
            throw new Error('Embedding model not ready');
        }

        try {
            // Clean and prepare text
            const cleanText = text.trim();
            if (!cleanText) {
                throw new Error('Empty text provided');
            }

            // Generate embeddings using the model.forward method
            const embedding = await this.model.forward(cleanText);
            
            return {
                embeddings: {
                    data: Array.from(embedding),
                    length: embedding.length
                },
                tokenCount: cleanText.split(' ').length
            };
        } catch (error) {
            console.error('Error generating embedding:', error);
            throw new Error(`Embedding generation failed: ${error.message}`);
        }
    }

    async generateBatchEmbeddings(texts: string[]): Promise<EmbeddingResult[]> {
        const results: EmbeddingResult[] = [];
        
        for (const text of texts) {
            try {
                const result = await this.generateEmbedding(text);
                results.push(result);
            } catch (error) {
                console.error(`Error processing text: ${text}`, error);
                // Push a zero vector as fallback
                results.push({
                    embeddings: {
                        data: new Array(384).fill(0), // ALL_MINILM_L6_V2 has 384 dimensions
                        length: 384
                    },
                    tokenCount: 0
                });
            }
        }
        
        return results;
    }

    calculateCosineSimilarity(vectorA: Float32Array | number[], vectorB: Float32Array | number[]): number {
        if (vectorA.length !== vectorB.length) {
            throw new Error('Vectors must have the same length');
        }

        let dotProduct = 0;
        let normA = 0;
        let normB = 0;

        for (let i = 0; i < vectorA.length; i++) {
            dotProduct += vectorA[i] * vectorB[i];
            normA += vectorA[i] * vectorA[i];
            normB += vectorB[i] * vectorB[i];
        }

        if (normA === 0 || normB === 0) {
            return 0; // Handle zero vectors
        }

        return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
    }

    async searchSimilar(
        queryText: string, 
        candidates: Array<{ id: string; text: string; embedding?: number[] }>
    ): Promise<Array<{ id: string; similarity: number; text: string }>> {
        if (!candidates.length) {
            return [];
        }

        // Generate embedding for query
        const queryEmbedding = await this.generateEmbedding(queryText);
        
        const results = [];

        for (const candidate of candidates) {
            try {
                let candidateEmbedding: number[];
                
                if (candidate.embedding && candidate.embedding.length > 0) {
                    // Use existing embedding
                    candidateEmbedding = candidate.embedding;
                } else {
                    // Generate new embedding
                    const embeddingResult = await this.generateEmbedding(candidate.text);
                    candidateEmbedding = embeddingResult.embeddings.data;
                }

                const similarity = this.calculateCosineSimilarity(
                    queryEmbedding.embeddings.data,
                    candidateEmbedding
                );

                results.push({
                    id: candidate.id,
                    similarity,
                    text: candidate.text
                });
            } catch (error) {
                console.error(`Error processing candidate ${candidate.id}:`, error);
                // Add with zero similarity as fallback
                results.push({
                    id: candidate.id,
                    similarity: 0,
                    text: candidate.text
                });
            }
        }

        // Sort by similarity (highest first) and filter out very low scores
        return results
            .filter(result => result.similarity > 0.1) // Minimum threshold
            .sort((a, b) => b.similarity - a.similarity);
    }

    isConfigured(): boolean {
        return this.model?.isReady || false;
    }

    async cleanup(): Promise<void> {
        // Model cleanup is handled by the hook
        this.model = null;
        this.isInitialized = false;
    }
}

export const embeddingService = new EmbeddingService();