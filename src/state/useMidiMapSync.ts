/**
 * useMidiMapSync — no-op stub for v1.
 *
 * Mounted from App.tsx alongside useUserPatchSync(). When the cloud
 * implementation lands later, only this file changes — no call-site
 * edits required.
 *
 * Future shape (mirrors useUserPatchSync):
 *   1. On mount, if logged in and the cloud copy is newer, hydrate
 *      midiMapProfiles[] from apps.pepperhorn.com (overwriting
 *      localStorage).
 *   2. Subscribe to store changes; on save / saveAs / delete / rename /
 *      loadProfile, push the new profiles[] to the backend with a
 *      debounced PATCH.
 *   3. Conflict resolution: last-write-wins per profile id, by
 *      createdAt.
 *   4. Logged-out users: this hook is a complete no-op.
 *
 * persistMidiMap() always writes to localStorage first; this hook
 * handles cloud propagation independently. Cloud failures never block
 * local saves.
 */
export function useMidiMapSync(): void {
  // intentionally empty in v1
}
