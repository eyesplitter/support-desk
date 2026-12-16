import type { FlattenedField, SanitizedCollectionConfig } from 'payload'

import { toWords } from 'payload/shared'

/**
 * Turns a collection's live field configuration into the context the field
 * assistant answers from. Nothing here is written for the assistant by hand:
 * labels, help text (`admin.description`), options and constraints are the same
 * values the admin form itself is rendered from, so the two cannot drift apart.
 */

export type FieldSummary = {
  default?: string
  help?: string
  label: string
  many?: boolean
  maxLength?: number
  name: string
  options?: string[]
  readOnly: boolean
  /** Slug of the collection a relationship, upload or join field points at. */
  relatesTo?: string
  required: boolean
  type: string
}

const plainText = (value: unknown): string | undefined =>
  typeof value === 'string' && value.length > 0 ? value : undefined

function optionLabels(options: unknown): string[] | undefined {
  if (!Array.isArray(options)) return undefined
  return options.map((option) =>
    typeof option === 'string' ? option : (plainText(option.label) ?? String(option.value)),
  )
}

/** Returns null for fields the admin form does not show (password hash, sessions, timestamps, ...). */
export function summarizeField(field: FlattenedField): FieldSummary | null {
  const admin = field.admin as { disabled?: boolean; hidden?: boolean } | undefined
  if (('hidden' in field && field.hidden) || admin?.hidden || admin?.disabled) return null

  // Field types differ in which of these properties they have; read them loosely.
  const loose = field as unknown as Record<string, unknown>
  const relatesTo = loose.relationTo ?? loose.collection
  const defaultValue = loose.defaultValue

  return {
    name: field.name,
    type: field.type,
    default: ['boolean', 'number', 'string'].includes(typeof defaultValue)
      ? String(defaultValue)
      : undefined,
    help: plainText(field.admin?.description),
    label: plainText(field.label) ?? toWords(field.name),
    many: loose.hasMany === true || field.type === 'join' || undefined,
    maxLength: typeof loose.maxLength === 'number' ? loose.maxLength : undefined,
    options: optionLabels(loose.options),
    readOnly: field.admin?.readOnly === true || loose.virtual === true || field.type === 'join',
    relatesTo: Array.isArray(relatesTo) ? relatesTo.join(', ') : plainText(relatesTo),
    required: loose.required === true,
  }
}

export function collectionLabel(collection: SanitizedCollectionConfig): string {
  return plainText(collection.labels?.plural) ?? toWords(collection.slug)
}

function renderField(field: FieldSummary): string {
  const facts = [
    `type: ${field.type}`,
    field.required ? 'required' : 'optional',
    field.readOnly && 'read-only (set by the system)',
    field.many && 'accepts several values',
    field.relatesTo && `links to: ${field.relatesTo}`,
    field.maxLength && `max length: ${field.maxLength}`,
    field.default !== undefined && `default: ${field.default}`,
    field.options && `options: ${field.options.join(' | ')}`,
  ].filter(Boolean)

  return [
    `<field label="${field.label}" name="${field.name}">`,
    facts.join('; '),
    field.help ? `help text: ${field.help}` : 'help text: (none)',
    '</field>',
  ].join('\n')
}

/** The form description that goes into the system prompt. */
export function renderFormContext(collection: SanitizedCollectionConfig): string {
  const fields = collection.flattenedFields
    .map(summarizeField)
    .filter((field): field is FieldSummary => field !== null)
  const notes = plainText(collection.custom?.assistantNotes)

  return [
    `<form name="${collectionLabel(collection)}">`,
    ...fields.map(renderField),
    '</form>',
    ...(notes ? ['<rules>', notes, '</rules>'] : []),
  ].join('\n')
}
