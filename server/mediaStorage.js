import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export function getMediaStorageDriver() {
  if (
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  ) {
    return 'cloudinary';
  }
  if (
    process.env.S3_ENDPOINT &&
    process.env.S3_BUCKET &&
    process.env.S3_ACCESS_KEY_ID &&
    process.env.S3_SECRET_ACCESS_KEY &&
    process.env.S3_PUBLIC_BASE_URL
  ) {
    return 's3';
  }
  return 'local';
}

export function signCloudinaryParams({ folder = 'pulsay', timestamp, apiSecret }) {
  const toSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
  return crypto.createHash('sha1').update(toSign).digest('hex');
}

function hmacSha256(key, data) {
  return crypto.createHmac('sha256', key).update(data).digest();
}

export function buildS3SigV4Headers({
  endpoint,
  region = 'auto',
  bucket,
  objectKey,
  mimeType,
  payloadBuffer,
  accessKeyId,
  secretAccessKey,
  now = new Date(),
}) {
  const parsed = new URL(endpoint);
  const host = parsed.host;
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const payloadHash = crypto.createHash('sha256').update(payloadBuffer).digest('hex');
  const cleanKey = objectKey.replace(/^\/+/, '');
  const basePath = parsed.pathname.replace(/\/+$/, '');
  const canonicalUri = `${basePath}/${bucket}/${cleanKey}`
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');

  const canonicalHeaders =
    `content-type:${mimeType}\n` +
    `host:${host}\n` +
    `x-amz-content-sha256:${payloadHash}\n` +
    `x-amz-date:${amzDate}\n`;
  const signedHeaders = 'content-type;host;x-amz-content-sha256;x-amz-date';

  const canonicalRequest = [
    'PUT',
    canonicalUri,
    '',
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join('\n');

  const credentialScope = `${dateStamp}/${region}/s3/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    crypto.createHash('sha256').update(canonicalRequest).digest('hex'),
  ].join('\n');

  const kDate = hmacSha256(`AWS4${secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, 's3');
  const kSigning = hmacSha256(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  const authorization =
    `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}, ` +
    `SignedHeaders=${signedHeaders}, Signature=${signature}`;

  return {
    targetUrl: `${parsed.origin}${canonicalUri}`,
    headers: {
      'Content-Type': mimeType,
      'x-amz-content-sha256': payloadHash,
      'x-amz-date': amzDate,
      Authorization: authorization,
    },
  };
}

export async function uploadMediaBuffer({ buffer, dataUri, safeName, mimeType, uploadsDir, req }) {
  const driver = getMediaStorageDriver();

  if (driver === 'cloudinary') {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;
    const folder = process.env.CLOUDINARY_FOLDER || 'pulsay';
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = signCloudinaryParams({ folder, timestamp, apiSecret });

    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        file: dataUri,
        api_key: apiKey,
        timestamp,
        folder,
        signature,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.error) {
      throw new Error(data?.error?.message || 'Error subiendo archivo a Cloudinary');
    }
    return { url: data.secure_url, provider: 'cloudinary' };
  }

  if (driver === 's3') {
    const objectKey = `pulsay/${safeName}`;
    const { targetUrl, headers } = buildS3SigV4Headers({
      endpoint: process.env.S3_ENDPOINT,
      region: process.env.S3_REGION || 'auto',
      bucket: process.env.S3_BUCKET,
      objectKey,
      mimeType,
      payloadBuffer: buffer,
      accessKeyId: process.env.S3_ACCESS_KEY_ID,
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
    });

    const res = await fetch(targetUrl, {
      method: 'PUT',
      headers,
      body: buffer,
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Error subiendo archivo a S3/R2 (${res.status}): ${errText.slice(0, 120)}`);
    }
    const publicBase = process.env.S3_PUBLIC_BASE_URL.replace(/\/+$/, '');
    return { url: `${publicBase}/${objectKey}`, provider: 's3' };
  }

  fs.mkdirSync(uploadsDir, { recursive: true });
  fs.writeFileSync(path.join(uploadsDir, safeName), buffer);
  const hostUrl = `${req.protocol}://${req.get('host')}`;
  return { url: `${hostUrl}/uploads/${safeName}`, provider: 'local' };
}
