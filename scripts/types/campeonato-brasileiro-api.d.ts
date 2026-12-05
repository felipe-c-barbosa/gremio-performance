declare module "campeonato-brasileiro-api" {
  export interface GeMatch {
    round?: number | null;
    status?: string | null;
    statusCode?: string | null;
    started?: boolean;
    date?: string | null;
    time?: string | null;
    homeTeam?: { name?: string | null } | null;
    awayTeam?: { name?: string | null } | null;
    score?: { home?: number | null; away?: number | null } | null;
  }

  export interface GeTableEntry {
    position?: number | null;
    points?: number | null;
    played?: number | null;
    wins?: number | null;
    goalDifference?: number | null;
    team?: { name?: string | null } | null;
  }

  export interface GeCompetitionResponse {
    competition?: {
      season?: string | number | null;
      source?: { resourceId?: string | null; tUUID?: string | null } | null;
      phase?: { slug?: string | null } | null;
    } | null;
    rounds?: { number?: number | null; total?: number | null; matches?: GeMatch[] }[];
    matches?: GeMatch[];
    tables?: { entries?: GeTableEntry[] }[];
  }

  const api: {
    getCompetition(
      division: string,
      options?: { html?: string }
    ): Promise<GeCompetitionResponse>;
    getRounds(
      division: string,
      options?: { number?: number }
    ): Promise<GeCompetitionResponse>;
  };

  export default api;
}
