// Google Cloud Storage client for audio uploads

import { Storage, File } from '@google-cloud/storage';

export interface GCSConfig {
  bucketName: string;
  projectId: string;
  keyFilename?: string; // Path to service account key file
  credentials?: any; // Service account credentials object
}

export interface UploadResult {
  fileName: string;
  gcsUri: string;
  publicUrl: string;
  size: number;
}

export class GCSClient {
  private storage: Storage;
  private config: GCSConfig;

  constructor(config: GCSConfig) {
    this.config = config;
    
    // Initialize Google Cloud Storage
    this.storage = new Storage({
      projectId: config.projectId,
      keyFilename: config.keyFilename,
      credentials: config.credentials,
    });
  }

  /**
   * Upload audio blob to Google Cloud Storage
   */
  async uploadAudio(
    audioBlob: Blob,
    fileName: string,
    metadata?: Record<string, string>
  ): Promise<UploadResult> {
    try {
      const bucket = this.storage.bucket(this.config.bucketName);
      const file = bucket.file(fileName);

      // Convert blob to buffer
      const arrayBuffer = await audioBlob.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      // Upload file with metadata
      await file.save(buffer, {
        metadata: {
          contentType: audioBlob.type || 'audio/webm',
          metadata: metadata,
        },
        resumable: false, // For smaller files, use simple upload
      });

      return {
        fileName,
        gcsUri: `gs://${this.config.bucketName}/${fileName}`,
        publicUrl: `https://storage.googleapis.com/${this.config.bucketName}/${fileName}`,
        size: buffer.length,
      };

    } catch (error) {
      console.error('GCS upload error:', error);
      throw new Error(`Failed to upload to Google Cloud Storage: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Delete file from Google Cloud Storage
   */
  async deleteFile(fileName: string): Promise<void> {
    try {
      const bucket = this.storage.bucket(this.config.bucketName);
      const file = bucket.file(fileName);

      await file.delete();

    } catch (error) {
      console.error('GCS delete error:', error);
      // Don't throw if file doesn't exist
      if (error && typeof error === 'object' && 'code' in error && error.code !== 404) {
        throw new Error(`Failed to delete from Google Cloud Storage: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }
  }

  /**
   * Generate signed URL for temporary access
   */
  async generateSignedUrl(fileName: string, expirationMinutes: number = 60): Promise<string> {
    try {
      const bucket = this.storage.bucket(this.config.bucketName);
      const file = bucket.file(fileName);

      const expiration = new Date();
      expiration.setMinutes(expiration.getMinutes() + expirationMinutes);

      const [url] = await file.getSignedUrl({
        action: 'read',
        expires: expiration,
      });

      return url;

    } catch (error) {
      console.error('GCS signed URL error:', error);
      throw new Error(`Failed to generate signed URL: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Check if bucket exists and is accessible
   */
  async testConnection(): Promise<boolean> {
    try {
      const bucket = this.storage.bucket(this.config.bucketName);
      const [exists] = await bucket.exists();
      return exists;

    } catch (error) {
      console.error('GCS connection test failed:', error);
      return false;
    }
  }
}
