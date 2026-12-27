import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { v2 as cloudinary } from 'cloudinary';
import { v4 as uuidv4 } from 'uuid';
import { env } from '../config/env.js';
import { detectImageSignature } from '../middleware/upload.js';
import { AppError } from '../utils/http.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOADS_DIR = path.resolve(__dirname, '../../uploads');

if (env.cloudinaryEnabled) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
  });
}

export async function storeImage(file) {
  if (!file || !file.buffer) {
    throw new AppError('No image file provided.', 400);
  }

  const detected = detectImageSignature(file.buffer);
  if (!detected) {
    throw new AppError('Invalid image file signature. Upload a genuine JPEG, PNG, WebP, or AVIF file.', 400);
  }

  if (env.cloudinaryEnabled) {
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: 'paint-and-power',
          resource_type: 'image',
        },
        (error, res) => {
          if (error) return reject(error);
          return resolve(res);
        }
      );
      stream.end(file.buffer);
    });
    return {
      url: result.secure_url,
      provider: 'cloudinary',
      publicId: result.public_id,
    };
  }

  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  const filename = `${Date.now()}-${uuidv4()}.${detected.ext}`;
  const fullPath = path.join(UPLOADS_DIR, filename);
  await fs.writeFile(fullPath, file.buffer);

  return {
    url: `/uploads/${filename}`,
    provider: 'local',
    filename,
  };
}
