export interface OverviewJob {
  id: string;
  invNo: string;
  name: string;
  createdAt: string | null;
  boxCount: number | null;
  boxesClosed: boolean | null;
}

export interface OverviewProject {
  id: string;
  name: string;
  reference: string | null;
  createdAt: string | null;
  status: "active" | "paused" | "finished";
  recordCount: number | null;
}

export type OverviewSlice<T> =
  | {
    ok: true;
    total: number;
    items: T[];
  }
  | {
    ok: false;
    total: null;
    items: [];
    error: string;
  };

export interface OverviewVideoFormat {
  format: string;
  total: number;
}

export interface OverviewMaterialTotals {
  total: number;
  video: number;
  audio: number;
  photo: number;
  document: number;
  other: number;
  individualTotal: number;
  povTotal: number;
  videoFormats: OverviewVideoFormat[];
}

export type OverviewMaterialsSlice =
  | {
    ok: true;
    total: number;
    items: [];
    summary: OverviewMaterialTotals;
  }
  | {
    ok: false;
    total: null;
    items: [];
    error: string;
  };

export interface AdminOverviewData {
  users: OverviewSlice<never>;
  operators: OverviewSlice<never>;
  clientAccounts: OverviewSlice<never>;

  openBoxes: OverviewSlice<never>;
  awaitingShipment: OverviewSlice<never>;
  shippedBoxes: OverviewSlice<never>;

  clients: OverviewSlice<never>;

  jobs: OverviewSlice<OverviewJob>;
  projects: OverviewSlice<OverviewProject>;

  materials: OverviewMaterialsSlice;
}