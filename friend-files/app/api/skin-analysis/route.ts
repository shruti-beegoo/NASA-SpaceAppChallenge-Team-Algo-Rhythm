import { GoogleGenAI } from "@google/genai";
import {
  isSkinAnalysis,
  type SkinAnalysis,
  type SkinApiError,
  type SkinApiRequest,
  type SkinFollowUpResponse,
} from "@/lib/skin";

export const runtime = "nodejs";
export const maxDuration = 45;

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const SUPPORTED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

const analysisSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    condition: { type: "string" },
    confidence: { type: "number", minimum: 0, maximum: 100 },
    severity: { type: "string", enum: ["Mild", "Moderate", "Severe", "Critical"] },
    suspectedCause: { type: "string" },
    immediateProtocols: {
      type: "array",
      minItems: 1,
      maxItems: 6,
      items: { type: "string" },
    },
    monitoringAdvice: { type: "string" },
    evacRequired: { type: "boolean" },
  },
  required: [
    "condition",
    "confidence",
    "severity",
    "suspectedCause",
    "immediateProtocols",
    "monitoringAdvice",
    "evacRequired",
  ],
} as const;

const followUpSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    answer: { type: "string" },
    escalationRecommended: { type: "boolean" },
  },
  required: ["answer", "escalationRecommended"],
} as const;

const SYSTEM_INSTRUCTION = `
You are an onboard dermatological decision-support assistant supporting a NASA flight surgeon during a long-duration Mars mission.

SAFETY BOUNDARIES:
- A photograph cannot establish a diagnosis. Describe the visible pattern as "most consistent with" or return "Undetermined skin change" when evidence is insufficient.
- Never claim that radiation, GCR exposure, infection, allergy, or another cause is proven from an image alone.
- Confidence reflects image-pattern confidence only, not diagnostic certainty, and must not exceed 85.
- Prefer low-risk supportive actions. Do not prescribe medication doses, perform procedures, or invent MedKit contents.
- Refer to the crew medical lead and official onboard medical procedures whenever treatment, isolation, or evacuation decisions are involved.
- Mark Severe or Critical when red flags are visible or reported, including eye/mouth involvement, facial swelling, widespread blistering, necrosis, rapid spread, severe pain, fever, breathing difficulty, or altered mental status.
- Set evacRequired true only when the presentation warrants immediate mission-medical escalation for evacuation assessment; never state that evacuation is definitively required from the image alone.
- Do not identify the person, infer protected traits, or retain personal information.

Return only JSON conforming to the provided schema. Keep protocols concise and executable with generic onboard supplies, and make uncertainty explicit.
`;

const FOLLOW_UP_INSTRUCTION = `
You are a conservative onboard skin-health education assistant. You do not diagnose from photographs.
Answer the astronaut's question with practical, low-risk preventive measures that may reduce irritation or prevent visible changes from worsening.
Do not prescribe doses, invent medications, recommend unapproved procedures, or claim certainty. Mention the crew medical lead when symptoms are worsening or red flags are present.
Return only JSON with an answer string and escalationRecommended boolean. Keep the answer under 120 words.
`;

function preventiveFollowUp(question: string, priorAnalysis: SkinAnalysis): SkinFollowUpResponse {
  const redFlag = priorAnalysis.severity === "Severe" || priorAnalysis.severity === "Critical" || priorAnalysis.evacRequired;
  return {
    answer: `For “${question.trim()}”, use low-risk prevention: keep the area clean and dry, avoid rubbing or suspected suit/contact irritants, do not scratch or apply an unapproved product, and photograph or log any change at the same lighting. Pause the activity if friction worsens symptoms. ${redFlag ? "Because this finding is flagged for higher concern, contact the crew medical lead now." : "Escalate if it spreads quickly, becomes very painful, blisters, drains, involves the eyes or mouth, or comes with fever or breathing difficulty."}`,
    escalationRecommended: redFlag,
  };
}

function apiError(message: string, code: SkinApiError["code"], status: number) {
  return Response.json({ error: message, code } satisfies SkinApiError, { status });
}

function stripDataUrl(value: string) {
  const commaIndex = value.indexOf(",");
  return value.startsWith("data:") && commaIndex >= 0 ? value.slice(commaIndex + 1) : value;
}

function decodedByteLength(base64: string) {
  return Buffer.byteLength(base64, "base64");
}

function isFollowUpResponse(value: unknown): value is SkinFollowUpResponse {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return typeof candidate.answer === "string" && typeof candidate.escalationRecommended === "boolean";
}

async function parseRequest(request: Request): Promise<SkinApiRequest | null> {
  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("multipart/form-data")) {
    const form = await request.formData();
    const image = form.get("image");
    const mode = form.get("mode") === "followup" ? "followup" : "analyze";

    if (!(image instanceof File)) return null;

    const imageBase64 = Buffer.from(await image.arrayBuffer()).toString("base64");
    if (mode === "analyze") {
      return { mode, imageBase64, mimeType: image.type };
    }

    const question = form.get("question");
    const priorAnalysisJson = form.get("priorAnalysis");
    if (typeof question !== "string" || typeof priorAnalysisJson !== "string") return null;

    const priorAnalysis: unknown = JSON.parse(priorAnalysisJson);
    if (!isSkinAnalysis(priorAnalysis)) return null;
    return { mode, imageBase64, mimeType: image.type, question, priorAnalysis };
  }

  if (!contentType.includes("application/json")) return null;
  const body: unknown = await request.json();
  if (!body || typeof body !== "object") return null;

  const candidate = body as Record<string, unknown>;
  const mode = candidate.mode === "followup" ? "followup" : "analyze";
  if (typeof candidate.imageBase64 !== "string" || typeof candidate.mimeType !== "string") return null;

  if (mode === "analyze") {
    return { mode, imageBase64: candidate.imageBase64, mimeType: candidate.mimeType };
  }

  if (typeof candidate.question !== "string" || !isSkinAnalysis(candidate.priorAnalysis)) return null;
  return {
    mode,
    imageBase64: candidate.imageBase64,
    mimeType: candidate.mimeType,
    question: candidate.question,
    priorAnalysis: candidate.priorAnalysis,
  };
}

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_IMAGE_BYTES * 1.5) {
    return apiError("The image is larger than the 8 MB limit.", "IMAGE_TOO_LARGE", 413);
  }

  let payload: SkinApiRequest | null;
  try {
    payload = await parseRequest(request);
  } catch {
    return apiError("The request could not be read.", "INVALID_REQUEST", 400);
  }

  if (!payload) return apiError("A valid image and request mode are required.", "INVALID_REQUEST", 400);
  if (!SUPPORTED_IMAGE_TYPES.has(payload.mimeType)) {
    return apiError("Upload a JPEG, PNG, or WebP image.", "UNSUPPORTED_IMAGE", 415);
  }

  const imageBase64 = stripDataUrl(payload.imageBase64);
  if (decodedByteLength(imageBase64) > MAX_IMAGE_BYTES) {
    return apiError("The image is larger than the 8 MB limit.", "IMAGE_TOO_LARGE", 413);
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    if (payload.mode === "followup") return Response.json(preventiveFollowUp(payload.question, payload.priorAnalysis));
    return apiError(
      "Gemini is not configured. Add GEMINI_API_KEY to .env.local and restart the server.",
      "AI_NOT_CONFIGURED",
      503,
    );
  }

  const ai = new GoogleGenAI({ apiKey });
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.0-flash";

  try {
    if (payload.mode === "followup") {
      const response = await ai.models.generateContent({
        model,
        contents: [
          {
            role: "user",
            parts: [
              {
                text: `Answer the astronaut's follow-up question using the image and prior triage below. Keep the answer under 120 words, acknowledge uncertainty, and recommend the crew medical lead for treatment decisions.\n\nPrior triage: ${JSON.stringify(payload.priorAnalysis)}\n\nQuestion: ${payload.question}`,
              },
              { inlineData: { data: imageBase64, mimeType: payload.mimeType } },
            ],
          },
        ],
        config: {
          systemInstruction: FOLLOW_UP_INSTRUCTION,
          responseMimeType: "application/json",
          responseJsonSchema: followUpSchema,
        },
      });

      const parsed: unknown = JSON.parse(response.text ?? "");
      if (!isFollowUpResponse(parsed)) throw new Error("Invalid follow-up response shape");
      return Response.json(parsed);
    }

    const response = await ai.models.generateContent({
      model,
      contents: [
        {
          role: "user",
          parts: [
            {
              text: "Review this skin image for autonomous triage. Describe only visible features and plausible spaceflight-related contributors. Return the required structured JSON.",
            },
            { inlineData: { data: imageBase64, mimeType: payload.mimeType } },
          ],
        },
      ],
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseJsonSchema: analysisSchema,
      },
    });

    const parsed: unknown = JSON.parse(response.text ?? "");
    if (!isSkinAnalysis(parsed)) throw new Error("Invalid analysis response shape");

    const analysis: SkinAnalysis = {
      ...parsed,
      confidence: Math.min(85, Math.max(0, parsed.confidence)),
    };
    return Response.json(analysis);
  } catch {
    if (payload.mode === "followup") return Response.json(preventiveFollowUp(payload.question, payload.priorAnalysis));
    return apiError(
      "The remote image review failed. Use the local contingency guidance and contact the crew medical lead.",
      "AI_ERROR",
      502,
    );
  }
}
