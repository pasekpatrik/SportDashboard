"use client";

import { type SyntheticEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { getTipHash, getTipId } from "@/services/blockchain";
import { useAccount } from "wagmi";
import { useScaffoldReadContract, useScaffoldWriteContract } from "~~/hooks/scaffold-eth";

const resultLabels = ["Čeká", "Výhra", "Prohra", "Zrušeno", "Vráceno"];

export function Tips() {
  const auth = useAuth();
  const router = useRouter();
  const { address, isConnected } = useAccount();
  const [publishing, setPublishing] = useState(false);
  const [message, setMessage] = useState("");
  const [draft, setDraft] = useState({
    match: "",
    tip: "",
    probability: "50",
    odds: "2.00",
    matchAt: "",
  });
  const { data: tipCount, error: tipCountError } = useScaffoldReadContract({
    contractName: "TipRegistry",
    functionName: "getTipCount",
  });
  const { writeContractAsync } = useScaffoldWriteContract({ contractName: "TipRegistry" });

  const publishTip = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");

    if (!auth.user) {
      router.push("/auth");
      return;
    }
    if (!isConnected || !address) {
      setMessage("Pro publikování připojte peněženku.");
      return;
    }

    const probability = Number(draft.probability);
    const odds = Number(draft.odds);
    const matchAt = Math.floor(new Date(draft.matchAt).getTime() / 1000);
    if (!draft.match || !draft.tip || probability < 0 || probability > 100 || odds < 1 || !matchAt) {
      setMessage("Zadejte platný zápas, tip, pravděpodobnost, kurz a čas.");
      return;
    }

    setPublishing(true);
    try {
      const sourceId = crypto.randomUUID();
      const tipId = getTipId(sourceId);
      const oddsBps = Math.round(odds * 100);
      const tipHash = getTipHash(sourceId, draft.match, draft.tip, probability, oddsBps, matchAt);
      const transactionHash = await writeContractAsync({
        functionName: "publishTip",
        args: [tipId, tipHash, draft.match, draft.tip, BigInt(probability), BigInt(oddsBps), BigInt(matchAt)],
      });
      if (!transactionHash) throw new Error("Transakci se nepodařilo odeslat.");
      setMessage(`Tip uložen on-chain: ${transactionHash.slice(0, 18)}...`);
      setDraft({ match: "", tip: "", probability: "50", odds: "2.00", matchAt: "" });
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Tip se nepodařilo publikovat.");
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Veřejné tipy</h1>
        <p className="text-muted-foreground">Tipy publikované a ověřitelné v blockchainu</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Publikovat tip</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={publishTip} className="grid gap-3 md:grid-cols-2">
            <input
              value={draft.match}
              onChange={event => setDraft(current => ({ ...current, match: event.target.value }))}
              placeholder="Zápas"
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
              required
            />
            <textarea
              value={draft.tip}
              onChange={event => setDraft(current => ({ ...current, tip: event.target.value }))}
              placeholder="Tip"
              className="min-h-24 resize-y rounded-md border border-input bg-background px-3 py-2 text-sm"
              required
            />
            <input
              type="number"
              min="0"
              max="100"
              value={draft.probability}
              onChange={event => setDraft(current => ({ ...current, probability: event.target.value }))}
              placeholder="Pravděpodobnost %"
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
              required
            />
            <input
              type="number"
              min="1"
              step="0.01"
              value={draft.odds}
              onChange={event => setDraft(current => ({ ...current, odds: event.target.value }))}
              placeholder="Kurz"
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
              required
            />
            <input
              type="datetime-local"
              value={draft.matchAt}
              onChange={event => setDraft(current => ({ ...current, matchAt: event.target.value }))}
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
              required
            />
            <button
              type="submit"
              disabled={publishing}
              className="h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-50"
            >
              {publishing ? "Publikování..." : "Publikovat on-chain"}
            </button>
          </form>
          {!isConnected && (
            <p className="mt-3 text-sm text-muted-foreground">
              Pro podpis transakce připojte peněženku pomocí tlačítka v horní nabídce.
            </p>
          )}
          {message && <div className="mt-3 rounded-md border border-border bg-muted/30 p-3 text-sm">{message}</div>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Tipy uložené na blockchainu</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {tipCountError && (
            <p className="text-sm text-destructive">Tipy z blockchainu se nepodařilo načíst: {tipCountError.message}</p>
          )}
          {tipCount === undefined ? (
            <p className="text-sm text-muted-foreground">Načítání záznamů z blockchainu…</p>
          ) : tipCount === 0n ? (
            <p className="text-sm text-muted-foreground">Zatím nebyl na blockchain uložen žádný tip.</p>
          ) : (
            Array.from({ length: Number(tipCount) }, (_, index) => (
              <PublishedTip key={index} index={tipCount - BigInt(index) - 1n} address={address} />
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function PublishedTip({ index, address }: { index: bigint; address?: string }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const { writeContractAsync } = useScaffoldWriteContract({ contractName: "TipRegistry" });
  const { data: tipId, error: tipIdError } = useScaffoldReadContract({
    contractName: "TipRegistry",
    functionName: "getTipId",
    args: [index],
  });
  const { data: tip, error: tipError } = useScaffoldReadContract({
    contractName: "TipRegistry",
    functionName: "getTip",
    args: [tipId ?? `0x${"0".repeat(64)}`],
    query: { enabled: Boolean(tipId) },
  });

  const finalize = async (result: number) => {
    if (!tipId) return;
    setSaving(true);
    setError("");
    try {
      await writeContractAsync({ functionName: "updateTipResult", args: [tipId, result] });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Výsledek se nepodařilo uložit.");
    } finally {
      setSaving(false);
    }
  };

  const errorMessage = tipIdError?.message ?? tipError?.message ?? error;
  if (errorMessage) {
    return <p className="text-sm text-destructive">Záznam tipu se nepodařilo načíst: {errorMessage}</p>;
  }
  if (!tipId || !tip) return <p className="text-sm text-muted-foreground">Načítání tipu…</p>;

  const isPublisher = address?.toLowerCase() === tip.publisher.toLowerCase();
  const result = Number(tip.result);
  const matchAt = new Date(Number(tip.matchAt) * 1000);

  return (
    <div className="rounded-lg border border-border p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="font-medium">{tip.matchName}</div>
          <div className="text-sm text-muted-foreground">
            {tip.tip} · {tip.probability.toString()}% · kurz {(Number(tip.oddsBps) / 100).toFixed(2)} ·{" "}
            {matchAt.toLocaleString("cs-CZ")}
          </div>
        </div>
        <Badge variant={result === 1 ? "success" : result === 2 ? "destructive" : "outline"}>
          {resultLabels[result] ?? "Neznámý stav"}
        </Badge>
      </div>
      <div className="mt-3 break-all text-xs text-muted-foreground">Hash: {tip.tipHash}</div>
      <div className="mt-1 break-all text-xs text-muted-foreground">Vydavatel: {tip.publisher}</div>
      {isPublisher && result === 0 && (
        <div className="mt-3 flex gap-2">
          {[
            [1, "Výhra"],
            [2, "Prohra"],
            [3, "Zrušeno"],
            [4, "Vráceno"],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              disabled={saving}
              onClick={() => finalize(Number(value))}
              className="h-8 rounded-md border border-input px-3 text-xs hover:bg-muted"
            >
              {label as string}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
