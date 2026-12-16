import type Anthropic from '@anthropic-ai/sdk'
import type { Endpoint, PayloadRequest, SanitizedCollectionConfig } from 'payload'

import type { AssistantRequest, AssistantResponse } from './contract'

import { askAssistant } from './claude'
import { ASSISTANT_PATH, MAX_MESSAGES, MAX_QUESTION_CHARS } from './contract'
import { buildSystemPrompt } from './prompt'
import { createRateLimiter } from './rateLimit'

/** Generous for an answer of a few sentences; bounds what a forged history can cost. */
const MAX_ANSWER_CHARS = 4000

const rateLimiter = createRateLimiter({ limit: 10, windowMs: 60_000 })

function parseBody(body: unknown): AssistantRequest | null {
  if (!body || typeof body !== 'object') return null
  const { collection, messages } = body as Record<string, unknown>

  if (typeof collection !== 'string') return null
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > MAX_MESSAGES) {
    return null
  }

  const valid = messages.every((message, index) => {
    if (!message || typeof message !== 'object') return false
    const { content, role } = message as Record<string, unknown>
    if (typeof content !== 'string' || content.trim().length === 0) return false
    // The conversation is user, assistant, user, ... and ends on the new question.
    const expectedRole = (messages.length - 1 - index) % 2 === 0 ? 'user' : 'assistant'
    if (role !== expectedRole) return false
    return content.length <= (role === 'user' ? MAX_QUESTION_CHARS : MAX_ANSWER_CHARS)
  })

  return valid ? { collection, messages: messages as AssistantRequest['messages'] } : null
}

/** The assistant only describes forms the user can open in the admin. */
function findVisibleCollection(
  req: PayloadRequest,
  slug: string,
): null | SanitizedCollectionConfig {
  const collection = req.payload.config.collections.find((candidate) => candidate.slug === slug)
  if (!collection || !req.user) return null

  const { hidden } = collection.admin
  const isHidden =
    typeof hidden === 'function' ? hidden({ user: req.user as never }) : Boolean(hidden)
  return isHidden ? null : collection
}

const reply = (body: AssistantResponse, status: number, headers?: HeadersInit) =>
  Response.json(body, { headers, status })

/**
 * POST /api/assistant  { collection, messages }
 *
 * Answers "what does this field mean / how do I fill it in" for one admin form.
 * Logged-in staff only, bounded input, rate limited per user.
 */
export const assistantEndpoint: Endpoint = {
  handler: async (req) => {
    if (!req.user) return reply({ error: 'You must be logged in.' }, 401)

    const body = parseBody(await req.json?.().catch(() => null))
    if (!body) {
      return reply({ error: `Ask a question of up to ${MAX_QUESTION_CHARS} characters.` }, 400)
    }

    const collection = findVisibleCollection(req, body.collection)
    if (!collection) return reply({ error: 'Unknown form.' }, 404)

    const retryAfter = rateLimiter.check(String(req.user.id))
    if (retryAfter > 0) {
      return reply({ error: `Too many questions. Try again in ${retryAfter} seconds.` }, 429, {
        'Retry-After': String(retryAfter),
      })
    }

    const result = await askAssistant({
      logger: req.payload.logger,
      messages: body.messages satisfies Anthropic.MessageParam[],
      system: buildSystemPrompt(collection, req.user.role),
    })

    return result.ok
      ? reply({ answer: result.answer }, 200)
      : reply({ error: result.message }, result.status)
  },
  method: 'post',
  path: ASSISTANT_PATH,
}
