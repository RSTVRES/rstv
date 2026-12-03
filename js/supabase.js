
const SUPABASE_URL = 'https://nrmmnjehyjoyngyynkwd.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_Gj950ZxIjJEzNsTX8zdgUA_LHZ02l-i';

const rstvSupabase = supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

window.rstvSupabase = rstvSupabase;
