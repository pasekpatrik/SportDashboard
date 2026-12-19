# SportDashBoard

Dashboard pro analýzu sázek a sázkového poradenství s připravením na blockchainovou evidenci.

## Tech Stack

- **Frontend:** React 18 + TypeScript + Vite + Tailwind CSS + shadcn/ui
- **Routing:** React Router DOM
- **Databáze/Auth:** Supabase (připraveno, zatím neaktivní)
- **Backend:** Plánováno — FastAPI nad tvým existujícím Python botem (`FootballTip`)
- **Deployment:** Netlify (frontend), Railway/Render (backend API)
- **Blockchain:** Solidity chytré kontrakty (plánováno — Fáze 3)

## Struktura projektu

```
SportDashBoard/
├── frontend/                 # React aplikace (Nasazení na Netlify)
│   ├── src/
│   │   ├── components/
│   │   │   ├── layout/       # Navbar, Footer
│   │   │   └── ui/           # shadcn/ui komponenty (button, card, table, badge, ...)
│   │   ├── pages/            # Home, Matches, Tips, Tipsters
│   │   ├── data/             # Mock data (mock.ts)
│   │   ├── lib/              # supabase.ts, utils.ts
│   │   ├── services/         # api.ts (připraveno na backend)
│   │   ├── types/            # TypeScript typy
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   ├── netlify.toml          # Konfigurace Netlify
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── tsconfig.json
│   ├── vite.config.ts
│   ├── package.json
│   └── .env.example
├── backend/                  # Plánováno: FastAPI + tvůj FootballTip bot
├── blockchain/               # Plánováno: Solidity kontrakty
└── README.md
```

## Spuštění lokálně

```bash
cd frontend
npm install
cp .env.example .env
# Vyplň hodnoty v .env (nepovinné pro začátek s mock daty)
npm run dev
```

Aplikace poběží na `http://localhost:5173`.

## Sestavení pro produkci

```bash
cd frontend
npm run build
```

Výstup je ve složce `dist/` — připraveno k nasazení na Netlify.

## Nasazení na Netlify

1. Pushněte kód na GitHub
2. Připojte repozitář v Netlify Dashboard
3. Build command: `npm run build`
4. Publish directory: `dist`
5. Přidejte environment proměnné v Netlify (viz `.env.example`)

## Další kroky (plán)

1. **Backend API** — Zabalit tvůj existující Python bot (`FootballTip`) do FastAPI, endpointy `/matches`, `/tips`, `/competitions`. Nasadit na Railway nebo Render.
2. **Supabase** — Vytvořit projekt, nastavit tabulky (tipy, uživatelé, tipsteři), připojit Auth.
3. **Blockchain** — Solidity kontrakt pro nezměnitelný záznam tipů (tipsteři podepíší tip před zápasem na blockchainu).
4. **Reálná data** — Napojit na football-data.org API pomocí tvých existujících funkcí.

## Upozornění

Všechny tipy a odhady jsou orientační, generovány AI nebo pocházejí z mock dat. Nejsou zárukou výsledku ani doporučením výše vkladu. Hazardní hry mohou být návykové. Hrajte zodpovědně.