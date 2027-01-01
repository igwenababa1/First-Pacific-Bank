
import { createClient } from '@supabase/supabase-js';

// Configuration for specific project integration
const SUPABASE_URL = "https://pzgbzfeviabtonswaidy.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB6Z2J6ZmV2aWFidG9uc3dhaWR5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQ2Njc0OTAsImV4cCI6MjA4MDI0MzQ5MH0.xslqnyVW07nnXOQX0cz9qzgj4jbzo-2wrDR1ATUsm08";

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

export async function verifySupabaseCredentials(
  email: string,
  password: string,
  timeoutMs = 4500
): Promise<{ uid: string; email: string; displayName?: string } | null> {
  if (!email || !email.includes('@') || !password) return null;
  try {
    const ephemeral = createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
    const res: any = await Promise.race([
      ephemeral.auth.signInWithPassword({ email, password }),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), timeoutMs)),
    ]);
    if (!res || res.error || !res.data?.user) return null;
    const u = res.data.user;
    return {
      uid: String(u.id),
      email: String(u.email || email).trim().toLowerCase(),
      displayName: typeof u.user_metadata?.full_name === 'string' ? u.user_metadata.full_name : undefined,
    };
  } catch {
    return null;
  }
}

console.log('[Supabase] Client initialized.');