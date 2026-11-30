export type ConsoleBrand = "Nintendo" | "Playstation" | "Xbox";
export type ConsoleType =
  | "home_console"
  | "hybrid_console"
  | "handheld_console";
export type Difficulty = "mudah" | "sedang" | "sulit";
export type EstimatedTime =
  | "15_menit"
  | "30_menit"
  | "1_jam"
  | "2_jam"
  | "lebih_2_jam";

export interface ConsoleModelDetail {
  id: string;
  name: string;
  modelId: string | null;
  releaseYear: number;
  imageUrl: string | null;
  colorOptions: string[];
  connectivity: string[];
  performance: string[];
  storageMedia: string[];
}

export interface ConsoleTutorialDetail {
  id: string;
  title: string;
  authorName: string;
  difficulty: Difficulty;
  estimatedTime: EstimatedTime;
}

export interface ConsoleDetail {
  id: string;
  name: string;
  brand: ConsoleBrand;
  type: ConsoleType;
  releaseYear: number;
  heroImage: string | null;
  description: string[];
  models: ConsoleModelDetail[];
  tutorials: ConsoleTutorialDetail[];
}
