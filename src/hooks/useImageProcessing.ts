import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useEffect, useState } from 'react';
import { database } from '../services/database';
import { ocrService } from '../services/ocr';

export const useImageProcessing = () => {
    const [processedCount, setProcessedCount] = useState(0);
    const [totalCount, setTotalCount] = useState(0);
    const [isProcessing, setIsProcessing] = useState(false);
    const [currentImage, setCurrentImage] = useState<string>('');
    const [isConfigured, setIsConfigured] = useState(false);

    useEffect(() => {
        // Initialize OCR service first, then update stats
        const init = async () => {
            await configureOCR();
            await updateStats();
        };
        init();
    }, []);

    // Allow external hooks to push progress during scans
    const setTotalCountExternal = (count: number | ((prev: number) => number)) => {
        setTotalCount(typeof count === 'function' ? (count as (p: number) => number)(totalCount) : count);
    };
    const incrementProcessedExternal = (delta: number = 1) => {
        setProcessedCount(prev => prev + delta);
    };

    const updateStats = async () => {
        try {
            // Add a small delay to ensure database operations are complete
            await new Promise(resolve => setTimeout(resolve, 200));
            const stats = await database.getProcessingStats();
            console.log('updateStats received:', stats);
            setTotalCount(stats.total);
            setProcessedCount(stats.processed);
        } catch (error) {
            console.error('Error updating stats:', error);
            // Set fallback values to prevent UI issues
            setTotalCount(0);
            setProcessedCount(0);
        }
    };

    const configureOCR = async () => {
        await ocrService.init();
        setIsConfigured(ocrService.isConfigured());
    };

    const processImages = async (batchSize: number = 10) => {
        if (!isConfigured) {
            throw new Error('OCR service not configured');
        }

        setIsProcessing(true);
        
        // Reset counters at start of processing
        await updateStats();
        
        let processed = 0;

        try {
            // Keep screen awake during processing
            await activateKeepAwakeAsync();
            while (true) {
                // Get batch of unprocessed images
                const unprocessedImages = await database.getUnprocessedImages(batchSize);
                
                if (unprocessedImages.length === 0) {
                    console.log('No more images to process');
                    break;
                }

                for (const image of unprocessedImages) {
                    try {
                        setCurrentImage(image.filename);

                        // Double-check skip: if processed_at got set meanwhile, skip
                        if ((image as any).processed_at) {
                            console.log(`Skipping already processed image: ${image.filename}`);
                            continue;
                        }

                        // Extract text using OCR
                        const ocrResult = await ocrService.extractText(image.uri);
                        
                        // Store in database (no embedding for now, just text)
                        await database.updateImageCaption(
                            image.id, // id is the sha256 hash, assigned at insert time
                            ocrResult.text,
                            null // No embedding for now
                        );

                        processed++;
                        // Update processed count incrementally for progress display
                        setProcessedCount(prevCount => prevCount + 1);

                        console.log(`Processed ${image.filename}: ${ocrResult.text}`);

                        // Small delay to avoid overwhelming the device
                        await new Promise(resolve => setTimeout(resolve, 500));
                        
                    } catch (imageError) {
                        console.error(`Error processing image ${image.filename}:`, imageError);
                        // Continue with next image
                    }
                }

                // If we processed fewer images than requested, we're done
                if (unprocessedImages.length < batchSize) {
                    break;
                }
            }

            console.log(`Processing complete. Processed ${processed} images.`);
            
        } catch (error) {
            console.error('Error in batch processing:', error);
            throw error;
        } finally {
            // Deactivate keep awake when processing is complete
            deactivateKeepAwake();
            setIsProcessing(false);
            setCurrentImage('');
            await updateStats();
        }
    };

    const resetProcessing = async () => {
        // This would reset all processing status - use with caution
        const db = await database.init();
        await db.runAsync('UPDATE images SET caption = NULL, embedding = NULL, processed_at = NULL');
        await updateStats();
    };


    return { 
        processedCount, 
        totalCount,
        isProcessing, 
        currentImage,
        isConfigured,
        processImages,
        configureOCR,
        updateStats,
        resetProcessing,
        // new external progress controls
        setTotalCount: setTotalCountExternal,
        incrementProcessed: incrementProcessedExternal,
        progress: totalCount > 0 ? processedCount / totalCount : 0
    };
};

export default useImageProcessing;
