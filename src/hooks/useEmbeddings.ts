import { useEffect, useState } from 'react';
import { ALL_MINILM_L6_V2, ALL_MINILM_L6_V2_TOKENIZER, useTextEmbeddings } from 'react-native-executorch';
import { database } from '../services/database';
import { embeddingService } from '../services/embeddings';

export const useEmbeddings = () => {
    const model = useTextEmbeddings({
    modelSource: ALL_MINILM_L6_V2,
    tokenizerSource: ALL_MINILM_L6_V2_TOKENIZER,
    });
    const [isProcessing, setIsProcessing] = useState(false);
    const [processedCount, setProcessedCount] = useState(0);
    const [totalCount, setTotalCount] = useState(0);
    const [currentText, setCurrentText] = useState<string>('');

    useEffect(() => {
        console.log('Model state:', { 
            isReady: model.isReady, 
            error: model.error, 
            downloadProgress: model.downloadProgress 
        });
        
        if (model.isReady) {
            embeddingService.init(model);
        }
        updateStats();
    }, [model.isReady, model.error]);

    const getError = () => {
        if (model.error) {
            //if (model.error.includes('startsWith')) {
            //    return 'Model loading error: This app requires a development build with native modules. ExecuTorch models cannot run in Expo Go.';
            //}
            return `Model error: ${model.error}`;
        }
        return null;
    };

    const updateStats = async () => {
        try {
            const withEmbeddings = await database.getImagesWithEmbeddings();
            const withoutEmbeddings = await database.getImagesWithoutEmbeddings();
            
            setProcessedCount(withEmbeddings.length);
            setTotalCount(withEmbeddings.length + withoutEmbeddings.length);
        } catch (error) {
            console.error('Error updating embedding stats:', error);
        }
    };

    const processEmbeddings = async (batchSize: number = 5) => {
        if (!model.isReady) {
            throw new Error('Embedding model not ready');
        }

        setIsProcessing(true);

        try {
            while (true) {
                // Get batch of images without embeddings
                const imagesWithoutEmbeddings = await database.getImagesWithoutEmbeddings();
                
                if (imagesWithoutEmbeddings.length === 0) {
                    console.log('No more images to process for embeddings');
                    break;
                }

                const batch = imagesWithoutEmbeddings.slice(0, batchSize);

                for (const image of batch) {
                    try {
                        setCurrentText(image.filename);

                        // Generate embedding from OCR text
                        if (image.caption && image.caption.trim()) {
                            const embeddingResult = await embeddingService.generateEmbedding(image.caption);
                            
                            // Store embedding in database
                            await database.updateImageEmbedding(image.id, embeddingResult.embeddings.data);
                            
                            console.log(`Generated embedding for ${image.filename} (${embeddingResult.embeddings.length}D)`);
                        } else {
                            console.log(`Skipping ${image.filename} - no OCR text available`);
                        }

                        // Update stats
                        await updateStats();

                        // Small delay to prevent overwhelming the device
                        await new Promise(resolve => setTimeout(resolve, 100));

                    } catch (imageError) {
                        console.error(`Error processing embedding for ${image.filename}:`, imageError);
                        // Continue with next image
                    }
                }

                // If we processed fewer images than batch size, we're done
                if (batch.length < batchSize) {
                    break;
                }
            }

            console.log('Embedding processing complete');

        } catch (error) {
            console.error('Error in embedding processing:', error);
            throw error;
        } finally {
            setIsProcessing(false);
            setCurrentText('');
            await updateStats();
        }
    };

    const resetEmbeddings = async () => {
        const db = await database.init();
        await db.runAsync('UPDATE images SET embedding = NULL WHERE embedding IS NOT NULL');
        await updateStats();
    };

    const initializeEmbeddings = async () => {
        // This is now handled by the useTextEmbeddings hook automatically
        // Just wait for the model to be ready
        if (!model.isReady && !model.error) {
            console.log('Waiting for model to initialize...');
            return;
        }
        if (model.error) {
            throw new Error(model.error);
        }
        console.log('Model is ready');
    };

    return {
        isInitialized: model.isReady,
        isProcessing,
        processedCount,
        totalCount,
        currentText,
        error: getError(),
        downloadProgress: model.downloadProgress,
        progress: totalCount > 0 ? processedCount / totalCount : 0,
        processEmbeddings,
        resetEmbeddings,
        updateStats,
        initializeEmbeddings,
        model
    };
};