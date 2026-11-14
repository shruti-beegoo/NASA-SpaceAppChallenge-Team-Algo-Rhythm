export const SKIN_SEVERITIES = ["Mild", "Moderate", "Severe", "Critical"] as const;

export type SkinSeverity = (typeof SKIN_SEVERITIES)[number];

export interface SkinAnalysis {
  condition: string;
  confidence: number;
  severity: SkinSeverity;
  suspectedCause: string;
  immediateProtocols: string[];
  monitoringAdvice: string;
  evacRequired: boolean;
}

export interface SkinAnalysisRequest {
  mode: "analyze";
  imageBase64: string;
  mimeType: string;
}

export interface SkinFollowUpRequest {
  mode: "followup";
  imageBase64: string;
  mimeType: string;
  question: string;
  priorAnalysis: SkinAnalysis;
}

export type SkinApiRequest = SkinAnalysisRequest | SkinFollowUpRequest;

export interface SkinFollowUpResponse {
  answer: string;
  escalationRecommended: boolean;
}

export interface SkinApiError {
  error: string;
  code: "INVALID_REQUEST" | "IMAGE_TOO_LARGE" | "UNSUPPORTED_IMAGE" | "AI_NOT_CONFIGURED" | "AI_ERROR";
}

export const OFFLINE_SKIN_FALLBACK: SkinAnalysis = {
  condition: "Remote image review unavailable",
  confidence: 0,
  severity: "Moderate",
  suspectedCause: "No cause can be determined while the analysis service is offline.",
  immediateProtocols: [
    "Stop contact with any suspected irritant and pause use of equipment rubbing the affected area.",
    "Keep the area clean and dry using supplies approved by the crew medical lead; do not apply an unapproved medication.",
    "Record the time, symptoms, possible exposures, and whether the area is spreading or changing.",
    "Contact the crew medical lead and follow the official onboard medical checklist.",
  ],
  monitoringAdvice:
    "Use official mission procedures immediately for breathing difficulty, facial or eye swelling, rapidly spreading redness, severe pain, fever, blistering, drainage, or involvement of the eyes or mouth.",
  evacRequired: false,
};

export function isSkinAnalysis(value: unknown): value is SkinAnalysis {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.condition === "string" &&
    typeof candidate.confidence === "number" &&
    candidate.confidence >= 0 &&
    candidate.confidence <= 100 &&
    typeof candidate.severity === "string" &&
    SKIN_SEVERITIES.includes(candidate.severity as SkinSeverity) &&
    typeof candidate.suspectedCause === "string" &&
    Array.isArray(candidate.immediateProtocols) &&
    candidate.immediateProtocols.length > 0 &&
    candidate.immediateProtocols.every((step) => typeof step === "string") &&
    typeof candidate.monitoringAdvice === "string" &&
    typeof candidate.evacRequired === "boolean"
  );
}
