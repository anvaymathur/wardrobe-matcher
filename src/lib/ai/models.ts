// Guardrails that keep the stylist inside the free tiers. This file is also used
// in the browser; the models themselves are in provider.ts.
export const LIMITS = {
  chatOutputTokens: 600,
  suggestOutputTokens: 800,
  maxToolSteps: 4,
  maxMessageChars: 1000,
  maxPhotos: 3,
  dailyRequests: 40,
  dailyRequestsAllUsers: 200,
  historyWindow: 8,
  maxThreadMessages: 40,
  maxClosetItems: 150,
} as const;
