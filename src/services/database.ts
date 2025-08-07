import * as SQLite from 'expo-sqlite';

export interface ImageRecord {
  id: string; // sha256 hash of the image file contents
  uri: string;
  filename: string;
  album_title: string;
  caption?: string;
  embedding?: string; // JSON string of float array
  processed_at?: number;
}

class DatabaseService {
  private db: SQLite.SQLiteDatabase | null = null;
  private initPromise: Promise<SQLite.SQLiteDatabase> | null = null;

  async init() {
    if (this.db) return this.db;

    // Prevent multiple initialization attempts
    if (this.initPromise) {
      return await this.initPromise;
    }

    this.initPromise = this.initializeDatabase();
    this.db = await this.initPromise;
    this.initPromise = null;

    return this.db;
  }

  private async initializeDatabase(): Promise<SQLite.SQLiteDatabase> {
    try {
      console.log('Initializing database...');
      const db = await SQLite.openDatabaseAsync('heystack.db');

      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS images (
          id TEXT PRIMARY KEY,
          uri TEXT NOT NULL,
          filename TEXT NOT NULL,
          album_title TEXT NOT NULL,
          caption TEXT,
          embedding TEXT,
          processed_at INTEGER,
          created_at INTEGER DEFAULT (strftime('%s', 'now'))
        );
      `);

      await db.execAsync(`
        CREATE INDEX IF NOT EXISTS idx_images_album ON images(album_title);
        CREATE INDEX IF NOT EXISTS idx_images_processed ON images(processed_at);
        CREATE INDEX IF NOT EXISTS idx_images_caption ON images(caption);
      `);

      console.log('Database initialized successfully');
      return db;
    } catch (error) {
      console.error('Error initializing database:', error);
      throw error;
    }
  }

  /**
   * Insert or update image metadata keyed by content hash ID without
   * overwriting processed fields (caption/embedding/processed_at).
   * - Performs INSERT OR IGNORE to avoid replacing processed rows
   * - If row exists:
   *    - If processed_at IS NOT NULL: only update uri/filename/album_title
   *    - If not processed: update uri/filename/album_title (safe) and leave others as is
   */
  async insertImage(image: ImageRecord): Promise<void> {
    try {
      const db = await this.init();
      const createdAt = Date.now();

      console.log(`Upserting image by hash id: ${image.id} - ${image.filename}`);

      // First try to insert if not exists (never replace to avoid wiping processed data)
      await db.runAsync(
        `INSERT OR IGNORE INTO images 
         (id, uri, filename, album_title, caption, embedding, processed_at, created_at) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          image.id,
          image.uri,
          image.filename,
          image.album_title,
          image.caption || null,
          image.embedding || null,
          image.processed_at || null,
          createdAt
        ]
      );

      // Fetch existing row to know processing state
      const existing = await db.getFirstAsync<ImageRecord & { created_at?: number }>(
        `SELECT id, uri, filename, album_title, caption, embedding, processed_at, created_at 
         FROM images WHERE id = ?`,
        [image.id]
      );

      if (!existing) {
        console.log(`Inserted new image record for ${image.filename}`);
        return;
      }

      // Always keep latest path metadata (uri/filename/album_title) current
      // but do NOT clobber caption/embedding/processed_at if already set.
      await db.runAsync(
        `UPDATE images
         SET uri = ?, filename = ?, album_title = ?
         WHERE id = ?`,
        [image.uri, image.filename, image.album_title, image.id]
      );

      console.log(
        existing.processed_at
          ? `Existing image already processed; metadata refreshed for ${image.filename}`
          : `Existing image not processed; metadata refreshed for ${image.filename}`
      );
    } catch (error) {
      console.error('Error inserting image:', error);
      throw error;
    }
  }

  async updateImageCaption(id: string, caption: string, embedding?: string | null): Promise<void> {
    try {
        const db = await this.init();
        const timestamp = Date.now();

        console.log(`Updating caption for image ${id}: "${caption.substring(0, 50)}..."`);

        const result = await db.runAsync(
            `UPDATE images 
             SET caption = ?, embedding = ?, processed_at = ?
             WHERE id = ?`,
            [caption, embedding || null, timestamp, id]
        );

        console.log(`Update result for ${id}:`, result);
        
        // Verify the update worked
        const updated = await db.getFirstAsync(
            `SELECT id, caption, processed_at FROM images WHERE id = ?`,
            [id]
        );
        console.log(`Verification query result:`, updated);
        
    } catch (error) {
        console.error(`Error updating caption for image ${id}:`, error);
        throw error;
    }
}

  async updateImageEmbedding(id: string, embedding: number[]): Promise<void> {
    const db = await this.init();

    await db.runAsync(
      `UPDATE images 
       SET embedding = ? 
       WHERE id = ?`,
      [JSON.stringify(embedding), id]
    );
  }

  async getImagesWithEmbeddings(): Promise<ImageRecord[]> {
    const db = await this.init();

    const result = await db.getAllAsync<ImageRecord>(
      `SELECT * FROM images 
       WHERE embedding IS NOT NULL AND embedding != '' AND embedding != 'null'
       ORDER BY created_at DESC`
    );

    return result.map(record => ({
      ...record,
      embedding: record.embedding ? JSON.parse(record.embedding) : undefined
    }));
  }

  async getImagesWithoutEmbeddings(): Promise<ImageRecord[]> {
    const db = await this.init();

    const result = await db.getAllAsync<ImageRecord>(
      `SELECT * FROM images 
       WHERE caption IS NOT NULL AND caption != '' 
       AND (embedding IS NULL OR embedding = '' OR embedding = 'null')
       ORDER BY created_at ASC`
    );

    return result;
  }

  async getUnprocessedImages(limit: number = 50): Promise<ImageRecord[]> {
    const db = await this.init();

    const result = await db.getAllAsync<ImageRecord>(
      `SELECT * FROM images 
       WHERE processed_at IS NULL
       ORDER BY created_at ASC 
       LIMIT ?`,
      [limit]
    );

    console.log(`Found ${result.length} unprocessed images`);
    return result;
  }

  async getAllImages(): Promise<ImageRecord[]> {
    const db = await this.init();

    const result = await db.getAllAsync<ImageRecord>(
      `SELECT * FROM images ORDER BY created_at DESC`
    );

    return result;
  }

  async searchImages(query: string): Promise<ImageRecord[]> {
    const db = await this.init();

    if (!query || query.trim().length === 0) {
      return [];
    }

    const searchTerm = `%${query.trim()}%`;

    // Simple text search - search captions and filenames
    const result = await db.getAllAsync<ImageRecord>(
      `SELECT * FROM images 
       WHERE (
         (caption IS NOT NULL AND caption LIKE ?) OR
         (filename IS NOT NULL AND filename LIKE ?)
       )
       ORDER BY created_at DESC`,
      [searchTerm, searchTerm]
    );

    console.log(`Search for "${query}" returned ${result.length} results`);
    return result;
  }

  async getImagesByAlbum(albumTitle: string): Promise<ImageRecord[]> {
    const db = await this.init();

    const result = await db.getAllAsync<ImageRecord>(
      `SELECT * FROM images 
       WHERE album_title = ? 
       ORDER BY created_at DESC`,
      [albumTitle]
    );

    return result;
  }

  async deleteImage(id: string): Promise<void> {
    const db = await this.init();

    await db.runAsync(`DELETE FROM images WHERE id = ?`, [id]);
  }

  /**
   * Delete all images that belong to an album/folder by its title.
   * This is used when a folder is removed by the user.
   */
  async deleteImagesByAlbum(albumTitle: string): Promise<void> {
    const db = await this.init();
    await db.runAsync(`DELETE FROM images WHERE album_title = ?`, [albumTitle]);
  }

  async getProcessingStats(): Promise<{ total: number; processed: number }> {
    try {
      console.log('Getting processing stats...');
      const db = await this.init();
      console.log('Database initialized for stats');

      const totalResult = await db.getFirstAsync<{ count: number }>(
        `SELECT COUNT(*) as count FROM images`
      );
      console.log('Total query result:', totalResult);

      const processedResult = await db.getFirstAsync<{ count: number }>(
        `SELECT COUNT(*) as count FROM images WHERE processed_at IS NOT NULL`
      );
      console.log('Processed query result:', processedResult);

      const stats = {
        total: totalResult?.count || 0,
        processed: processedResult?.count || 0,
      };

      console.log('Returning stats:', stats);
      return stats;
    } catch (error) {
      console.error('Error getting processing stats:', error);
      return { total: 0, processed: 0 };
    }
  }

  async testDatabase(): Promise<boolean> {
    try {
      console.log('Testing database connection...');
      const db = await this.init();
      await db.getFirstAsync('SELECT 1 as test');

      // Test table structure
      const tableInfo = await db.getAllAsync('PRAGMA table_info(images)');
      console.log('Images table structure:', tableInfo);

      console.log('Database test successful');
      return true;
    } catch (error) {
      console.error('Database test failed:', error);
      return false;
    }
  }

  async debugDatabase(): Promise<void> {
    try {
      const db = await this.init();

      // Get sample data
      const sampleImages = await db.getAllAsync('SELECT id, filename, caption, processed_at FROM images LIMIT 10');
      console.log('Sample images in database:', sampleImages);

      // Get processing stats
      const stats = await this.getProcessingStats();
      console.log('Processing stats:', stats);

      // Count images with captions
      const captionCount = await db.getFirstAsync('SELECT COUNT(*) as count FROM images WHERE caption IS NOT NULL AND caption != ""');
      console.log('Images with captions:', captionCount);

    } catch (error) {
      console.error('Debug database error:', error);
    }
  }
}

export const database = new DatabaseService();
