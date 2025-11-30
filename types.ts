
export interface Worker {
  id: string;
  name: string;
  role: string;
  sectorId: string;
  selected: boolean;
  signature?: string; // Base64 signature string
}

export interface FunctionData {
  id: string;
  name: string;
  sectorId: string;
  activities: string[];
  hours: string;
  epis: string[];
  machines: string;
  chemicals: string;
  machinePhotos: string[]; // Array of Base64 strings
  chemicalPhotos: string[]; // Array of Base64 strings
}

export interface HazardSource {
  name: string;
  source: string; // The "during..." text
}

export interface SelectedHazard {
  id: string;
  name: string;
  source: string;
  functionIds: string[]; // IDs of functions exposed
  controls: string;
  time: string;
  frequency: string;
}

export interface SectorData {
  id: string;
  name: string;
  process: string;
  physicalEnv: string;
  engineeringMeasures: string;
  structure: string[]; // Checklist selections
  functions: FunctionData[];
  branch: string | null; // Selected industry branch
  hazards: SelectedHazard[];
  photos: string[]; // Array of Base64 strings for sector evidence
}

export interface CompanyData {
  name: string;
  code: string;
  description: string;
}

export interface AppState {
  step: 'UPLOAD' | 'COMPANY_DESC' | 'SECTOR_INTRO' | 'SECTOR_CHAR' | 'FUNCTION_CHAR' | 'HAZARD_IDENT' | 'HAZARD_CONTROLS' | 'WORKERS' | 'REPORT';
  company: CompanyData;
  sectors: SectorData[];
  workers: Worker[];
  currentSectorIdx: number;
  currentFunctionIdx: number; // For iterating through functions in a sector
  currentHazardIdx: number; // For iterating through hazards to ask about controls
  technicianName: string;
}

export enum BranchType {
  CONSTRUCTION = "Construção, obras e afins",
  OFFICE = "Administrativo / Escritórios",
  KITCHEN = "Cozinhas, restaurantes, bares e lanchonetes",
  WORKSHOP = "Oficinas mecânicas, serralherias, tornearias e afins",
  RURAL = "Atividade rural / Agro / Carvoaria / Roçagem",
  HEALTH = "Clínicas de saúde / Ambulatórios",
  CLEANING = "Lavanderias / Lavadeiras e afins",
  RETAIL = "Comércio varejista / Vendas / Lojas",
  TRANSPORT = "Transportes e afins",
  LOGISTICS = "Estocagem e logística",
  OTHER = "Outros"
}
