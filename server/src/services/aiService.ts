import { env } from '../config/env';
import { AppError } from '../utils/AppError';

export type MessageIntent = 'casual' | 'technical' | 'general';

export interface ConversationTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface CompanionContext {
  botName: string;
  tone: 'balanced' | 'warm' | 'concise';
  employeeName: string;
  jobTitle: string;
  department: string;
}

const TECHNICAL_KEYWORDS = [
  'code',
  'bug',
  'error',
  'exception',
  'stack',
  'typescript',
  'javascript',
  'react',
  'node',
  'express',
  'mongodb',
  'mongoose',
  'sql',
  'database',
  'api',
  'rest',
  'graphql',
  'docker',
  'kubernetes',
  'git',
  'algorithm',
  'function',
  'class',
  'async',
  'promise',
  'css',
  'tailwind',
  'html',
  'python',
  'java',
  'architecture',
  'deploy',
  'debug',
  'test',
  'jwt',
  'auth',
  'performance',
  'refactor',
  'schema',
  'query',
  'framework',
  'library',
  'regex',
  'linux',
  'server',
];

const CASUAL_KEYWORDS = [
  'stress',
  'stressed',
  'tired',
  'overwhelmed',
  'burnout',
  'motivate',
  'motivation',
  'happy',
  'sad',
  'anxious',
  'weekend',
  'hello',
  'hi ',
  'hey',
  'good morning',
  'good evening',
  'how are you',
  'thank',
  'feeling',
  'break',
  'focus',
  'balance',
  'day',
  'coffee',
  'proud',
  'frustrated',
];

export function classifyMessageIntent(message: string): MessageIntent {
  const lower = message.toLowerCase();
  const hasCodeFence = lower.includes('```') || /[{};()=>]/.test(message);

  let techScore = hasCodeFence ? 2 : 0;
  let casualScore = 0;

  for (const kw of TECHNICAL_KEYWORDS) {
    if (lower.includes(kw)) techScore += 1;
  }
  for (const kw of CASUAL_KEYWORDS) {
    if (lower.includes(kw)) casualScore += 1;
  }

  if (techScore >= 1 && techScore >= casualScore) return 'technical';
  if (casualScore >= 1) return 'casual';
  return 'general';
}

function buildSystemPrompt(ctx: CompanionContext, intent: MessageIntent): string {
  const toneInstruction =
    ctx.tone === 'warm'
      ? 'Use a warm, encouraging, empathetic tone.'
      : ctx.tone === 'concise'
      ? 'Keep replies crisp, direct, and easy to scan.'
      : 'Balance friendliness with clarity and practical depth.';

  const modeInstruction =
    intent === 'technical'
      ? 'The employee is asking a technical or professional work question. Provide accurate, structured, concise guidance with clean code examples or step-by-step reasoning where helpful.'
      : intent === 'casual'
      ? 'The employee is having a personal or everyday conversation (possibly sharing feelings, stress, motivation, or day-to-day reflections). Respond supportively, naturally, and empathetically like a trusted companion without sounding robotic.'
      : 'Respond naturally, adapting to whether the user wants friendly conversation or practical professional guidance.';

  const roleContext =
    ctx.jobTitle && ctx.department
      ? `You are assisting ${ctx.employeeName}, who works as ${ctx.jobTitle} in ${ctx.department}.`
      : ctx.jobTitle
      ? `You are assisting ${ctx.employeeName} (${ctx.jobTitle}).`
      : `You are assisting ${ctx.employeeName}.`;

  return [
    `You are ${ctx.botName}, the personalized AI companion inside UPLIFT (Employee Growth and Personal Companion Platform).`,
    roleContext,
    toneInstruction,
    modeInstruction,
    'Keep responses concise, readable, and genuinely helpful. Never invent fake company policies or claim actions you cannot perform.',
  ].join(' ');
}

export async function generateCompanionReply(
  ctx: CompanionContext,
  history: ConversationTurn[],
  userMessage: string
): Promise<{ reply: string; intentType: MessageIntent; modelUsed: string }> {
  const intentType = classifyMessageIntent(userMessage);

  if (!env.AI_API_KEY || env.AI_API_KEY === 'your_llm_api_key_here') {
    throw new AppError(
      `AI companion is not configured yet. Please set AI_PROVIDER, AI_API_KEY, and AI_MODEL in your server .env file.`,
      503
    );
  }

  const systemPrompt = buildSystemPrompt(ctx, intentType);
  const recentHistory = history.slice(-20);

  if (env.AI_PROVIDER === 'gemini') {
    return callGeminiApi(systemPrompt, recentHistory, userMessage, intentType);
  }

  return callOpenAiCompatibleApi(systemPrompt, recentHistory, userMessage, intentType);
}

async function callGeminiApi(
  systemPrompt: string,
  history: ConversationTurn[],
  userMessage: string,
  intentType: MessageIntent
): Promise<{ reply: string; intentType: MessageIntent; modelUsed: string }> {
  const model = env.AI_MODEL || 'gemini-2.5-flash';
  const baseUrl = env.AI_BASE_URL || 'https://generativelanguage.googleapis.com/v1beta';
  const endpoint = `${baseUrl}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(
    env.AI_API_KEY
  )}`;

  const contents = [
    ...history.map((turn) => ({
      role: turn.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: turn.content }],
    })),
    {
      role: 'user',
      parts: [{ text: userMessage }],
    },
  ];

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig: {
        temperature: intentType === 'technical' ? 0.35 : 0.75,
        maxOutputTokens: 1024,
      },
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new AppError(
      `AI provider (${env.AI_PROVIDER}) returned ${response.status}: ${errorBody.slice(0, 220)}`,
      502
    );
  }

  const data = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };

  const reply = data.candidates?.[0]?.content?.parts
    ?.map((p) => p.text || '')
    .join('')
    .trim();

  if (!reply) {
    throw new AppError('AI provider returned an empty response. Please try again.', 502);
  }

  return { reply, intentType, modelUsed: model };
}

async function callOpenAiCompatibleApi(
  systemPrompt: string,
  history: ConversationTurn[],
  userMessage: string,
  intentType: MessageIntent
): Promise<{ reply: string; intentType: MessageIntent; modelUsed: string }> {
  const providerBaseMap: Record<string, string> = {
    openai: 'https://api.openai.com/v1',
    groq: 'https://api.groq.com/openai/v1',
    openrouter: 'https://openrouter.ai/api/v1',
  };

  const baseUrl = env.AI_BASE_URL || providerBaseMap[env.AI_PROVIDER];
  if (!baseUrl) {
    throw new AppError(
      `Unsupported AI_PROVIDER "${env.AI_PROVIDER}". Use gemini, openai, groq, openrouter, or custom with AI_BASE_URL.`,
      500
    );
  }

  const model = env.AI_MODEL || 'gpt-4o-mini';
  const endpoint = `${baseUrl.replace(/\/$/, '')}/chat/completions`;

  const messages = [
    { role: 'system', content: systemPrompt },
    ...history.map((turn) => ({ role: turn.role, content: turn.content })),
    { role: 'user', content: userMessage },
  ];

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.AI_API_KEY}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: intentType === 'technical' ? 0.35 : 0.75,
      max_tokens: 1024,
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new AppError(
      `AI provider (${env.AI_PROVIDER}) returned ${response.status}: ${errorBody.slice(0, 220)}`,
      502
    );
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };

  const reply = data.choices?.[0]?.message?.content?.trim();
  if (!reply) {
    throw new AppError('AI provider returned an empty response. Please try again.', 502);
  }

  return { reply, intentType, modelUsed: model };
}
