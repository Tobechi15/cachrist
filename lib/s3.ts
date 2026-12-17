import { randomBytes } from "node:crypto";
import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

interface S3Config {
  bucket: string;
  region: string;
  endpoint?: string;
  accessKeyId: string;
  secretAccessKey: string;
  publicBaseUrl: string;
  forcePathStyle: boolean;
}

function readConfig(): S3Config {
  const bucket = process.env.S3_BUCKET;
  const accessKeyId = process.env.S3_ACCESS_KEY_ID;
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY;
  const region = process.env.S3_REGION || "us-east-1";
  const endpoint = process.env.S3_ENDPOINT?.trim() || undefined;
  const forcePathStyle = process.env.S3_FORCE_PATH_STYLE === "true";

  if (!bucket || !accessKeyId || !secretAccessKey) {
    throw new Error(
      "Object storage is not configured. Set S3_BUCKET, S3_REGION, S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY in .env.local.",
    );
  }

  let publicBaseUrl = process.env.S3_PUBLIC_BASE_URL?.trim().replace(/\/+$/, "") || "";
  if (!publicBaseUrl) {
    if (endpoint) {
      publicBaseUrl = forcePathStyle ? `${endpoint.replace(/\/+$/, "")}/${bucket}` : `https://${bucket}.${endpoint.replace(/^https?:\/\//, "")}`;
    } else {
      publicBaseUrl = `https://${bucket}.s3.${region}.amazonaws.com`;
    }
  }

  return { bucket, region, endpoint, accessKeyId, secretAccessKey, publicBaseUrl, forcePathStyle };
}

function getClient(config: S3Config): S3Client {
  return new S3Client({
    region: config.region,
    endpoint: config.endpoint,
    forcePathStyle: config.forcePathStyle,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
  });
}

const EXTENSION_BY_MIME: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/avif": ".avif",
  "image/gif": ".gif",
  "image/svg+xml": ".svg",
};

export async function uploadObject(input: {
  body: Uint8Array;
  contentType: string;
  folder: string;
  originalName: string;
}): Promise<{ key: string; url: string }> {
  const config = readConfig();
  const client = getClient(config);
  const fromName = input.originalName.toLowerCase().match(/\.[a-z0-9]{2,5}$/)?.[0];
  const ext = EXTENSION_BY_MIME[input.contentType] || fromName || ".jpg";
  const safeFolder = input.folder.replace(/[^a-z0-9/_-]/gi, "") || "general";
  const key = `${safeFolder}/${Date.now()}-${randomBytes(5).toString("hex")}${ext}`;

  await client.send(
    new PutObjectCommand({
      Bucket: config.bucket,
      Key: key,
      Body: input.body,
      ContentType: input.contentType,
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );

  return { key, url: `${config.publicBaseUrl}/${key}` };
}

export async function deleteObject(key: string): Promise<void> {
  const config = readConfig();
  const client = getClient(config);
  await client.send(new DeleteObjectCommand({ Bucket: config.bucket, Key: key }));
}
