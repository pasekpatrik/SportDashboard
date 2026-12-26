"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { Activity, Menu, X } from "lucide-react";
import toast from "react-hot-toast";
import { hardhat } from "viem/chains";
import { FaucetButton, RainbowKitCustomConnectButton } from "~~/components/scaffold-eth";
import { useTargetNetwork } from "~~/hooks/scaffold-eth";

const menuLinks = [
  { label: "Přehled", href: "/" },
  { label: "Tipy", href: "/tipy" },
];

export const Header = () => {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const auth = useAuth();
  const { targetNetwork } = useTargetNetwork();
  const isLocalNetwork = targetNetwork.id === hardhat.id;

  const signOut = async () => {
    try {
      await auth.signOut();
      setIsOpen(false);
      router.push("/");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Odhlášení se nepodařilo.");
    }
  };

  const navigation = (mobile = false) =>
    menuLinks.map(({ label, href }) => {
      const active = pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
      return (
        <Link
          key={href}
          href={href}
          onClick={() => mobile && setIsOpen(false)}
          aria-current={active ? "page" : undefined}
          className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
            active ? "bg-primary/15 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"
          }`}
        >
          {label}
        </Link>
      );
    });

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur">
      <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="SportDashBoard – přehled">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Activity className="h-5 w-5" />
          </span>
          <span className="hidden flex-col sm:flex">
            <span className="text-sm font-bold leading-tight tracking-tight">SportDashBoard</span>
            <span className="text-xs text-muted-foreground">Sázkový přehled</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Hlavní navigace">
          {navigation()}
        </nav>

        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-2 md:flex">
            {!auth.loading &&
              (auth.user ? (
                <>
                  <span className="max-w-36 truncate text-sm text-muted-foreground">
                    {auth.user.email ?? "Přihlášený uživatel"}
                  </span>
                  <Button variant="ghost" size="sm" onClick={signOut}>
                    Odhlásit
                  </Button>
                </>
              ) : (
                <Button variant="ghost" size="sm" onClick={() => router.push("/auth")}>
                  Přihlásit se
                </Button>
              ))}
          </div>
          <div className="flex items-center gap-1">
            <RainbowKitCustomConnectButton />
            {isLocalNetwork && <FaucetButton />}
          </div>
          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-foreground hover:bg-muted lg:hidden"
            aria-label={isOpen ? "Zavřít navigaci" : "Otevřít navigaci"}
            aria-expanded={isOpen}
            onClick={() => setIsOpen(open => !open)}
          >
            {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {isOpen && (
        <div className="border-t border-border bg-background px-4 py-3 lg:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobilní navigace">
            {navigation(true)}
            {!auth.loading && (
              <>
                <div className="my-2 border-t border-border" />
                {auth.user ? (
                  <>
                    <span className="truncate px-3 py-2 text-sm text-muted-foreground">
                      {auth.user.email ?? "Přihlášený uživatel"}
                    </span>
                    <Button variant="ghost" size="sm" className="justify-start" onClick={signOut}>
                      Odhlásit
                    </Button>
                  </>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="justify-start"
                    onClick={() => {
                      setIsOpen(false);
                      router.push("/auth");
                    }}
                  >
                    Přihlásit se
                  </Button>
                )}
              </>
            )}
          </nav>
        </div>
      )}
    </header>
  );
};
