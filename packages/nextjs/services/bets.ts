import { type Database, getSupabase } from "@/lib/supabase";
import type { Bet } from "@/types";

type BetRow = Database["public"]["Tables"]["bets"]["Row"];

export type BetInput = Pick<Bet, "owner" | "date" | "match" | "deposit" | "odd" | "status">;

async function getCurrentUser() {
  const supabase = getSupabase();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error) throw error;
  return user;
}

async function getMyUserId(authUserId?: string): Promise<number | null> {
  const supabase = getSupabase();
  const userId = authUserId ?? (await getCurrentUser())?.id;
  if (!userId) return null;

  const { data, error } = await supabase.from("users").select("id").eq("uuid", userId).maybeSingle();

  if (error) throw error;
  return data?.id ?? null;
}

function mapBet(row: BetRow): Bet {
  return {
    id: String(row.id),
    createdAt: row.created_at,
    idUser: row.id_user,
    owner: row.owner,
    date: row.date,
    match: row.match,
    deposit: row.deposit === null ? null : String(row.deposit),
    odd: row.odd === null ? null : Number(row.odd),
    status: row.status,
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

export async function addMyBet(bet: BetInput): Promise<Bet> {
  const supabase = getSupabase();
  const user = await getCurrentUser();
  if (!user) throw new Error("Pro práci se sázkami se nejprve přihlaste.");
  const userId = await getMyUserId(user.id);
  if (!userId) {
    throw new Error("Profil nebyl nalezen nebo není dostupný. Zkontrolujte záznam v public.users a jeho RLS pravidla.");
  }

  const defaultOwner =
    user.user_metadata?.name ??
    user.user_metadata?.full_name ??
    user.user_metadata?.user_name ??
    user.email?.split("@")[0] ??
    "Hráč";

  const payload = {
    id_user: userId,
    ...bet,
    owner: bet.owner ?? defaultOwner,
  };

  const { data, error } = await supabase.from("bets").insert(payload).select("*").single();

  if (error) throw error;
  return mapBet(data);
}

export async function updateMyBet(id: string, bet: BetInput): Promise<Bet> {
  const supabase = getSupabase();
  const userId = await getMyUserId();
  if (!userId) throw new Error("Profil nebyl nalezen nebo není dostupný.");

  const { data, error } = await supabase
    .from("bets")
    .update(bet)
    .eq("id", id)
    .eq("id_user", userId)
    .select("*")
    .single();

  if (error) throw error;
  return mapBet(data);
}

export async function deleteMyBet(id: string): Promise<void> {
  const supabase = getSupabase();
  const userId = await getMyUserId();
  if (!userId) throw new Error("Profil nebyl nalezen nebo není dostupný.");

  const { error } = await supabase.from("bets").delete().eq("id", id).eq("id_user", userId);
  if (error) throw error;
}
