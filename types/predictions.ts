export type MentalStateTrend = "nominal" | "warning" | "alert";

export interface PredictionData {
  timestamp: string;
  rangeInDays: number;
  physicalAtrophyPercent: number;
  accumulativeRadiationMSv: number;
  cognitiveDriftAlertScore: number;
  mentalStateTrend: MentalStateTrend;
  adaptiveMtgSteps: string[];
}

export interface CountermeasureSim {
  increaseExerciseMin: number;
  optimizeSleep: boolean;
  radiationShield: boolean;
  projectedRecoveryPercent: number;
}
