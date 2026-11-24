import { config } from './config.js';
import { HttpError } from './http_utils.js';

const request_timeout_ms = 45000;

interface GeminiResponse {
  candidates?: { content?: { parts?: { text?: string }[] } }[];
}

export function is_ai_configured(): boolean {
  return config.ai_provider === 'gemini' && config.ai_api_key.length > 0 && config.ai_model.length > 0;
}

function assert_configured(): void {
  if (config.ai_provider !== 'gemini') {
    throw new HttpError(503, `ai provider "${config.ai_provider}" is not supported. use gemini.`);
  }
  if (!config.ai_api_key) throw new HttpError(503, 'ai is not set up. add AI_API_KEY to backend/.env');
}

export async function generate_text(system: string, prompt: string): Promise<string> {
  assert_configured();
  const url = `${config.ai_base_url}/models/${encodeURIComponent(config.ai_model)}:generateContent`;
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'x-goog-api-key': config.ai_api_key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: 2000 },
      }),
      signal: AbortSignal.timeout(request_timeout_ms),
    });
  } catch (error) {
    console.error('ai request failed:', error instanceof Error ? (error.cause ?? error) : error);
    throw new HttpError(502, 'could not reach the ai service');
  }
  if (response.status === 429) throw new HttpError(429, 'the ai service is busy or over its limit. try again later.');
  if (response.status === 400 || response.status === 401 || response.status === 403) {
    throw new HttpError(502, 'the ai service rejected the request. check AI_API_KEY and AI_MODEL in backend/.env');
  }
  if (response.status === 404) throw new HttpError(502, `the ai model "${config.ai_model}" was not found. check AI_MODEL`);
  if (!response.ok) throw new HttpError(502, `the ai service returned status ${response.status}`);
  const data = (await response.json()) as GeminiResponse;
  const text = (data.candidates?.[0]?.content?.parts ?? []).map((part) => part.text ?? '').join('').trim();
  if (!text) throw new HttpError(502, 'the ai service returned no text. try again.');
  return text;
}
