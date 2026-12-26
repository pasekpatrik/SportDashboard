"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAuth } from "@/contexts/AuthContext";
import { MOCK_MATCHES, MOCK_TIPS } from "@/data/mock";
import { getTipHash, getTipId } from "@/services/blockchain";
import { useAccount } from "wagmi";
import { useScaffoldReadContract, useScaffoldWriteContract } from "~~/hooks/scaffold-eth";

export function Tips() {
  const auth = useAuth();
  const router = useRouter();
  const { isConnected } = useAccount();
  const [filter, setFilter] = useState<"all" | "success" | "warning" | "danger">("all");
  const [publishingId, setPublishingId] = useState("");
  const [blockchainMessage, setBlockchainMessage] = useState("");
  const { data: tipCount, error: tipCountError } = useScaffoldReadContract({
    contractName: "TipRegistry",
    functionName: "getTipCount",
  });
  const { writeContractAsync } = useScaffoldWriteContract({ contractName: "TipRegistry" });

  const publishOnChain = async (tipId: string) => {
    if (!auth.user) {
      setBlockchainMessage("Pro publikování tipu se nejprve přihlaste.");
      router.push("/auth");
      return;
    }

    const tip = MOCK_TIPS.find(item => item.id === tipId);
    if (!tip) return;
    const match = getMatchName(tip.matchId);
    setPublishingId(tipId);
    setBlockchainMessage("");
    try {
      const tipHash = getTipHash(tipId, match, tip.pick, tip.probability);
      const transactionHash = await writeContractAsync({
        functionName: "publishTip",
        args: [getTipId(tipId), tipHash, match, tip.pick, BigInt(tip.probability)],
      });
      if (!transactionHash) throw new Error("Transakci se nepodařilo odeslat.");
      setBlockchainMessage(`Tip uložen na chainu: ${transactionHash.slice(0, 18)}...`);
    } catch (error) {
      setBlockchainMessage(error instanceof Error ? error.message : "Uložení tipu se nezdařilo.");
    } finally {
      setPublishingId("");
    }
  };

  const filteredTips =
    filter === "all"
      ? MOCK_TIPS
      : MOCK_TIPS.filter(t => {
          if (t.probability >= 70) return filter === "success";
          if (t.probability >= 50) return filter === "warning";
          return filter === "danger";
        });

  const getMatchName = (matchId: string) => {
    const match = MOCK_MATCHES.find(m => m.id === matchId);
    return match ? `${match.homeTeam} vs ${match.awayTeam}` : "Neznámý zápas";
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Denní tipy AI</h1>
          <p className="text-muted-foreground">AI generované tipy s odhadem pravděpodobnosti</p>
        </div>
        <div className="flex gap-2">
          {(["all", "success", "warning", "danger"] as const).map(f => {
            const labels: Record<string, string> = {
              all: "Vše",
              success: "Vysoká",
              warning: "Střední",
              danger: "Nízká",
            };
            return (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  filter === f ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
                }`}
              >
                {labels[f]}
              </button>
            );
          })}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Tipy ({filteredTips.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Zápas</TableHead>
                  <TableHead className="text-center">Trh</TableHead>
                  <TableHead className="text-center">Výběr</TableHead>
                  <TableHead className="text-center">Pravděpodobnost</TableHead>
                  <TableHead className="text-center">Jistota</TableHead>
                  <TableHead className="text-right">Analýza</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTips.map(tip => (
                  <TableRow key={tip.id}>
                    <TableCell className="font-medium text-sm">{getMatchName(tip.matchId)}</TableCell>
                    <TableCell className="text-center text-sm">{tip.market}</TableCell>
                    <TableCell className="text-center text-sm font-medium">{tip.pick}</TableCell>
                    <TableCell className="text-center text-sm">
                      <Badge variant={tip.probability >= 70 ? "success" : tip.probability >= 50 ? "warning" : "danger"}>
                        {tip.probability}%
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center text-sm">
                      {tip.confidence === "střední" ? "Střední" : "Nízká"}
                    </TableCell>
                    <TableCell className="text-right">
                      <button
                        type="button"
                        onClick={() => publishOnChain(tip.id)}
                        disabled={publishingId === tip.id}
                        className="text-xs text-primary hover:underline disabled:opacity-50"
                      >
                        {publishingId === tip.id ? "Ukládám..." : "Publikovat on-chain"}
                      </button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Tipy uložené na blockchainu</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="text-sm text-muted-foreground">
            {isConnected
              ? "Peněženka je připojena. Tipy se zapisují do zvolené sítě."
              : "Pro publikování připojte peněženku pomocí tlačítka v horní nabídce."}
          </div>
          {blockchainMessage && (
            <div className="rounded-md border border-border bg-muted/30 p-3 text-sm">{blockchainMessage}</div>
          )}
          {tipCountError && (
            <p className="text-sm text-destructive">Tipy z blockchainu se nepodařilo načíst: {tipCountError.message}</p>
          )}
          {tipCount === undefined ? (
            <p className="text-sm text-muted-foreground">Načítání záznamů z blockchainu…</p>
          ) : tipCount === 0n ? (
            <p className="text-sm text-muted-foreground">Zatím nebyl na blockchain uložen žádný tip.</p>
          ) : (
            Array.from({ length: Number(tipCount) }, (_, index) => (
              <PublishedTip key={index} index={tipCount - BigInt(index) - 1n} />
            ))
          )}
        </CardContent>
      </Card>

      <div className="rounded-xl border border-border p-6 text-sm text-muted-foreground">
        <p className="mb-2">
          <strong>Důležité upozornění:</strong>
        </p>
        <p>
          Veškeré tipy jsou generovány umělou inteligencí na základě dostupných statistických dat. Nejsou to garance
          výhry ani doporučení výše vkladu. Hazardní hry mohou být návykové. Hrajte zodpovědně.
        </p>
      </div>
    </div>
  );
}

function PublishedTip({ index }: { index: bigint }) {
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

  const errorMessage = tipIdError?.message ?? tipError?.message;
  if (errorMessage) {
    return <p className="text-sm text-destructive">Záznam tipu se nepodařilo načíst: {errorMessage}</p>;
  }
  if (!tipId || !tip) return <p className="text-sm text-muted-foreground">Načítání tipu…</p>;

  return (
    <div className="rounded-lg border border-border p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="font-medium">{tip.matchName}</div>
          <div className="text-sm text-muted-foreground">
            {tip.pick} · {tip.probability.toString()}%
          </div>
        </div>
        <Badge variant="success">On-chain</Badge>
      </div>
      <div className="mt-3 break-all text-xs text-muted-foreground">Hash: {tip.tipHash}</div>
      <div className="mt-1 break-all text-xs text-muted-foreground">Vydavatel: {tip.publisher}</div>
    </div>
  );
}
