# Apple Santé via Raccourcis

Endpoint: POST https://vrtjjhdndamqmzjubhmo.supabase.co/functions/v1/hybrid-apple-sync
Header: X-Hybrid-Key (64 hex chars, generated in Profile)
Body: JSON dictionary from Actions Find Workouts. ISO 8601 dates with timezone, duration with unit (s, min, h), distance with unit (m, km, mi, yd), optional heart_rate and calories. No service-role key in the shortcut.

The backend uses SHA-256 token hashes, per-user lookup, optimistic revision writes and conservative duplicate matching. Initial journal must already exist. Possible similar manual entries are skipped; no existing activity is overwritten. A stale local pending revision may require the existing conflict-resolution UI. The token can be replaced or revoked in Profile. The current endpoint does not guarantee delivery if iOS is locked/offline or if only the latest workout is selected; an automation with catch-up is still to be tested. Active calories are a validated optional activity field and displayed in the journal and period totals. Missing values are not counted as zero.

Deployment: package index.ts with a copy of src/store/hybridData.ts renamed hybridData.ts in the function folder; keep the two copies aligned. Gateway JWT verification is disabled for this particular endpoint because it authenticates a dedicated device key, not a Supabase JWT. Never expose the server service-role key.

## Rattrapage
Le POST unitaire reste compatible. Un lot JSON de 1 à 30 objets identiques au dictionnaire unitaire (tableau ou {"workouts":[...]}) est aussi accepté. La réponse batch_processed contient imported, skipped, unsupported, invalid (indices des objets invalides, à partir de zéro) et partial. Les objets valides sont ajoutés en une seule écriture protégée par la révision. Ne pas considérer partial=true comme un succès complet. Les envois répétés ne remplacent pas les entrées existantes ; les activités manuelles similaires sont ignorées et une suppression volontaire peut être réimportée. Dans Raccourcis, le chemin le plus simple et compatible est une boucle sur les entraînements des 7 derniers jours, au plus 30, avec le POST actuel dans la boucle. Reprendre en cas d’erreur réseau. Les données Santé peuvent être indisponibles lorsque le téléphone est verrouillé. L’activation quotidienne se fait sur l’iPhone, pas depuis le serveur.
