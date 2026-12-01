/**
 * Azania DG & FAM Hub: Local Storage & Camera Image Upload Utility
 * Handles local file selection, device camera capture, validation (JPG, PNG, WEBP),
 * aspect ratio normalization, and client-side optimization for profiles, logos, and products.
 */

export interface ImageUploadResult {
  dataUrl: string;
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  width: number;
  height: number;
}

export class ImageUploadUtility {
  /**
   * Validates file format and size
   */
  public static validateImageFile(file: File, maxSizeBytes: number = 5 * 1024 * 1024): { valid: boolean; error?: string } {
    const validMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!validMimeTypes.includes(file.type.toLowerCase())) {
      return { 
        valid: false, 
        error: `Unsupported format "${file.type || 'unknown'}". Please upload JPG, PNG, or WEBP.` 
      };
    }
    if (file.size > maxSizeBytes) {
      const mb = (maxSizeBytes / (1024 * 1024)).toFixed(0);
      return { 
        valid: false, 
        error: `File is too large (${(file.size / (1024 * 1024)).toFixed(1)} MB). Maximum allowed size is ${mb} MB.` 
      };
    }
    return { valid: true };
  }

  /**
   * Reads a File from local storage and compresses/scales it to a target max dimension
   */
  public static async processLocalImage(
    file: File, 
    maxDimension: number = 600,
    quality: number = 0.85
  ): Promise<ImageUploadResult> {
    const validation = this.validateImageFile(file);
    if (!validation.valid) {
      throw new Error(validation.error);
    }

    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Failed to read file from local storage.'));
      reader.onload = (e) => {
        const rawDataUrl = e.target?.result as string;
        const img = new Image();
        img.onerror = () => reject(new Error('Failed to parse image data.'));
        img.onload = () => {
          let { width, height } = img;
          if (width > maxDimension || height > maxDimension) {
            if (width > height) {
              height = Math.round((height * maxDimension) / width);
              width = maxDimension;
            } else {
              width = Math.round((width * maxDimension) / height);
              height = maxDimension;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve({
              dataUrl: rawDataUrl,
              fileName: file.name,
              fileSizeBytes: file.size,
              mimeType: file.type,
              width: img.width,
              height: img.height
            });
            return;
          }

          ctx.drawImage(img, 0, 0, width, height);
          const compressedDataUrl = canvas.toDataURL(file.type || 'image/jpeg', quality);

          resolve({
            dataUrl: compressedDataUrl,
            fileName: file.name,
            fileSizeBytes: Math.round(compressedDataUrl.length * 0.75),
            mimeType: file.type || 'image/jpeg',
            width,
            height
          });
        };
        img.src = rawDataUrl;
      };
      reader.readAsDataURL(file);
    });
  }

  /**
   * Capture a snapshot from an active HTMLVideoElement stream
   */
  public static captureVideoSnapshot(
    videoElement: HTMLVideoElement,
    targetDimension: number = 600
  ): string {
    const canvas = document.createElement('canvas');
    let width = videoElement.videoWidth || 640;
    let height = videoElement.videoHeight || 480;

    // Scale down if needed
    if (width > targetDimension || height > targetDimension) {
      if (width > height) {
        height = Math.round((height * targetDimension) / width);
        width = targetDimension;
      } else {
        width = Math.round((width * targetDimension) / height);
        height = targetDimension;
      }
    }

    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(videoElement, 0, 0, width, height);
      return canvas.toDataURL('image/jpeg', 0.85);
    }
    return '';
  }
}
