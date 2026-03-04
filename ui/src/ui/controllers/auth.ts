import { getSupabase, type SupabaseUser } from "../supabase.ts";

export type AuthHost = {
  authUser: SupabaseUser | null;
  authLoading: boolean;
  authError: string | null;
};

/** Bootstrap: fetch current session and subscribe to auth changes. */
export async function initAuth(host: AuthHost): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) {
    return;
  }

  host.authLoading = true;
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    host.authUser = user;
  } catch {
    // session may be expired — not an error worth surfacing
  } finally {
    host.authLoading = false;
  }

  supabase.auth.onAuthStateChange((_event, session) => {
    host.authUser = session?.user ?? null;
  });
}

export async function signIn(host: AuthHost, email: string, password: string): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) {
    return;
  }

  host.authLoading = true;
  host.authError = null;
  try {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      host.authError = error.message;
    }
  } catch (err) {
    host.authError = String(err);
  } finally {
    host.authLoading = false;
  }
}

export async function signUp(host: AuthHost, email: string, password: string): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) {
    return;
  }

  host.authLoading = true;
  host.authError = null;
  try {
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) {
      host.authError = error.message;
    }
  } catch (err) {
    host.authError = String(err);
  } finally {
    host.authLoading = false;
  }
}

export async function signOut(host: AuthHost): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) {
    return;
  }

  host.authLoading = true;
  host.authError = null;
  try {
    await supabase.auth.signOut();
    host.authUser = null;
  } catch (err) {
    host.authError = String(err);
  } finally {
    host.authLoading = false;
  }
}

export async function updateProfile(host: AuthHost, data: { name?: string }): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) {
    return;
  }

  host.authLoading = true;
  host.authError = null;
  try {
    const { error } = await supabase.auth.updateUser({
      data: { full_name: data.name },
    });
    if (error) {
      host.authError = error.message;
      return;
    }
    // Refresh local user
    const {
      data: { user },
    } = await supabase.auth.getUser();
    host.authUser = user;
  } catch (err) {
    host.authError = String(err);
  } finally {
    host.authLoading = false;
  }
}
