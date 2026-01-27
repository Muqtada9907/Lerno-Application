import NetInfo from "@react-native-community/netinfo";

/**
 * Wrapper for Supabase queries that checks connectivity first
 * Returns null if offline without throwing errors
 */
export async function queryWithConnectivity<T>(
  queryFn: () => Promise<{ data: T | null; error: any }>,
  options: {
    requireOnline?: boolean; // If true, returns null when offline
    timeout?: number; // Timeout in ms
  } = {}
): Promise<{ data: T | null; error: any; isOffline?: boolean }> {
  const { requireOnline = true, timeout = 10000 } = options;

  try {
    // Check connectivity first
    const netInfo = await NetInfo.fetch();
    const isOnline = !!(netInfo.isConnected && netInfo.isInternetReachable);

    if (!isOnline && requireOnline) {
      console.log("📴 Device offline - skipping query");
      return {
        data: null,
        error: null,
        isOffline: true,
      };
    }

    // Execute query with timeout
    const result = (await Promise.race([
      queryFn(),
      new Promise<{ data: null; error: any }>((resolve) =>
        setTimeout(
          () =>
            resolve({
              data: null,
              error: { message: "Query timeout" },
            }),
          timeout
        )
      ),
    ])) as { data: T | null; error: any };

    return { ...result, isOffline: false };
  } catch (error) {
    console.error("❌ Query error:", error);
    return {
      data: null,
      error,
      isOffline: false,
    };
  }
}

/**
 * Check if device is online
 */
export async function isDeviceOnline(): Promise<boolean> {
  const netInfo = await NetInfo.fetch();
  return !!(netInfo.isConnected && netInfo.isInternetReachable);
}

/**
 * Execute callback only when online
 */
export async function whenOnline<T>(
  callback: () => Promise<T>,
  fallback?: T
): Promise<T | undefined> {
  const isOnline = await isDeviceOnline();

  if (isOnline) {
    try {
      return await callback();
    } catch (error) {
      console.error("❌ Error in whenOnline callback:", error);
      return fallback;
    }
  } else {
    console.log("📴 Skipping callback - device offline");
    return fallback;
  }
}
