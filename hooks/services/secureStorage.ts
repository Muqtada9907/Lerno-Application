import * as CryptoJS from "crypto-js";
import * as FileSystem from "expo-file-system/legacy";

/**
 * Secure storage helper for encrypting/decrypting downloaded video files
 */

/**
 * Generate encryption key from user ID
 * Uses a combination of userId and app identifier for key derivation
 */
function getEncryptionKey(userId: string): string {
  // Use a combination of userId and a constant salt
  // In production, consider using a more secure key derivation (PBKDF2, etc.)
  return `video_download_key_${userId}_lerno_app`;
}

/**
 * Encrypt text/string data
 */
export async function encryptFile(
  data: string,
  userId: string,
): Promise<string> {
  try {
    const key = getEncryptionKey(userId);
    const encrypted = CryptoJS.AES.encrypt(data, key).toString();
    return encrypted;
  } catch (error) {
    console.error("Error encrypting file:", error);
    throw error;
  }
}

/**
 * Decrypt text/string data
 */
export async function decryptFile(
  encryptedData: string,
  userId: string,
): Promise<string> {
  try {
    const key = getEncryptionKey(userId);
    const decrypted = CryptoJS.AES.decrypt(encryptedData, key);
    const decryptedString = decrypted.toString(CryptoJS.enc.Utf8);
    if (!decryptedString) {
      throw new Error("Decryption failed - invalid key or corrupted data");
    }
    return decryptedString;
  } catch (error) {
    console.error("Error decrypting file:", error);
    throw error;
  }
}

/**
 * Encrypt binary data (for video files)
 * Converts binary data to base64, encrypts, and returns as base64 string
 */
export async function encryptBinaryFile(
  data: string, // base64 encoded binary data
  userId: string,
): Promise<string> {
  try {
    const key = getEncryptionKey(userId);
    const encrypted = CryptoJS.AES.encrypt(data, key).toString();
    return encrypted;
  } catch (error) {
    console.error("Error encrypting binary file:", error);
    throw error;
  }
}

/**
 * Decrypt binary data (for video files)
 * Returns base64 encoded binary data
 */
export async function decryptBinaryFile(
  encryptedData: string,
  userId: string,
): Promise<string> {
  try {
    const key = getEncryptionKey(userId);
    const decrypted = CryptoJS.AES.decrypt(encryptedData, key);
    const decryptedString = decrypted.toString(CryptoJS.enc.Utf8);
    if (!decryptedString) {
      throw new Error("Decryption failed - invalid key or corrupted data");
    }
    return decryptedString;
  } catch (error) {
    console.error("Error decrypting binary file:", error);
    throw error;
  }
}

/**
 * Get video storage directory for a user
 */
export function getVideoStoragePath(userId: string, videoId: string): string {
  const baseDir = FileSystem.documentDirectory || "";
  return `${baseDir}videos/${userId}/${videoId}/`;
}

/**
 * Get metadata file path
 */
export function getMetadataPath(userId: string, videoId: string): string {
  return `${getVideoStoragePath(userId, videoId)}metadata.json`;
}

/**
 * Ensure directory exists
 */
export async function ensureDirectoryExists(path: string): Promise<void> {
  try {
    const dirInfo = await FileSystem.getInfoAsync(path);
    if (!dirInfo.exists) {
      await FileSystem.makeDirectoryAsync(path, { intermediates: true });
    }
  } catch (error) {
    console.error("Error creating directory:", error);
    throw error;
  }
}