# Supabase Retry Utility

This utility provides automatic retry logic with timeout handling for Supabase queries to handle intermittent connection issues.

## Problem

Sometimes Supabase queries hang or timeout, especially on app startup or with unstable network connections. This causes:
- App freezes
- Incomplete data loads
- Poor user experience

## Solution

The `withRetry` function wraps Supabase queries with:
- **Timeout protection**: Queries won't hang forever
- **Automatic retries**: Failed queries retry with exponential backoff
- **Detailed logging**: Track what's happening
- **User feedback**: Show alerts when things fail

## Usage

### Basic Usage

```typescript
import { supabase } from '@/hooks/supabase';
import { withRetry } from '@/hooks/supabaseWithRetry';

// Instead of this:
const { data, error } = await supabase
  .from('profiles')
  .select('*')
  .eq('id', userId)
  .single();

// Use this:
const { data, error } = await withRetry(
  () => supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single()
);
```

### With Custom Options

```typescript
const { data, error } = await withRetry(
  () => supabase.from('profiles').select('*').eq('id', userId).single(),
  {
    maxRetries: 3,        // Try up to 4 times total (initial + 3 retries)
    timeoutMs: 8000,      // Timeout each attempt after 8 seconds
    retryDelayMs: 2000,   // Wait 2 seconds between retries
    onRetry: (attempt) => {
      console.log(`Retry attempt ${attempt}`);
    }
  }
);
```

### For Auth Operations

```typescript
import { withAuthRetry } from '@/hooks/supabaseWithRetry';

// Auth operations have different defaults (longer timeout, fewer retries)
const { data, error } = await withAuthRetry(
  () => supabase.auth.getSession()
);
```

### With Error Handling

```typescript
try {
  const result = await withRetry(
    () => supabase.from('courses').select('*')
  );
  
  // Use result
  const { data, error } = result;
  
  if (error) {
    console.error('Query error:', error);
  }
} catch (error) {
  // All retries failed
  Alert.alert(
    'خطأ في الاتصال',
    'لم نتمكن من تحميل البيانات. يرجى المحاولة مرة أخرى.',
    [{ text: 'حسناً' }]
  );
}
```

## Default Configuration

### `withRetry` defaults:
- **maxRetries**: 3 (4 total attempts)
- **timeoutMs**: 8000ms (8 seconds per attempt)
- **retryDelayMs**: 2000ms (2 seconds between retries)

### `withAuthRetry` defaults:
- **maxRetries**: 2 (3 total attempts)
- **timeoutMs**: 10000ms (10 seconds per attempt)
- **retryDelayMs**: 1500ms (1.5 seconds between retries)

## When to Use

### ✅ Use `withRetry` for:
- Profile data fetches
- Course/video queries
- Any critical data load
- Operations during app startup
- Queries that sometimes hang

### ❌ Don't use for:
- Real-time subscriptions (they handle reconnection internally)
- File uploads (they need different retry logic)
- Operations that should fail fast
- Non-critical background queries

## Example: Fetching User Data

```typescript
const loadUserData = async (userId: string) => {
  try {
    // Fetch profile with retry
    const profileResult = await withRetry(
      () => supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single(),
      {
        onRetry: (attempt) => {
          console.log(`Retrying profile fetch, attempt ${attempt}`);
        }
      }
    );

    const { data: profile, error } = profileResult;
    
    if (error) throw error;
    
    return profile;
  } catch (error) {
    console.error('Failed to load user data:', error);
    Alert.alert(
      'خطأ',
      'لم نتمكن من تحميل بياناتك',
      [{ text: 'حسناً' }]
    );
    return null;
  }
};
```

## Debugging

All retry attempts are logged with the `[withRetry]` prefix:

```
[withRetry] Attempt 1/4
[withRetry] ✗ Failed attempt 1: Query timeout
[withRetry] Retrying in 2000ms...
[withRetry] Attempt 2/4
[withRetry] ✓ Success on attempt 2
```

## Tips

1. **Start with defaults**: They work well for most cases
2. **Adjust timeout for slow queries**: Increase `timeoutMs` for complex queries
3. **Show user feedback**: Use `onRetry` to show loading states
4. **Handle final failure**: Always have a catch block
5. **Test with network throttling**: Verify behavior under poor conditions

