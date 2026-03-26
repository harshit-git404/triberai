import { Injectable, Logger } from '@nestjs/common';
import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';

@Injectable()
export class CloudinaryService {
  private readonly logger = new Logger(CloudinaryService.name);

  constructor() {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });
  }

  /**
   * Upload a user avatar.
   * Stored at: socialai/avatars/<userId>
   * Re-uploading with the same userId overwrites the old image (no orphaned files).
   */
  async uploadAvatar(userId: string, buffer: Buffer): Promise<string> {
    return this.uploadBuffer(buffer, {
      folder: 'socialai/avatars',
      public_id: userId,
      overwrite: true,
      transformation: [
        { width: 400, height: 400, crop: 'fill', gravity: 'face' },
        { quality: 'auto', fetch_format: 'auto' },
      ],
    });
  }

  /**
   * Upload an event cover image.
   * Stored at: socialai/events/<eventId>
   * Re-uploading with the same eventId overwrites the old image (no orphaned files).
   */
  async uploadEventImage(eventId: string, buffer: Buffer): Promise<string> {
    return this.uploadBuffer(buffer, {
      folder: 'socialai/events',
      public_id: eventId,
      overwrite: true,
      transformation: [
        { width: 1200, height: 630, crop: 'fill' },
        { quality: 'auto', fetch_format: 'auto' },
      ],
    });
  }

  private uploadBuffer(
    buffer: Buffer,
    options: Record<string, unknown>,
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { resource_type: 'image', ...options },
        (error, result: UploadApiResponse | undefined) => {
          if (error) {
            this.logger.error('Cloudinary upload failed', error);
            return reject(error);
          }
          resolve(result!.secure_url);
        },
      );
      stream.end(buffer);
    });
  }
}
