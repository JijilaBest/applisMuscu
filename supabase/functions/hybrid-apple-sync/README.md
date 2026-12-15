# Apple Santé via Raccourcis

Endpoint: POST https://vrtjjhdndamqmzjubhmo.supabase.co/functions/v1/hybrid-apple-sync
Header: X-Hybrid-Key (64 hex chars, generated in Profile)
Body: JSON dictionary from Actions Find Workouts. ISO 8601 dates with timezone, duration with unit (s, min, h), distance with unit (m, km, mi, yd), optional heart_rate and calories. No service-role key in the shortcut.

The backend uses SHA-256 token hashes, per-user lookup, optimistic revision writes and conservative duplicate matching. Initial journal must already exist. Possible similar manual entries are skipped; no existing activity is overwritten. A stale local pending revision may require the existing conflict-resolution UI. The token can be replaced or revoked in Profile. The current endpoint does not guarantee delivery if iOS is locked/offline or if only the latest workout is selected; an automation with catch-up is still to be tested. Calories are stored as an optional extra field, not yet displayed in the UI.

Deployment: package index.ts with a copy of src/store/hybridData.ts renamed hybridData.ts in the function folder; keep the two copies aligned. Gateway JWT verification is disabled for this particular endpoint because it authenticates a dedicated device key, not a Supabase JWT. Never expose the server service-role key.
