"use client";

import { useEffect, useMemo, useState } from "react";
import type { SyntheticEvent } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAuth } from "@/contexts/AuthContext";
import { addMyBet, getMyBets, updateMyBetStatus } from "@/services/bets";
import type { Bet } from "@/types";
import { BarChart3, Bot, Plus, Target, Trophy, Wallet } from "lucide-react";

const formatNumber = (value: number, maximumFractionDigits = 2) =>
  new Intl.NumberFormat("cs-CZ", { maximumFractionDigits }).format(value);

export function Home() {
  const auth = useAuth();
  const router = useRouter();
  const [bets, setBets] = useState<Bet[]>([]);
  const [loading, setLoading] = useState(true);
  const [saveError, setSaveError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [draft, setDraft] = useState({
    date: new Date().toISOString().slice(0, 10),
    match: "",
    stake: "",
    odds: "",
  });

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
    const settled = bets.filter(bet => bet.status !== "pending");
    const won = settled.filter(bet => bet.status === "won");
    const stake = bets.reduce((sum, bet) => sum + bet.stake, 0);
    const profit = settled.reduce(
      (sum, bet) => sum + (bet.status === "won" ? bet.stake * (bet.odds - 1) : -bet.stake),
      0,
    );
    const winRate = settled.length ? (won.length / settled.length) * 100 : 0;
    const yieldPercent = stake ? (profit / stake) * 100 : 0;

    return { stake, profit, winRate, yieldPercent, total: bets.length, won: won.length };
  }, [bets]);

  const addBet = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaveError("");

    if (!auth.user) {
      router.push("/auth");
      return;
    }

    const stake = Number(draft.stake);
    const odds = Number(draft.odds);
    if (!draft.match || !stake || !odds) return;

    try {
      const saved = await addMyBet({
        id: crypto.randomUUID(),
        owner: "",
        date: draft.date,
        match: draft.match,
        stake,
        odds,
        status: "pending",
      });
      setBets(current => [saved, ...current]);
      setDraft({ date: new Date().toISOString().slice(0, 10), match: "", stake: "", odds: "" });
      setShowForm(false);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Sázku se nepodařilo uložit.");
    }
  };

  const updateStatus = async (id: string, status: Bet["status"]) => {
    setSaveError("");
    const previous = bets;
    setBets(current => current.map(bet => (bet.id === id ? { ...bet, status } : bet)));

    try {
      await updateMyBetStatus(id, status);
    } catch (error) {
      setBets(previous);
      setSaveError(error instanceof Error ? error.message : "Výsledek se nepodařilo uložit.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Přehled vašich sázek a denních tipů AI</p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (!auth.loading && !auth.user) {
              router.push("/auth");
              return;
            }
            setShowForm(visible => !visible);
          }}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground"
        >
          <Plus className="h-4 w-4" />
          Přidat sázku
        </button>
      </div>

      {saveError && (
        <p className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {saveError}
        </p>
      )}

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Nová sázka lets go</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={addBet} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
              <input
                type="date"
                value={draft.date}
                onChange={event => setDraft({ ...draft, date: event.target.value })}
                className="h-10 rounded-md border border-input bg-background px-3 text-sm"
              />
              <input
                value={draft.match}
                onChange={event => setDraft({ ...draft, match: event.target.value })}
                placeholder="Zápas"
                className="h-10 rounded-md border border-input bg-background px-3 text-sm lg:col-span-2"
              />
              <input
                value={draft.stake}
                onChange={event => setDraft({ ...draft, stake: event.target.value })}
                type="number"
                min="0"
                step="0.01"
                placeholder="Vklad"
                className="h-10 rounded-md border border-input bg-background px-3 text-sm"
              />
              <input
                value={draft.odds}
                onChange={event => setDraft({ ...draft, odds: event.target.value })}
                type="number"
                min="1"
                step="0.01"
                placeholder="Kurz"
                className="h-10 rounded-md border border-input bg-background px-3 text-sm"
              />
              <button
                type="submit"
                className="h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground sm:col-span-2 lg:col-span-6"
              >
                Uložit sázku
              </button>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {[
          { label: "Vsazený obnos", value: `${formatNumber(summary.stake)} Kč`, icon: Wallet },
          { label: "Úspěšnost", value: `${formatNumber(summary.winRate)} %`, icon: Target },
          { label: "Počet sázek", value: summary.total.toString(), icon: BarChart3 },
          { label: "Výhry", value: summary.won.toString(), icon: Trophy },
          {
            label: "Čistý profit",
            value: `${summary.profit >= 0 ? "+" : ""}${formatNumber(summary.profit)} Kč`,
            icon: Bot,
            profit: true,
          },
        ].map(item => (
          <Card key={item.label}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <item.icon className="h-4 w-4 text-muted-foreground" />
                {item.profit && (
                  <span className={`text-xs ${summary.profit >= 0 ? "text-green-400" : "text-red-400"}`}>
                    {formatNumber(summary.yieldPercent)} % yield
                  </span>
                )}
              </div>
              <div
                className={`mt-3 text-xl font-bold ${item.profit ? (summary.profit >= 0 ? "text-green-400" : "text-red-400") : ""}`}
              >
                {item.value}
              </div>
              <div className="mt-1 text-xs text-muted-foreground">{item.label}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div>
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
                    <TableHead className="text-right">Čistá částka</TableHead>
                    <TableHead className="text-right">Výsledek</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {bets.map(bet => {
                    const net =
                      bet.status === "pending" ? 0 : bet.status === "won" ? bet.stake * (bet.odds - 1) : -bet.stake;
                    return (
                      <TableRow key={bet.id}>
                        <TableCell>
                          <Badge variant={bet.owner === "Sam" ? "destructive" : "default"}>{bet.owner}</Badge>
                        </TableCell>
                        <TableCell className="text-xs">{bet.date || "—"}</TableCell>
                        <TableCell className="max-w-52 truncate text-sm">{bet.match || "—"}</TableCell>
                        <TableCell className="text-right">{formatNumber(bet.stake)} Kč</TableCell>
                        <TableCell className="text-right">{formatNumber(bet.odds)}</TableCell>
                        <TableCell
                          className={`text-right font-medium ${net > 0 ? "text-green-400" : net < 0 ? "text-red-400" : ""}`}
                        >
                          {net > 0 ? "+" : ""}
                          {formatNumber(net)} Kč
                        </TableCell>
                        <TableCell className="text-right">
                          <select
                            value={bet.status}
                            onChange={event => updateStatus(bet.id, event.target.value as Bet["status"])}
                            className="h-8 rounded border border-input bg-background px-2 text-xs"
                          >
                            <option value="pending">Čeká</option>
                            <option value="won">Výhra</option>
                            <option value="lost">Prohra</option>
                          </select>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
