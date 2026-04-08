// types/index.ts
export type SoilType = 'rock' | 'sand' | 'clay';
export type BuildingType = 'highrise' | 'lowrise' | 'house' | 'industrial';

export interface AnalysisInput {
  magnitude: number;
  depth: number;
  distance: number;
  soilType: SoilType;
  buildingType: BuildingType;
}

export interface AnalysisResult {
  riskLevel: 'low' | 'medium' | 'high';
  riskScore: number;
  analysisSummaryKz: string;   // аналитическая сводка (что означают цифры)
  recommendationKz: string;    // конкретные рекомендации
  timestamp: string;
  input: AnalysisInput;
}

export interface HistoryItem extends AnalysisResult {
  id: string;
}