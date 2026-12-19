import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { MOCK_TIPS, MOCK_MATCHES } from '@/data/mock';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { isWalletAvailable, publishTip, readPublishedTips, type OnChainTip } from '@/services/blockchain';
import { useAuth } from '@/contexts/AuthContext';

export function Tips() {
  const auth = useAuth();
  const navigate = useNavigate();
  const [filter, setFilter] = useState<'all' | 'success' | 'warning' | 'danger'>('all');
  const [publishedTips, setPublishedTips] = useState<OnChainTip[]>([]);
  const [publishingId, setPublishingId] = useState('');
  const [blockchainMessage, setBlockchainMessage] = useState('');

  useEffect(() => {
    readPublishedTips()
      .then(setPublishedTips)
      .catch(() => setPublishedTips([]));
  }, []);

  const publishOnChain = async (tipId: string) => {
    if (!auth.user) {
      setBlockchainMessage('Pro publikování tipu se nejprve přihlaste.');
      navigate('/auth');
      return;
    }

    const tip = MOCK_TIPS.find((item) => item.id === tipId);
    if (!tip) return;
    const match = getMatchName(tip.matchId);
    setPublishingId(tipId);
    setBlockchainMessage('');
    try {
      const result = await publishTip(tipId, match, tip.pick, tip.probability);
      setBlockchainMessage(`Tip uložen na chainu: ${result.tipHash.slice(0, 18)}...`);
      setPublishedTips(await readPublishedTips());
    } catch (error) {
      setBlockchainMessage(error instanceof Error ? error.message : 'Uložení tipu se nezdařilo.');
    } finally {
      setPublishingId('');
    }
  };

  const filteredTips = filter === 'all'
    ? MOCK_TIPS
    : MOCK_TIPS.filter((t) => {
        if (t.probability >= 70) return filter === 'success';
        if (t.probability >= 50) return filter === 'warning';
        return filter === 'danger';
      });

  const getMatchName = (matchId: string) => {
    const match = MOCK_MATCHES.find((m) => m.id === matchId);
    return match ? `${match.homeTeam} vs ${match.awayTeam}` : 'Neznámý zápas';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Denní tipy AI</h1>
          <p className="text-muted-foreground">AI generované tipy s odhadem pravděpodobnosti</p>
        </div>
        <div className="flex gap-2">
          {(['all', 'success', 'warning', 'danger'] as const).map((f) => {
            const labels: Record<string, string> = {
              all: 'Vše',
              success: 'Vysoká',
              warning: 'Střední',
              danger: 'Nízká',
            };
            return (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  filter === f
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted'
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
                {filteredTips.map((tip) => (
                  <TableRow key={tip.id}>
                    <TableCell className="font-medium text-sm">
                      {getMatchName(tip.matchId)}
                    </TableCell>
                    <TableCell className="text-center text-sm">{tip.market}</TableCell>
                    <TableCell className="text-center text-sm font-medium">
                      {tip.pick}
                    </TableCell>
                    <TableCell className="text-center text-sm">
                      <Badge
                        variant={
                          tip.probability >= 70
                            ? 'success'
                            : tip.probability >= 50
                              ? 'warning'
                              : 'danger'
                        }
                      >
                        {tip.probability}%
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center text-sm">
                      {tip.confidence === 'střední' ? 'Střední' : 'Nízká'}
                    </TableCell>
                    <TableCell className="text-right">
                      <button
                        type="button"
                        onClick={() => publishOnChain(tip.id)}
                        disabled={publishingId === tip.id}
                        className="text-xs text-primary hover:underline disabled:opacity-50"
                      >
                        {publishingId === tip.id ? 'Ukládám...' : 'Publikovat on-chain'}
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
            {!isWalletAvailable()
              ? 'Pro publikování připojte MetaMask.'
              : 'MetaMask je připraven. Tipy se ukládají do lokálního Hardhat řetězce.'}
          </div>
          {blockchainMessage && (
            <div className="rounded-md border border-border bg-muted/30 p-3 text-sm">{blockchainMessage}</div>
          )}
          {publishedTips.length === 0 ? (
            <p className="text-sm text-muted-foreground">Zatím nebyl na blockchain uložen žádný tip.</p>
          ) : (
            publishedTips.map((tip) => (
              <div key={tip.tipId} className="rounded-lg border border-border p-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="font-medium">{tip.matchName}</div>
                    <div className="text-sm text-muted-foreground">{tip.pick} · {tip.probability}%</div>
                  </div>
                  <Badge variant="success">On-chain</Badge>
                </div>
                <div className="mt-3 break-all text-xs text-muted-foreground">Hash: {tip.tipHash}</div>
                <div className="mt-1 break-all text-xs text-muted-foreground">Vydavatel: {tip.publisher}</div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <div className="rounded-xl border border-border p-6 text-sm text-muted-foreground">
        <p className="mb-2"><strong>Důležité upozornění:</strong></p>
        <p>
          Veškeré tipy jsou generovány umělou inteligencí na základě dostupných
          statistických dat. Nejsou to garance výhry ani doporučení výše vkladu.
          Hazardní hry mohou být návykové. Hrajte zodpovědně.
        </p>
      </div>
    </div>
  );
}