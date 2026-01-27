# Debug: User Logged Out When App Panics (Video Player Crash)

## Bug Scenario

1. User downloads a video (Bunny.net).
2. User opens/watches the downloaded video.
3. **App panics/crashes.**
4. **Side effect (critical):** User is logged out immediately after.

## Goal

**Even if the video player fails, the user MUST NOT be logged out.** Auth state must not be cleared due to crashes or transient failures.

---

## Root Cause Analysis

### 1. Auth Persistence (Supabase + Expo)

| Aspect      | Current Setup                                                                                       |
| ----------- | --------------------------------------------------------------------------------------------------- |
| **Storage** | `AsyncStorage` only (`hooks/supabase.ts`). **Not** SecureStore.                                     |
| **Config**  | `persistSession: true`, `autoRefreshToken: true`, `detectSessionInUrl: false`.                      |
| **Zustand** | Also uses `AsyncStorage` via `createJSONStorage` (`hooks/useStore.js`). User/profile are persisted. |

**Post–crash behaviour:**

- On **native crash** (e.g. WebView/video decoder), the process is killed. JS state is lost.
- On **restart**, a new Supabase client is created. It reads session from AsyncStorage.
- If AsyncStorage read **fails** or returns invalid/corrupt data (e.g. JSON parse error, I/O timeout), Supabase can treat it as “no session” and emit **`SIGNED_OUT`**.
- Similarly, **Zustand** rehydrates from AsyncStorage. On rehydration **error**, we still set `_hasHydrated: true` but state can be empty or partial.

**Conclusion:** Using AsyncStorage is fine, but **we must not treat every session failure or `SIGNED_OUT` as “user explicitly logged out”**. Storage can be flaky right after a crash.

---

### 2. `onAuthStateChange` → `SIGNED_OUT` (Primary Cause)

**Location:** `app/_layout.tsx`, auth state listener.

```ts
} else if (event === 'SIGNED_OUT') {
  console.log('User signed out, clearing state');
  setUser(null);
  setProfile(null);
  setIsVerified(false);
  setIsCompleteProfile(false);
  isInitialCheckComplete = false;
  isFetchingProfile = false;
}
```

**Problem:** We **always** clear auth state on `SIGNED_OUT`, without distinguishing:

- **Explicit sign-out:** User tapped “Log out” → `supabase.auth.signOut()`.
- **False positive:** App crashed → restart → Supabase failed to restore session from storage (or storage read failed) → Supabase emits `SIGNED_OUT`.

Supabase can emit `SIGNED_OUT` when:

- Session is explicitly removed via `signOut()`.
- Storage read fails or returns null/corrupt data on init.
- Token refresh fails and session is invalidated (e.g. network + storage edge cases).

**Conclusion:** Unconditionally clearing on `SIGNED_OUT` causes **logout on post-crash false positives**. We must only clear when we **know** the user explicitly signed out.

---

### 3. Session Check `catch` Block (Secondary Cause)

**Location:** `app/_layout.tsx`, `checkSession` inside the session effect.

```ts
} catch (error) {
  console.error("=== Error checking session ===", error);
  setUser(null);   // ← CLEARS USER ON ANY ERROR
  isInitialCheckComplete = true;
}
```

**Problem:** **Any** error in `checkSession` (e.g. `getSession()` fails after retries, network timeout, storage timeout) leads to `setUser(null)`. After a crash:

- App restarts, `checkSession` runs.
- AsyncStorage or Supabase can be slow/flaky.
- Retries exhaust → we throw → catch runs → we clear user.

**Conclusion:** We must **never** clear user solely because session check threw. Keep persisted user/profile (offline-first) and only clear when we **confirmed** there is no session (e.g. explicit logout or verified null session).

---

### 4. Error Boundaries

**Finding:** **No global Error Boundary** in the app. No `componentDidCatch` / `getDerivedStateFromError` usage.

- Video player failures likely cause **native crashes** (WebView, decoder) or **unhandled JS errors**, not React component errors.
- So the logout is **not** from an Error Boundary’s fallback or cleanup.
- The sequence is: **crash → process kill → restart →** session check fails **and/or** `SIGNED_OUT` fires **→** we clear user.

---

### 5. Memory Pressure / OOM

- Playing a large **downloaded** file (e.g. `file://`) can increase memory use (decoding, buffering).
- **OOM** could kill the app → same restart path as above.
- Mitigation is the same: **do not clear auth on session check failure or on unverified `SIGNED_OUT`**.

---

### 6. `onAuthStateChange` and Network/Backgrounding

- We use `AppState` to `startAutoRefresh` / `stopAutoRefresh` when app goes active/background.
- On **crash**, app goes to background then restarts. We don’t have evidence that “background” alone causes `SIGNED_OUT`.
- **Storage failure** on init (e.g. after crash) is the more likely trigger for `SIGNED_OUT` than “network disconnect” or “background” alone.

---

## Summary of Causes

| #   | Cause                                 | Effect                                                                        |
| --- | ------------------------------------- | ----------------------------------------------------------------------------- |
| 1   | **`SIGNED_OUT` always clears state**  | Post-crash storage flakiness → Supabase emits `SIGNED_OUT` → we log user out. |
| 2   | **Session check `catch` clears user** | `getSession()` fails (retries exhausted) → we `setUser(null)`.                |
| 3   | **No “explicit sign-out” check**      | We can’t tell “user logged out” vs “storage/init failure”.                    |

---

## Fixes Implemented

1. **Auth flags module (`hooks/authFlags.ts`)**
   - `userInitiatedSignOut`: set to `true` **only** immediately before `supabase.auth.signOut()` in the logout flow.
   - Used in `onAuthStateChange` to decide whether to clear state on `SIGNED_OUT`.

2. **`SIGNED_OUT` handler (`_layout.tsx`)**
   - Clear user/profile **only** when `userInitiatedSignOut === true`.
   - Otherwise, **ignore** `SIGNED_OUT` (log as possible post-crash false positive).
   - After clearing, reset `userInitiatedSignOut` to `false`.

3. **Session check `catch` (`_layout.tsx`)**
   - **Remove** `setUser(null)` in the `catch` block.
   - Keep existing Zustand user/profile (offline-first).
   - Still set `isInitialCheckComplete = true` and `setSessionReady(true)`, and hide splash.
   - Optional: keep “unstable connection” Alert for retry/continue, but **never** logout there.

4. **Logout flow (`LogOut.tsx`)**
   - Before `supabase.auth.signOut()`, set `userInitiatedSignOut` to `true`.
   - No other behavioural change.

5. **Delete-account flow (`DeleteAccount.tsx`)**
   - Same: set `userInitiatedSignOut` to `true` before `supabase.auth.signOut()` so `SIGNED_OUT` is treated as explicit.

---

## Verification

- **Normal logout:** User taps Log out → flag set → `signOut()` → `SIGNED_OUT` → we clear. ✓
- **Video crash → restart:** No logout call → flag stays false → `SIGNED_OUT` (if any) ignored → we keep user from persisted state. ✓
- **Session check fails:** Catch runs → we **don’t** clear user → we keep showing main app if we have persisted user. ✓

---

## Optional Follow-Ups

- **SecureStore for auth:** Consider Supabase custom storage with `expo-secure-store` for tokens only. Test that it doesn’t introduce new failure modes on crash/restart.
- **Global Error Boundary:** Add one around the root Stack. It won’t fix native crashes, but can avoid React tree errors from leaking and can show a “Something went wrong” UI without touching auth.
- **Video player:** Isolate playback (e.g. WebView / decoder) so that failures don’t take down the whole app. Prefer handling errors inside the player and falling back to “Cannot play video” rather than crashing.
