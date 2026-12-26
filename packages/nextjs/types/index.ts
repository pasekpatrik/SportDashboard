export interface Match {
  id: string;
  homeTeam: string;
  awayTeam: string;
  competition: string;
  utcDate: string;
  status: string;
  matchday?: number;
  score?: {
    home?: number | null;
    away?: number | null;
  };
}

export interface Tip {
  id: string;
  matchId: string;
  market: string;
  tip: string;
  probability: number;
  confidence: "nízká" | "střední";
  reason: string;
  risk: string;
  alternative: string;
  createdAt: string;
}

export interface Tipster {
  id: string;
  name: string;
  yield: number;
  winRate: number;
  totalTips: number;
  avatar?: string;
}

export interface StandingsRow {
  position: number;
  team: string;
  playedGames: number;
  won: number;
  draw: number;
  lost: number;
  points: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  form: string;
}

export interface Bet {
  id: string;
  createdAt: string | null;
  idUser: number;
  owner: string | null;
  date: string | null;
  match: string | null;
  deposit: string | null;
  odd: number | null;
  status: string;
}
