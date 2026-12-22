import { google } from "@ai-sdk/google";
import { groq } from "@ai-sdk/groq";
import type { LanguageModel } from "ai";
import { UserError } from "@/lib/result";

// Both of these are free and neither account has a card on it, so the stylist
// can run out but can never cost anything. Keep it that way: don't add billing
// to either account.
//
// Gemini goes first because its free limits suit a whole closet in the prompt.
// Groq's (100 requests a day, 8,000 tokens a minute) only suit a backup.
const GEMINI = "gemini-3.5-flash-lite";
const GROQ = "qwen/qwen3.8-27b"; // Groq's only free model that can see photos

type Model = Extract<LanguageModel, { specificationVersion: "v4" }>;
type CallOptions = Parameters<Model["doGenerate"]>[0];

export const stylistConfigured = () =>
  Boolean(process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GROQ_API_KEY);

/** The services with a key, in the order they're used. */
export function connected(): { name: string; model: Model }[] {
  const services: { name: string; model: Model }[] = [];
  if (process.env.GOOGLE_GENERATIVE_AI_API_KEY) services.push({ name: "Google Gemini", model: google(GEMINI) as Model });
  if (process.env.GROQ_API_KEY) services.push({ name: "Groq", model: quickGroq() });
  return services;
}

/** Checked before a request is counted against anyone's daily allowance. */
export function requireStylist(): void {
  if (!stylistConfigured()) throw new UserError("The stylist isn't set up yet: it needs a free Gemini or Groq key.");
}

/** The model for one request. Make a new one each time: see `withBackup`. */
export function stylistModel(): LanguageModel {
  requireStylist();
  const [first, second] = connected().map((c) => c.model);
  return second ? withBackup(first, second) : first;
}

/** Groq's model thinks at length by default, which would use up the short
 * replies we allow. */
function quickGroq(): Model {
  const model = groq(GROQ) as Model;
  const quick = (options: CallOptions): CallOptions => ({
    ...options,
    reasoning: undefined,
    providerOptions: { ...options.providerOptions, groq: { reasoningEffort: "none" } },
  });
  return {
    specificationVersion: "v4",
    provider: model.provider,
    modelId: model.modelId,
    supportedUrls: model.supportedUrls,
    doGenerate: (options) => model.doGenerate(quick(options)),
    doStream: (options) => model.doStream(quick(options)),
  };
}

/**
 * Use `backup` when `main` fails (out of free requests, down, retired). Once it
 * has switched it stays switched, so one reply isn't split between two models.
 */
export function withBackup(main: Model, backup: Model): Model {
  let switched = false;
  const attempt = async <T>(options: CallOptions, call: (model: Model) => PromiseLike<T>): Promise<T> => {
    if (switched) return call(backup);
    try {
      return await call(main);
    } catch (err) {
      if (options.abortSignal?.aborted) throw err;
      console.warn(`[ai] ${main.modelId} failed, using ${backup.modelId}`, err instanceof Error ? err.message : err);
      switched = true;
      return call(backup);
    }
  };
  return {
    specificationVersion: "v4",
    provider: main.provider,
    modelId: main.modelId,
    // Neither is promised web addresses, so photos are sent as data to both.
    supportedUrls: {},
    doGenerate: (options) => attempt(options, (model) => model.doGenerate(options)),
    doStream: (options) => attempt(options, (model) => model.doStream(options)),
  };
}
