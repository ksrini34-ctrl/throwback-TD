// The online service for accounts and cloud saves (Supabase). Every value is public by design: the key only lets the page ask, and the
// rules in supabase/schema.sql decide what each player may see. Never put a secret or service_role key here. Empty values turn accounts off.
// Only the real site uses the real database. Every other address (the testing site, this computer) uses the testing one, so nothing that is
// tried there can reach a real account or league. A new address for the real site has to be added to LIVE_SITES. Checked by tests/address.cjs.
const LIVE_SITES = ['throwback-td-five.vercel.app'];
const CLOUD_CONFIG = typeof location !== 'undefined' && LIVE_SITES.includes(location.hostname)
  ? { url: 'https://vyihngynahqdhxkbnnsh.supabase.co', key: 'sb_publishable_jxIRGGG9718TZgV3OBNzgg_mEz98H_C' }
  : { url: '', key: '' }; // the testing database; empty until it exists
