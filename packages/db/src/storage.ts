import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { getStorageRoot } from "@dpp/configuration";

export type BucketKind = "internal-captures" | "public-assets";

export interface StoredAssetMeta {
  bucket: BucketKind;
  key: string;
  absolutePath: string;
  byteSize: number;
  sha256: string;
  mimeType: string;
}

function sanitizeKey(key: string): string {
  const cleaned = key.replace(/\\/g, "/").replace(/^\/+/, "");
  if (cleaned.includes("..")) {
    throw new Error(`Invalid storage key containing traversal sequence: ${key}`);
  }
  return cleaned;
}

export function getBucketRoot(bucket: BucketKind): string {
  const root = path.resolve(getStorageRoot(), bucket);
  fs.mkdirSync(root, { recursive: true });
  return root;
}

export function resolveStoragePath(bucket: BucketKind, key: string): string {
  const bucketRoot = getBucketRoot(bucket);
  const safeKey = sanitizeKey(key);
  const resolved = path.resolve(bucketRoot, safeKey);
  if (!resolved.startsWith(bucketRoot + path.sep) && resolved !== bucketRoot) {
    throw new Error(`Resolved path escapes bucket boundary: ${key}`);
  }
  return resolved;
}

export function writePrivateAsset(
  key: string,
  data: Buffer | string,
  mimeType: string
): StoredAssetMeta {
  const abs = resolveStoragePath("internal-captures", key);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  const buf = typeof data === "string" ? Buffer.from(data, "utf8") : data;
  fs.writeFileSync(abs, buf);
  const sha256 = crypto.createHash("sha256").update(buf).digest("hex");
  return {
    bucket: "internal-captures",
    key: sanitizeKey(key),
    absolutePath: abs,
    byteSize: buf.byteLength,
    sha256,
    mimeType,
  };
}

export function readPrivateAsset(key: string): { buffer: Buffer; mimeType: string } | null {
  const abs = resolveStoragePath("internal-captures", key);
  if (!fs.existsSync(abs)) return null;
  const buffer = fs.readFileSync(abs);
  const ext = path.extname(abs).toLowerCase();
  const mimeType =
    ext === ".webp"
      ? "image/webp"
      : ext === ".png"
        ? "image/png"
        : ext === ".jpg" || ext === ".jpeg"
          ? "image/jpeg"
          : ext === ".gif"
            ? "image/gif"
            : ext === ".avif"
              ? "image/avif"
              : ext === ".mp4"
                ? "video/mp4"
                : ext === ".mov"
                  ? "video/quicktime"
                  : ext === ".json"
                    ? "application/json"
                    : ext === ".webm"
                      ? "video/webm"
                      : "application/octet-stream";
  return { buffer, mimeType };
}
