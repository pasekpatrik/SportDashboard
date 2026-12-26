"use client";

import { type SyntheticEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { useAuth } from "@/contexts/AuthContext";
import { getTipHash, getTipId } from "@/services/blockchain";
import { Plus } from "lucide-react";
import { useAccount } from "wagmi";
import { useScaffoldReadContract, useScaffoldWriteContract } from "~~/hooks/scaffold-eth";

const resultLabels = ["Čeká", "Výhra", "Prohra", "Zrušeno", "Vráceno"];

export function Tips() {
  const auth = useAuth();
  const router = useRouter();
  const { address, isConnected } = useAccount();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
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
    setPublishError("");
    setSuccessMessage("");

    if (!auth.user) {
      router.push("/auth");
      return;
    }
    if (!isConnected || !address) {
      setPublishError("Pro publikování připojte peněženku.");
      return;
    }

    const probability = Number(draft.probability);
    const odds = Number(draft.odds);
    const matchAt = Math.floor(new Date(draft.matchAt).getTime() / 1000);
    if (
      !draft.match.trim() ||
      !draft.tip.trim() ||
      !Number.isInteger(probability) ||
      probability < 0 ||
      probability > 100 ||
      !Number.isFinite(odds) ||
      odds < 1 ||
      !Number.isFinite(matchAt) ||
      matchAt <= 0
    ) {
      setPublishError("Zadejte platný zápas, tip, pravděpodobnost, kurz a čas.");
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
      setSuccessMessage(`Tip uložen on-chain: ${transactionHash.slice(0, 18)}...`);
      setDraft({ match: "", tip: "", probability: "50", odds: "2.00", matchAt: "" });
      setIsCreateModalOpen(false);
    } catch (error) {
      setPublishError(error instanceof Error ? error.message : "Tip se nepodařilo publikovat.");
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="w-full space-y-6">
      <div className="flex w-full flex-col items-start gap-3 text-left sm:flex-row sm:items-end sm:justify-between">
        <div className="text-left">
          <h1 className="text-left text-2xl font-bold">Veřejné tipy</h1>
          <p className="text-muted-foreground">Tipy publikované a ověřitelné v blockchainu</p>
        </div>
        <Button
          type="button"
          onClick={() => {
            if (!auth.loading && !auth.user) {
              router.push("/auth");
              return;
            }
            setPublishError("");
            setIsCreateModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Publikovat tip
        </Button>
      </div>

      {successMessage && (
        <p role="status" className="rounded-md border border-border bg-muted/30 p-3 text-sm">
          {successMessage}
        </p>
      )}

      <Modal
        open={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Publikovat tip"
        description="Tip bude publikován a ověřitelný na blockchainu."
      >
        {publishError && (
          <p
            role="alert"
            className="mb-3 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          >
            {publishError}
          </p>
        )}
        {!isConnected && (
          <p className="mb-3 text-sm text-muted-foreground">
            Pro podpis transakce připojte peněženku pomocí tlačítka v horní nabídce.
          </p>
        )}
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
            step="1"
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
          <div className="flex justify-end gap-2 pt-2 md:col-span-2">
            <Button type="button" variant="outline" onClick={() => setIsCreateModalOpen(false)} disabled={publishing}>
              Zrušit
            </Button>
            <Button type="submit" disabled={publishing}>
              {publishing ? "Publikování…" : "Publikovat on-chain"}
            </Button>
          </div>
        </form>
      </Modal>

      <Card>
        <CardHeader>
          <CardTitle className="text-left">Tipy uložené na blockchainu</CardTitle>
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
  const [resultError, setResultError] = useState("");
  const [isResultModalOpen, setIsResultModalOpen] = useState(false);
  const [selectedResult, setSelectedResult] = useState("1");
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

  const finalize = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!tipId) return;
    setSaving(true);
    setResultError("");
    try {
      await writeContractAsync({ functionName: "updateTipResult", args: [tipId, Number(selectedResult)] });
      setIsResultModalOpen(false);
    } catch (caught) {
      setResultError(caught instanceof Error ? caught.message : "Výsledek se nepodařilo uložit.");
    } finally {
      setSaving(false);
    }
  };

  const errorMessage = tipIdError?.message ?? tipError?.message;
  if (errorMessage) {
    return <p className="text-sm text-destructive">Záznam tipu se nepodařilo načíst: {errorMessage}</p>;
  }
  if (!tipId || !tip) return <p className="text-sm text-muted-foreground">Načítání tipu…</p>;

  const isPublisher = address?.toLowerCase() === tip.publisher.toLowerCase();
  const result = Number(tip.result);
  const matchAt = new Date(Number(tip.matchAt) * 1000);

  return (
    <div className="rounded-lg border border-border p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-2">
          <h3 className="font-semibold">{tip.matchName}</h3>
          <p className="text-base font-medium">{tip.tip}</p>
          <p className="text-sm text-muted-foreground">
            Pravděpodobnost {tip.probability.toString()} % · Kurz {(Number(tip.oddsBps) / 100).toFixed(2)} ·{" "}
            {matchAt.toLocaleString("cs-CZ")}
          </p>
        </div>
        <Badge
          variant={result === 1 ? "success" : result === 2 ? "destructive" : "outline"}
          className="self-start whitespace-nowrap"
        >
          {resultLabels[result] ?? "Neznámý stav"}
        </Badge>
      </div>
      <div className="mt-3 break-all text-xs text-muted-foreground">Hash: {tip.tipHash}</div>
      <div className="mt-1 break-all text-xs text-muted-foreground">Vydavatel: {tip.publisher}</div>
      {isPublisher && result === 0 && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-3"
          onClick={() => {
            setResultError("");
            setIsResultModalOpen(true);
          }}
        >
          Upravit výsledek
        </Button>
      )}
      <Modal
        open={isResultModalOpen}
        onClose={() => setIsResultModalOpen(false)}
        title="Upravit výsledek tipu"
        description="Výsledek se zapíše do blockchainu a po potvrzení už nepůjde změnit."
      >
        {resultError && (
          <p
            role="alert"
            className="mb-3 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          >
            {resultError}
          </p>
        )}
        <form onSubmit={finalize} className="space-y-4">
          <select
            value={selectedResult}
            onChange={event => setSelectedResult(event.target.value)}
            aria-label="Výsledek tipu"
            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
          >
            {resultLabels.slice(1).map((label, index) => (
              <option key={label} value={index + 1}>
                {label}
              </option>
            ))}
          </select>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setIsResultModalOpen(false)} disabled={saving}>
              Zrušit
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Ukládání…" : "Uložit výsledek"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
