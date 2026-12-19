import { NavLink, useNavigate } from 'react-router-dom';
import { Menu, X, Shield } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/contexts/AuthContext';

export function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const auth = useAuth();
  const navigate = useNavigate();

  const signOut = async () => {
    await auth.signOut();
    setIsOpen(false);
    navigate('/');
  }; 

  return (
    <nav className="border-b border-border sticky z-50 top-0 backdrop-blur bg-background/95">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <Shield className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-bold text-xl tracking-tight">SportDashBoard</span>
          </div>

          <div className="hidden md:flex items-center gap-6">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                }`
              }
            >
              Přehled
            </NavLink>
            <NavLink
              to="/tipy"
              className={({ isActive }) =>
                `px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                }`
              }
            >
              Tipy
            </NavLink>
          </div>

          <div className="flex items-center gap-3">
            {auth.loading ? null : auth.user ? (
              <div className="hidden md:flex items-center gap-2">
                <span className="max-w-36 truncate text-sm text-muted-foreground">
                  {auth.user.email ?? 'Přihlášený uživatel'}
                </span>
                <Button variant="ghost" size="sm" onClick={signOut}>
                  Odhlásit
                </Button>
              </div>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                className="hidden md:block"
                onClick={() => navigate('/auth')}
              >
                Přihlásit se
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              className="hidden md:block"
              onClick={() => setIsOpen(!isOpen)}
            >
              Menu
            </Button>

            <button
              className="md:hidden text-foreground"
              aria-label="Otevřít menu"
              onClick={() => setIsOpen(!isOpen)}
            >
              {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {isOpen && (
          <div className="md:hidden bg-background border-t border-border pb-6">
            <div className="flex flex-col gap-2 px-4 space-y-4">
              <NavLink
                to="/"
                end
                onClick={() => setIsOpen(false)}
                className={({ isActive }) =>
                  `px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-primary/10 text-primary'
                      : 'text-muted-foreground hover:text-foreground'
                  }`
                }
              >
                Přehled
              </NavLink>
              <NavLink
                to="/tipy"
                onClick={() => setIsOpen(false)}
                className={({ isActive }) =>
                  `px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-primary/10 text-primary'
                      : 'text-muted-foreground hover:text-foreground'
                  }`
                }
              >
                Tipy
              </NavLink>
              <Separator className="my-4" />
              {auth.user ? (
                <>
                  <div className="truncate text-center text-sm text-muted-foreground">
                    {auth.user.email ?? 'Přihlášený uživatel'}
                  </div>
                  <Button variant="outline" className="w-full" size="sm" onClick={signOut}>
                    Odhlásit
                  </Button>
                </>
              ) : (
                <Button
                  variant="outline"
                  className="w-full"
                  size="sm"
                  onClick={() => {
                    setIsOpen(false);
                    navigate('/auth');
                  }}
                >
                  Přihlásit se / Registrace
                </Button>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}