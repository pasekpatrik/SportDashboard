# SportDashBoard

Dashboard pro analýzu sázek a sázkového poradenství s evidencí tipů na blockchainu. Projekt je migrován na Scaffold-ETH 2: frontend používá Next.js, RainbowKit, wagmi a viem; kontrakty spravuje Hardhat 3.

## Struktura projektu

```text
SportDashBoard/
├── packages/
│   ├── hardhat/       # TipRegistry, deploy skripty a testy
│   └── nextjs/        # Next.js aplikace, Scaffold-ETH hooky a Debug Contracts
└── README.md
```

Migrace zachovává původní stránky Dashboard, Tipy, přihlášení a obnovu hesla. Nyní jsou dostupné na `/`, `/tipy`, `/auth` a `/reset-password`. Tipy na blockchainu používají Scaffold-ETH kontraktní hooky a adresy/ABI generované při deployi.

## Požadavky

- Node.js `>=22.13`
- Yarn 4 (projekt obsahuje připravenou Yarn verzi)

## Spuštění

Z kořenové složky repozitáře:

```bash
yarn install
cp packages/nextjs/.env.example packages/nextjs/.env.local
```

Nastav si Supabase a případně API proměnné v `packages/nextjs/.env.local`. Veřejná část dashboardu a mock tipy běží i bez Supabase; přihlášení a osobní sázky ji vyžadují. Soubor `.env.local` nikdy necommituj.

Spusť lokální řetězec, deploy a Next.js frontend ve třech terminálech:

```bash
yarn chain
yarn deploy
yarn start
```

Web poběží na `http://localhost:3000`. Scaffold-ETH nabídne připojení peněženky, lokální faucet, **Debug Contracts** a **Block Explorer**. Pro zápis tipů je potřeba nasadit `TipRegistry` a připojit peněženku k lokální síti Hardhat.

## Hosting frontendu

Vercel není povinný. Netlify podporuje Next.js App Router přes svůj OpenNext adapter. Pro tento monorepo projekt nastav v Netlify:

- **Base directory:** kořen repozitáře (ponech prázdné)
- **Package directory:** `packages/nextjs`
- **Build command:** `yarn next:build`
- **Publish directory:** ponech automatické nastavení pro Next.js; nepoužívej staré `dist`

V Netlify přidej potřebné proměnné `NEXT_PUBLIC_*` z `packages/nextjs/.env.example`. Po migraci změň stávající Netlify site z Vite konfigurace na Next.js/monorepo nastavení. Více: [Netlify – Next.js](https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/) a [monorepo konfigurace](https://docs.netlify.com/build/configure-builds/monorepos/).

## Kontroly

```bash
yarn test
yarn hardhat:check-types
yarn next:check-types
yarn next:build
```

## Nasazení na testnet

Před nasazením nastav Hardhat deployer účet přes Scaffold-ETH keystore (`yarn generate` nebo `yarn account:import`) a přidej vlastní RPC/API klíče do proměnných prostředí. Potom spusť `yarn deploy --network sepolia`. Nikdy nevkládej privátní klíče ani tajné API klíče do zdrojových souborů.

Původní složky `frontend/` a `contracts/` byly po migraci odstraněny. Aktivní aplikace i kontrakty jsou nyní pod `packages/`.
