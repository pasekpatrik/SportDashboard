import { type Database, getSupabase } from "@/lib/supabase";
import type { Bet } from "@/types";

type BetRow = Database["public"]["Tables"]["bets"]["Row"];

async function getMyUserId(): Promise<number | null> {
  const supabase = getSupabase();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!user) return null;

  const { data, error } = await supabase.from("users").select("id").eq("uuid", user.id).maybeSingle();

  if (error) throw error;
  return data?.id ?? null;
}

function mapBet(row: BetRow): Bet {
  return {
    id: String(row.id),
    owner: row.owner ?? "Můj profil",
    date: row.date ?? "",
    match: row.match ?? "",
    status: row.status ?? "pending",
  };
}

export async function getMyBets(): Promise<Bet[]> {
  const supabase = getSupabase();
  const userId = await getMyUserId();
  if (!userId) return [];

  const { data, error } = await supabase
    .from("bets")
    .select("*")
    .eq("id_user", userId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data.map(mapBet);
}

export async function getMyProfile(): Promise<{ id: string; display_name: string }> {
  const supabase = getSupabase();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!user) throw new Error("Pro práci se sázkami se nejprve přihlaste.");

  const { data, error } = await supabase.from("profiles").select("id,display_name").eq("id", user.id).maybeSingle();

  if (error) throw error;

  const displayName =
    data?.display_name ??
    user.user_metadata?.name ??
    user.user_metadata?.full_name ??
    user.user_metadata?.user_name ??
    user.email?.split("@")[0] ??
    "Hráč";

  if (!data) {
    const { error: upsertError } = await supabase
      .from("profiles")
      .upsert({ id: user.id, display_name: displayName, email: user.email ?? null }, { onConflict: "id" });
    if (upsertError) throw upsertError;
  }

  return { id: user.id, display_name: displayName };
}

export async function addMyBet(bet: Bet): Promise<Bet> {
  const supabase = getSupabase();
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) throw new Error("Pro práci se sázkami se nejprve přihlaste.");

  const user = sessionData.session.user;
  const userId = await getMyUserId();
  if (!userId) {
    throw new Error("Profil nebyl nalezen nebo není dostupný. Zkontrolujte záznam v public.users a jeho RLS pravidla.");
  }

  const owner =
    user.user_metadata?.name ??
    user.user_metadata?.full_name ??
    user.user_metadata?.user_name ??
    user.email?.split("@")[0] ??
    "Hráč";

  const payload = {
    id_user: userId,
    owner,
    status: bet.status,
    match: bet.match,
    date: bet.date,
  };

  const { data, error } = await supabase.from("bets").insert(payload).select("*").single();

  if (error) throw error;
  return mapBet(data);
}

export async function updateMyBetStatus(id: string, status: Bet["status"]): Promise<void> {
  const supabase = getSupabase();
  const { error } = await supabase.from("bets").update({ status }).eq("id", id);

  if (error) throw error;
}

export async function deleteMyBet(id: string): Promise<void> {
  const supabase = getSupabase();
  const userId = await getMyUserId();
  if (!userId) throw new Error("Profil nebyl nalezen nebo není dostupný.");

  const { error } = await supabase.from("bets").delete().eq("id", id).eq("id_user", userId);
  if (error) throw error;
}
