// The online service for accounts and cloud saves (Supabase). Both values are public by design: the key only lets the page ask, and the
// rules in supabase/schema.sql decide what each player may see. Never put a secret or service_role key here. Empty values turn accounts off.
const CLOUD_CONFIG = { url: '', key: '' };
