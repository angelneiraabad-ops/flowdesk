// ============================================================
// aiClient — LA ÚNICA puerta de FlowDesk hacia modelos de IA.
//
// Principios (sección 6 del contexto):
//  1. No casarse con ningún proveedor: cambiar de modelo o de
//     proveedor es un cambio en .env.local, no una reescritura.
//  2. Reparto por tipo de tarea: cada tarea puede usar un
//     proveedor y modelo distintos, elegidos por variables de
//     entorno. Nada de nombres de modelo o proveedor en el código.
//
//     · "reasoning"  → diseñar/rediseñar fases (razonamiento)
//     · "documents"  → leer/extraer datos de documentos
//     · "frequent"   → textos cortos, clasificación (alta frecuencia)
//
// Nadie más en el código debe importar SDKs ni llamar a APIs de IA.
// ============================================================

import Anthropic from "@anthropic-ai/sdk";

export type AiTask = "reasoning" | "documents" | "frequent";

export type AiProvider = "anthropic" | "gemini" | "groq";

export interface AiMessage {
  role: "user" | "assistant";
  content: string;
}

export interface AiCallOptions {
  /** Instrucciones de sistema (quién es el modelo, reglas, formato). */
  system?: string;
  maxTokens?: number;
}

/** Respuesta del modelo + quién la atendió (para logs e interfaz). */
export interface AiResponse {
  text: string;
  provider: AiProvider;
  model: string;
}

// --- Resolución de configuración por tarea -------------------

interface TaskConfig {
  provider: AiProvider;
  model: string;
  apiKey: string;
}

const SUPPORTED_PROVIDERS: AiProvider[] = ["anthropic", "gemini", "groq"];

/**
 * Config de una tarea desde .env.local. Cadena de respaldo: la
 * variable específica de la tarea (AI_PROVIDER_REASONING…) manda;
 * si falta, se usa el comodín (AI_PROVIDER / AI_MODEL / AI_API_KEY,
 * el esquema de las primeras fases, que sigue siendo válido).
 * Devuelve null si falta modelo o clave → esa tarea va en modo demo.
 */
function resolveTask(task: AiTask): TaskConfig | null {
  const suffix = task.toUpperCase(); // REASONING | DOCUMENTS | FREQUENT
  const provider = (process.env[`AI_PROVIDER_${suffix}`] ??
    process.env.AI_PROVIDER ??
    "anthropic") as AiProvider;
  const model = process.env[`AI_MODEL_${suffix}`] ?? process.env.AI_MODEL;
  const apiKey = keyForProvider(provider);

  if (!SUPPORTED_PROVIDERS.includes(provider)) {
    throw new Error(
      `Proveedor de IA no soportado: "${provider}" (tarea ${task}). ` +
        "Valores válidos: anthropic, gemini, groq. Impleméntalo en src/lib/ai/aiClient.ts.",
    );
  }
  if (!model || !apiKey) return null;
  return { provider, model, apiKey };
}

function keyForProvider(provider: AiProvider): string | undefined {
  switch (provider) {
    case "anthropic":
      // AI_API_KEY es el nombre antiguo (cuando solo había Anthropic);
      // se mantiene como respaldo para no romper .env.local existentes.
      return process.env.AI_API_KEY_ANTHROPIC ?? process.env.AI_API_KEY;
    case "gemini":
      return process.env.AI_API_KEY_GEMINI;
    case "groq":
      return process.env.AI_API_KEY_GROQ;
  }
}

/**
 * ¿Tiene esta tarea un modelo real configurado (proveedor + modelo
 * + clave)? Si no, la aplicación usa el modo demo para esa tarea.
 */
export function isAiConfigured(task: AiTask = "reasoning"): boolean {
  return resolveTask(task) !== null;
}

// --- Llamada principal ---------------------------------------

/**
 * Envía una conversación al modelo configurado para la tarea y
 * devuelve su texto junto al proveedor/modelo que respondió.
 * Lanza un Error con mensaje claro si la llamada falla; el
 * llamador decide si recurre al modo demo.
 */
export async function callModel(
  task: AiTask,
  messages: AiMessage[],
  options: AiCallOptions = {},
): Promise<AiResponse> {
  const config = resolveTask(task);
  if (!config) {
    throw new Error(
      `La tarea "${task}" no tiene modelo configurado en .env.local. ` +
        "Comprueba isAiConfigured() antes de llamar, o usa el modo demo.",
    );
  }

  const startedAt = Date.now();
  try {
    const text = await dispatch(config, messages, options);
    console.log(
      `[aiClient] ${task} → ${config.provider}/${config.model} · ${Date.now() - startedAt} ms`,
    );
    return { text, provider: config.provider, model: config.model };
  } catch (error) {
    console.error(
      `[aiClient] ${task} → ${config.provider}/${config.model} FALLÓ · ${Date.now() - startedAt} ms:`,
      error instanceof Error ? error.message : error,
    );
    throw error;
  }
}

function dispatch(
  config: TaskConfig,
  messages: AiMessage[],
  options: AiCallOptions,
): Promise<string> {
  switch (config.provider) {
    case "anthropic":
      return callAnthropic(config, messages, options);
    case "gemini":
      return callGemini(config, messages, options);
    case "groq":
      return callGroq(config, messages, options);
  }
}

// --- Proveedor: Anthropic (SDK oficial) ----------------------
// El SDK ya reintenta solo los errores 429/5xx (max_retries=2),
// así que no necesita nuestro reintento manual.

async function callAnthropic(
  config: TaskConfig,
  messages: AiMessage[],
  options: AiCallOptions,
): Promise<string> {
  const client = new Anthropic({ apiKey: config.apiKey });

  const response = await client.messages.create({
    model: config.model,
    max_tokens: options.maxTokens ?? 16000,
    system: options.system,
    messages,
  });

  // Los clasificadores de seguridad pueden declinar una petición:
  // llega un HTTP 200 con stop_reason "refusal" y sin contenido útil.
  if (response.stop_reason === "refusal") {
    throw new Error("El modelo declinó la petición (stop_reason: refusal).");
  }

  return response.content
    .filter((block) => block.type === "text")
    .map((block) => block.text)
    .join("\n");
}

// --- Proveedor: Google Gemini (REST) -------------------------

interface GeminiResponse {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> };
  }>;
}

async function callGemini(
  config: TaskConfig,
  messages: AiMessage[],
  options: AiCallOptions,
): Promise<string> {
  const body = {
    // Gemini llama "model" al rol del asistente.
    contents: messages.map((message) => ({
      role: message.role === "assistant" ? "model" : "user",
      parts: [{ text: message.content }],
    })),
    ...(options.system
      ? { system_instruction: { parts: [{ text: options.system }] } }
      : {}),
    generationConfig: { maxOutputTokens: options.maxTokens ?? 16000 },
  };

  const response = await fetchWithRetry(
    "gemini",
    `https://generativelanguage.googleapis.com/v1beta/models/${config.model}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": config.apiKey,
      },
      body: JSON.stringify(body),
    },
  );

  const data = (await response.json()) as GeminiResponse;
  const text = data.candidates?.[0]?.content?.parts
    ?.map((part) => part.text ?? "")
    .join("\n")
    .trim();

  if (!text) {
    throw new Error("Gemini respondió sin texto utilizable.");
  }
  return text;
}

// --- Proveedor: Groq (REST, API compatible con OpenAI) -------

interface GroqResponse {
  choices?: Array<{ message?: { content?: string } }>;
}

async function callGroq(
  config: TaskConfig,
  messages: AiMessage[],
  options: AiCallOptions,
): Promise<string> {
  const body = {
    model: config.model,
    messages: [
      ...(options.system
        ? [{ role: "system" as const, content: options.system }]
        : []),
      ...messages,
    ],
    max_completion_tokens: options.maxTokens ?? 16000,
  };

  const response = await fetchWithRetry(
    "groq",
    "https://api.groq.com/openai/v1/chat/completions",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify(body),
    },
  );

  const data = (await response.json()) as GroqResponse;
  const text = data.choices?.[0]?.message?.content?.trim();

  if (!text) {
    throw new Error("Groq respondió sin texto utilizable.");
  }
  return text;
}

// --- Reintento breve ante límites del free tier --------------
// Los planes gratuitos limitan peticiones por minuto. Ante un 429
// (límite) o 503 (sobrecarga) esperamos un poco y reintentamos UNA
// vez; si persiste, el error sube y el llamador cae al modo demo.

async function fetchWithRetry(
  provider: string,
  url: string,
  init: RequestInit,
): Promise<Response> {
  let response = await fetch(url, init);

  if (response.status === 429 || response.status === 503) {
    const waitMs = retryDelayMs(response);
    console.warn(
      `[aiClient] ${provider} limitó la petición (HTTP ${response.status}); reintento en ${waitMs} ms`,
    );
    await new Promise((resolve) => setTimeout(resolve, waitMs));
    response = await fetch(url, init);
  }

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      `${provider} respondió HTTP ${response.status}. ${detail.slice(0, 300)}`,
    );
  }
  return response;
}

function retryDelayMs(response: Response): number {
  const header = response.headers.get("retry-after");
  const seconds = header ? Number(header) : NaN;
  // Tope de 3 s: si el proveedor pide esperar más, no colgamos la
  // interfaz; probamos una vez igualmente y, si falla, modo demo.
  return Number.isFinite(seconds)
    ? Math.min(Math.max(seconds * 1000, 500), 3000)
    : 1500;
}
