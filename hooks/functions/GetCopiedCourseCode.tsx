import * as Clipboard from "expo-clipboard";

// Treat "UID" as a UUID-like string: 36 chars, hex + dashes, e.g. 123e4567-e89b-12d3-a456-426614174000
const UID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Read the last copied text from the system clipboard.
 * Returns it only if it "looks like a UID" (matches UID_REGEX), otherwise null.
 */
export async function getCopiedCourseCode(): Promise<string | null> {
  try {
    const text = await Clipboard.getStringAsync();
    if (!text) return null;

    const trimmed = text.trim();
    if (UID_REGEX.test(trimmed)) {
      return trimmed;
    }

    return null;
  } catch (error) {
    console.error("Failed to read clipboard:", error);
    return null;
  }
}


