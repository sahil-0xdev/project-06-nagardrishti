import { classifyGrievanceLocal } from '../algorithms/triage';
import type { GrievanceCategory, SeverityLevel, TriageResult } from '../types/civic';
import { getGeminiApiKey } from './storage';

const ALLOWED_CATEGORIES: GrievanceCategory[] = [
  'waste',
  'waterlogging',
  'pothole',
  'streetlight',
  'drainage',
  'air_dust',
];

/**
 * Optional live multimodal triage using Google Gemini API when a user provides their own key.
 * Automatically falls back to the built-in offline bilingual NLP engine if no key is set
 * or if the network call fails.
 */
export async function triageGrievanceSmart(
  title: string,
  description: string,
  photoDataUrl?: string,
): Promise<TriageResult> {
  const apiKey = getGeminiApiKey();
  const localResult = classifyGrievanceLocal(title, description);

  if (!apiKey) {
    return localResult;
  }

  try {
    const parts: Array<Record<string, unknown>> = [
      {
        text: `You are a civic triage AI for Uttar Pradesh municipal corporations. Classify this citizen grievance into strict JSON with keys: category (one of: waste, waterlogging, pothole, streetlight, drainage, air_dust), severity (integer 1-5), slaHours (integer 6-48), confidence (0-1), summary (concise 1-sentence English action summary), estimatedKg (number >= 0). Respond with JSON only.\nTitle: ${title}\nDescription: ${description}`,
      },
    ];

    if (photoDataUrl && photoDataUrl.startsWith('data:image/')) {
      const [header, data] = photoDataUrl.split(',');
      const mimeMatch = header.match(/data:(image\/[a-zA-Z0-9+.-]+);base64/);
      if (mimeMatch && data) {
        parts.push({ inline_data: { mime_type: mimeMatch[1], data } });
      }
    }

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.15,
          },
        }),
      },
    );

    if (!res.ok) return localResult;
    const json = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) return localResult;

    const parsed = JSON.parse(text) as Partial<{
      category: GrievanceCategory;
      severity: number;
      slaHours: number;
      confidence: number;
      summary: string;
      estimatedKg: number;
    }>;

    const category =
      parsed.category && ALLOWED_CATEGORIES.includes(parsed.category)
        ? parsed.category
        : localResult.category;
    const severity = Math.max(
      1,
      Math.min(5, Math.round(parsed.severity ?? localResult.severity)),
    ) as SeverityLevel;

    return {
      category,
      severity,
      slaHours: Math.max(6, Math.min(72, Math.round(parsed.slaHours ?? localResult.slaHours))),
      confidence: Number(Math.max(0.4, Math.min(0.99, parsed.confidence ?? 0.88)).toFixed(2)),
      summary: typeof parsed.summary === 'string' && parsed.summary.trim() ? parsed.summary.trim() : localResult.summary,
      estimatedKg: Math.max(0, Math.round(parsed.estimatedKg ?? localResult.estimatedKg)),
      source: 'gemini_live',
      keywordsMatched: localResult.keywordsMatched,
    };
  } catch {
    return localResult;
  }
}
