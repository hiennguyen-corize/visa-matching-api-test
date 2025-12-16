import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import slugify from 'slugify';
import * as path from 'path';

const SIGNED_URL_EXPIRES_IN = 60; // 1 minute

export const getPresignedUrlFileS3 = async (key: string, isPublic: boolean) => {
  if (isPublic) {
    return key;
  }

  const s3Client = new S3Client();
  return getSignedUrl(
    s3Client,
    new GetObjectCommand({
      Bucket: process.env.AWS_BUCKET,
      Key: key,
    }),
    { expiresIn: SIGNED_URL_EXPIRES_IN },
  );
};

export function generateSafeFileName(originalName: string) {
  const ext = path.extname(originalName);
  const baseName = path.basename(originalName, ext);

  const slugSafe = slugify(baseName, { lower: true, strict: true });
  return {
    slugSafe: `${slugSafe}${ext}`,
    originalName: baseName,
  };
}
