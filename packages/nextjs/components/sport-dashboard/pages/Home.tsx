"use client";

import { useEffect, useMemo, useState } from "react";
import type { SyntheticEvent } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAuth } from "@/contexts/AuthContext";
import { type BetInput, addMyBet, deleteMyBet, getMyBets, updateMyBet } from "@/services/bets";
import type { Bet } from "@/types";
import { BarChart3, Pencil, Plus, Target, Trash2, Trophy } from "lucide-react";

const statusLabels: Record<string, string> = {
  pending: "Čeká",
  won: "Výhra",
  lost: "Prohra",
  void: "Zrušeno",
  refunded: "Vráceno",
};

const formatNumber = (value: number, maximumFractionDigits = 2) =>
  new Intl.NumberFormat("cs-CZ", { maximumFractionDigits }).format(value);

type BetDraft = Omit<BetInput, "owner" | "date" | "match" | "deposit" | "odd"> & {
  owner: string;
  date: string;
  match: string;
  deposit: string;
  odd: string;
};

function emptyDraft(): BetDraft {
  return {
    owner: "",
    date: new Date().toISOString().slice(0, 10),
    match: "",
    deposit: "",
    odd: "",
    status: "pending",
  };
}

function draftFromBet(bet: Bet): BetDraft {
  return {
    owner: bet.owner ?? "",
    date: bet.date ?? "",
    match: bet.match ?? "",
    deposit: bet.deposit ?? "",
    odd: bet.odd?.toString() ?? "",
    status: bet.status,
  };
}

export function Home() {
  const auth = useAuth();
  const router = useRouter();
  const [bets, setBets] = useState<Bet[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState(emptyDraft);

  useEffect(() => {
    if (auth.loading) return;

    if (!auth.user) {
      setBets([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setSaveError("");
    getMyBets()
      .then(setBets)
      .catch(error => setSaveError(error instanceof Error ? error.message : "Sázky se nepodařilo načíst."))
      .finally(() => setLoading(false));
  }, [auth.loading, auth.user]);

  const summary = useMemo(() => {
    const settled = bets.filter(bet => ["won", "lost"].includes(bet.status));
    const won = settled.filter(bet => bet.status === "won");
    const winRate = settled.length ? (won.length / settled.length) * 100 : 0;
    let streak = 0;
    for (const bet of bets) {
      if (bet.status === "won") streak++;
      else if (bet.status === "lost") break;
    }

    return { winRate, total: bets.length, won: won.length, streak };
  }, [bets]);

  const saveBet = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaveError("");

    if (!auth.user) {
      router.push("/auth");
      return;
    }

    const deposit = draft.deposit.trim();
    if (deposit && (!/^\d+$/.test(deposit) || BigInt(deposit) > 9223372036854775807n)) {
      setSaveError("Vklad musí být celé nezáporné číslo v rozsahu podporovaném databází.");
      return;
    }

    const odd = draft.odd.trim() ? Number(draft.odd) : null;
    if (odd !== null && (!Number.isFinite(odd) || odd <= 0)) {
      setSaveError("Kurz musí být kladné číslo.");
      return;
    }

    const betInput: BetInput = {
      owner: draft.owner.trim() || null,
      date: draft.date || null,
      match: draft.match.trim() || null,
      deposit: deposit || null,
      odd,
      status: draft.status,
    };

    setSaving(true);
    try {
      if (editingId) {
        const updated = await updateMyBet(editingId, betInput);
        setBets(current => current.map(bet => (bet.id === updated.id ? updated : bet)));
      } else {
        const created = await addMyBet(betInput);
        setBets(current => [created, ...current]);
      }
      setDraft(emptyDraft());
      setEditingId(null);
      setShowForm(false);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Sázku se nepodařilo uložit.");
    } finally {
      setSaving(false);
    }
  };

  const editBet = (bet: Bet) => {
    setDraft(draftFromBet(bet));
    setEditingId(bet.id);
    setShowForm(true);
    setSaveError("");
  };

  const cancelEdit = () => {
    setDraft(emptyDraft());
    setEditingId(null);
    setSaveError("");
    setShowForm(false);
  };

  const deleteBet = async (id: string) => {
    setSaveError("");
    setSaving(true);
    try {
      await deleteMyBet(id);
      setBets(current => current.filter(bet => bet.id !== id));
      if (editingId === id) cancelEdit();
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Sázku se nepodařilo smazat.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full space-y-6">
      <div className="flex w-full flex-col items-start gap-3 text-left sm:flex-row sm:items-end sm:justify-between">
        <div className="text-left">
          <h1 className="text-left text-3xl font-bold">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Přehled vašich sázek a denních tipů AI</p>
        </div>
        <Button
          type="button"
          onClick={() => {
            if (!auth.loading && !auth.user) {
              router.push("/auth");
              return;
            }
            setDraft(emptyDraft());
            setEditingId(null);
            setSaveError("");
            setShowForm(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Přidat sázku
        </Button>
      </div>

      {saveError && !showForm && (
        <p
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          {saveError}
        </p>
      )}

      <Modal
        open={showForm}
        onClose={cancelEdit}
        title={editingId ? "Upravit sázku" : "Nová sázka"}
        description="Vyplňte nebo upravte údaje o sázce."
      >
        {saveError && (
          <p
            role="alert"
            className="mb-3 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          >
            {saveError}
          </p>
        )}
        <form onSubmit={saveBet} className="grid gap-3 sm:grid-cols-2">
          <input
            value={draft.owner}
            onChange={event => setDraft(current => ({ ...current, owner: event.target.value }))}
            placeholder="Osoba"
            aria-label="Osoba"
            className="h-10 rounded-md border border-input bg-background px-3 text-sm"
          />
          <input
            value={draft.match}
            onChange={event => setDraft(current => ({ ...current, match: event.target.value }))}
            placeholder="Zápas"
            aria-label="Zápas"
            className="h-10 rounded-md border border-input bg-background px-3 text-sm"
          />
          <input
            type="date"
            value={draft.date}
            onChange={event => setDraft(current => ({ ...current, date: event.target.value }))}
            aria-label="Datum"
            className="h-10 rounded-md border border-input bg-background px-3 text-sm"
          />
          <input
            inputMode="numeric"
            value={draft.deposit}
            onChange={event => setDraft(current => ({ ...current, deposit: event.target.value }))}
            placeholder="Vklad"
            aria-label="Vklad"
            className="h-10 rounded-md border border-input bg-background px-3 text-sm"
          />
          <input
            type="number"
            min="0.01"
            step="any"
            value={draft.odd}
            onChange={event => setDraft(current => ({ ...current, odd: event.target.value }))}
            placeholder="Kurz"
            aria-label="Kurz"
            className="h-10 rounded-md border border-input bg-background px-3 text-sm"
          />
          <select
            value={draft.status}
            onChange={event => setDraft(current => ({ ...current, status: event.target.value }))}
            aria-label="Stav"
            className="h-10 rounded-md border border-input bg-background px-3 text-sm"
          >
            {!statusLabels[draft.status] && <option value={draft.status}>{draft.status}</option>}
            {Object.entries(statusLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
            <Button type="button" variant="outline" onClick={cancelEdit} disabled={saving}>
              Zrušit
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Ukládání…" : editingId ? "Uložit změny" : "Uložit sázku"}
            </Button>
          </div>
        </form>
      </Modal>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {[
          { label: "Úspěšnost", value: `${formatNumber(summary.winRate)} %`, icon: Target },
          { label: "Počet sázek", value: summary.total.toString(), icon: BarChart3 },
          { label: "Výhry", value: summary.won.toString(), icon: Trophy },
          { label: "Aktuální streak výher", value: summary.streak.toString(), icon: Target },
        ].map(item => (
          <Card key={item.label}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <item.icon className="h-4 w-4 text-muted-foreground" />
              </div>
              <div className="mt-3 text-xl font-bold">{item.value}</div>
              <div className="mt-1 text-xs text-muted-foreground">{item.label}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle className="text-lg">Moje sázky</CardTitle>
          <Badge variant="outline">{bets.length} celkem</Badge>
        </CardHeader>
        <CardContent>
          {!auth.loading && !auth.user && (
            <p className="mb-4 text-sm text-muted-foreground">
              <button type="button" className="text-primary hover:underline" onClick={() => router.push("/auth")}>
                Přihlaste se
              </button>
              , aby se vaše sázky zobrazily a ukládaly k vašemu profilu.
            </p>
          )}
          {loading && auth.user && <p className="mb-4 text-sm text-muted-foreground">Načítání sázek…</p>}
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Osoba</TableHead>
                  <TableHead>Datum</TableHead>
                  <TableHead>Zápas</TableHead>
                  <TableHead className="text-right">Vklad</TableHead>
                  <TableHead className="text-right">Kurz</TableHead>
                  <TableHead className="text-right">Stav</TableHead>
                  <TableHead className="text-right">Akce</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {!loading && bets.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground">
                      Zatím tu nejsou žádné sázky.
                    </TableCell>
                  </TableRow>
                )}
                {bets.map(bet => (
                  <TableRow key={bet.id}>
                    <TableCell>
                      <Badge variant="outline">{bet.owner || "—"}</Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs">{bet.date || "—"}</TableCell>
                    <TableCell className="max-w-52 truncate text-sm">{bet.match || "—"}</TableCell>
                    <TableCell className="text-right">{bet.deposit ?? "—"}</TableCell>
                    <TableCell className="text-right">{bet.odd === null ? "—" : formatNumber(bet.odd)}</TableCell>
                    <TableCell className="text-right">
                      <Badge
                        variant={bet.status === "won" ? "success" : bet.status === "lost" ? "destructive" : "outline"}
                      >
                        {statusLabels[bet.status] ?? bet.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => editBet(bet)}
                          disabled={saving}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50"
                          aria-label={`Upravit sázku ${bet.match ?? ""}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteBet(bet.id)}
                          disabled={saving}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
                          aria-label={`Smazat sázku ${bet.match ?? ""}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
