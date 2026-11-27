import { ApiError } from '../utils/apiError.js';

export interface StorageUploadResult {
  url: string;
  key?: string;
  sizeBytes?: number;
}

export abstract class ImageStorageService {
  abstract validateImageUrl(url: string): boolean;
  abstract processImage(inputUrlOrPath: string): Promise<StorageUploadResult>;
}

export class DevelopmentImageStorageService extends ImageStorageService {
  private allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg'];
  private maxSizeBytes = 5 * 1024 * 1024; // 5 MB limit

  validateImageUrl(url: string): boolean {
    if (!url) return false;
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return false;
      }
      return true;
    } catch {
      return false;
    }
  }

  async processImage(inputUrl: string): Promise<StorageUploadResult> {
    if (!this.validateImageUrl(inputUrl)) {
      throw ApiError.badRequest('Invalid image URL provided. Must be a valid HTTP/HTTPS image endpoint.');
    }

    // Return structured storage metadata
    return {
      url: inputUrl,
      key: `dev-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
      sizeBytes: 1024 * 256, // Mock 256 KB
    };
  }
}

export const imageStorage = new DevelopmentImageStorageService();

/**
 * PRODUCTION STORAGE ADAPTER DOCUMENTATION:
 * 
 * To switch to AWS S3 or Cloudinary in production:
 * 
 * 1. Cloudinary Adapter:
 *    import { v2 as cloudinary } from 'cloudinary';
 *    cloudinary.config({ cloud_name: process.env.CLOUDINARY_CLOUD_NAME, ... });
 *    const result = await cloudinary.uploader.upload(fileStream);
 * 
 * 2. AWS S3 Adapter:
 *    import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
 *    const s3 = new S3Client({ region: process.env.AWS_REGION });
 *    await s3.send(new PutObjectCommand({ Bucket: ..., Key: ..., Body: fileBuffer }));
 */
