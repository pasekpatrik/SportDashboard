import { type SupabaseClient, createClient } from "@supabase/supabase-js";

type Table<Row, Insert, Update = Partial<Insert>> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      users: Table<{ id: number; uuid: string }, { id?: number; uuid: string }>;
      bets: Table<
        {
          id: number | string;
          created_at: string | null;
          id_user: number;
          owner: string | null;
          status: "pending" | "won" | "lost" | "void" | "refunded" | null;
          match: string | null;
          date: string | null;
          deposit: number | string | null;
          odd: number | string | null;
        },
        {
          id?: number | string;
          created_at?: string | null;
          id_user: number;
          owner?: string | null;
          status?: "pending" | "won" | "lost" | "void" | "refunded" | null;
          match?: string | null;
          date?: string | null;
          deposit?: number | string | null;
          odd?: number | string | null;
        }
      >;
      profiles: Table<
        { id: string; display_name: string | null; email: string | null },
        { id: string; display_name: string; email?: string | null }
      >;
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

let supabaseClient: SupabaseClient<Database> | undefined;

export function isSupabaseConfigured() {
  return Boolean(supabaseUrl && supabaseAnonKey);
}

export function getSupabase() {
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error("Nastavte NEXT_PUBLIC_SUPABASE_URL a NEXT_PUBLIC_SUPABASE_ANON_KEY v .env.local.");
  }

  if (!supabaseClient) {
    supabaseClient = createClient<Database>(supabaseUrl, supabaseAnonKey, {
      global: {
        headers: {
          apikey: supabaseAnonKey,
        },
      },
    });
  }

  return supabaseClient;
}
