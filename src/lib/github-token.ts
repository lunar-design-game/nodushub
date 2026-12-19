import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

function encryptionKey() {
  const raw = process.env.GITHUB_TOKEN_ENCRYPTION_KEY;
  if (!raw) throw new Error("GITHUB_TOKEN_ENCRYPTION_KEY is not configured.");
  const key = Buffer.from(raw, "base64");
  if (key.length !== 32) throw new Error("GITHUB_TOKEN_ENCRYPTION_KEY must be a base64-encoded 32-byte key.");
  return key;
}

export function encryptGitHubToken(token: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return { accessTokenEnc: encrypted.toString("base64"), tokenIv: iv.toString("base64"), tokenTag: cipher.getAuthTag().toString("base64") };
}

export function decryptGitHubToken(account: { accessTokenEnc: string; tokenIv: string; tokenTag: string }) {
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(account.tokenIv, "base64"));
  decipher.setAuthTag(Buffer.from(account.tokenTag, "base64"));
  return Buffer.concat([decipher.update(Buffer.from(account.accessTokenEnc, "base64")), decipher.final()]).toString("utf8");
}
