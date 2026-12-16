/**
 * What the widget and the endpoint agree on. Kept free of server imports so the
 * browser bundle can use it.
 */

export const ASSISTANT_PATH = '/assistant'

export const MAX_QUESTION_CHARS = 500

/**
 * Messages per request, the new question included. Odd, because a conversation
 * goes user, assistant, ..., user.
 */
export const MAX_MESSAGES = 7

export type ChatMessage = { content: string; role: 'assistant' | 'user' }

export type AssistantRequest = { collection: string; messages: ChatMessage[] }

export type AssistantResponse = { answer: string } | { error: string }
