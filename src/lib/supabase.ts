import { createClient } from '@supabase/supabase-js';

// Public browser key: access is enforced by database row-level security.
const supabaseUrl = 'https://vrtjjhdndamqmzjubhmo.supabase.co';
const supabasePublicKey = "sb_publishable_HZ2FXgALFQVkmUpfMzyW-Q_obehhGN3";
export const supabase = createClient(supabaseUrl, supabasePublicKey);
