import type { Payload } from 'payload'

import Anthropic from '@anthropic-ai/sdk'

import { env } from '../env'

/**
 * The cheapest current Claude model: the task is short question answering over
 * a page of provided context, and it keeps a public demo close to free.
 */
const MODEL = 'claude-haiku-5-5'
/** A ceiling on cost per request; answers are a few sentences. */
const MAX_OUTPUT_TOKENS = 2000
/** A chat reply that takes longer than this is worse than an error message. */
const TIMEOUT_MS = 20_000

export type AssistantReply =
  | { answer: string; ok: true }
  /** `message` is safe to show to the user; details go to the server log. */
  | { message: string; ok: false; status: number }

let client: Anthropic | null = null

/**
 * Asks the model. Never throws for provider problems: every failure becomes a
 * reply the widget can display, so a broken or missing AI provider cannot take
 * the admin panel down with it.
 */
export async function askAssistant({
  logger,
  messages,
  system,
}: {
  logger: Payload['logger']
  messages: Anthropic.MessageParam[]
  system: string
}): Promise<AssistantReply> {
  if (!env.anthropicApiKey) {
    return { message: 'The assistant is not set up on this server.', ok: false, status: 503 }
  }
  client ??= new Anthropic({ apiKey: env.anthropicApiKey, maxRetries: 1, timeout: TIMEOUT_MS })

  try {
    const response = await client.messages.create({
      max_tokens: MAX_OUTPUT_TOKENS,
      messages,
      model: MODEL,
      output_config: { effort: 'low' },
      system,
    })

    const answer = response.content
      .filter((block) => block.type === 'text')
      .map((block) => block.text)
      .join('')
      .trim()

    if (response.stop_reason === 'refusal' || !answer) {
      logger.warn({ msg: 'Assistant returned no answer', stopReason: response.stop_reason })
      return { message: 'The assistant could not answer that question.', ok: false, status: 502 }
    }
    return { answer, ok: true }
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) {
      logger.warn({ msg: 'Assistant provider rate limit reached' })
      return { message: 'The assistant is busy. Try again in a minute.', ok: false, status: 503 }
    }
    if (error instanceof Anthropic.APIConnectionError) {
      // Includes timeouts.
      logger.warn({ msg: 'Assistant provider unreachable or timed out' })
      return {
        message: 'The assistant did not respond in time. Try again.',
        ok: false,
        status: 504,
      }
    }
    if (error instanceof Anthropic.APIError) {
      // Bad key, exhausted credit, provider outage: ours to fix, not the user's.
      logger.error({
        msg: 'Assistant provider error',
        providerMessage: error.message,
        status: error.status,
      })
      return { message: 'The assistant is unavailable right now.', ok: false, status: 502 }
    }
    throw error
  }
}
