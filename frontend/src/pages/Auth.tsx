import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Github } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';

export function Auth() {
  const auth = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'signIn' | 'signUp' | 'reset'>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (auth.user) navigate('/', { replace: true });
  }, [auth.user, navigate]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setBusy(true);

    try {
      if (mode === 'signIn') {
        await auth.signIn(email, password);
        navigate('/');
      } else if (mode === 'signUp') {
        await auth.signUp(email, password);
        setMessage('Účet byl vytvořen. Pokud je vyžadované potvrzení e-mailu, zkontrolujte svou poštu.');
      } else {
        await auth.resetPassword(email);
        setMessage('E-mail pro obnovu hesla byl odeslán.');
      }
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : 'Autentizace se nezdařila.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md">
      <Card>
        <CardHeader>
          <CardTitle>
            {mode === 'signIn' ? 'Přihlášení' : mode === 'signUp' ? 'Registrace' : 'Obnova hesla'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={submit}>
            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="auth-email">E-mail</label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              />
            </div>

            {mode !== 'reset' && (
              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="auth-password">Heslo</label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                />
              </div>
            )}

            {error && <p className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
            {message && <p className="rounded-md border border-primary/30 bg-primary/10 p-3 text-sm">{message}</p>}

            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? 'Probíhá...' : mode === 'signIn' ? 'Přihlásit se' : mode === 'signUp' ? 'Vytvořit účet' : 'Odeslat odkaz'}
            </Button>

            {mode !== 'reset' && (
              <Button
                type="button"
                variant="outline"
                className="w-full"
                disabled={busy}
                onClick={() => auth.signInWithGithub().catch((caughtError) => setError(caughtError.message))}
              >
                <Github className="mr-2 h-4 w-4" /> Pokračovat přes GitHub
              </Button>
            )}

            <div className="flex flex-wrap justify-between gap-2 text-sm">
              {mode !== 'signIn' ? (
                <button type="button" className="text-primary hover:underline" onClick={() => setMode('signIn')}>
                  Zpět na přihlášení
                </button>
              ) : (
                <button type="button" className="text-primary hover:underline" onClick={() => setMode('signUp')}>
                  Registrovat se
                </button>
              )}
              {mode !== 'reset' && (
                <button type="button" className="text-primary hover:underline" onClick={() => setMode('reset')}>
                  Zapomněli jste heslo?
                </button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
