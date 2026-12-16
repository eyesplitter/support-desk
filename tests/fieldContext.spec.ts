import type { FlattenedField, SanitizedCollectionConfig } from 'payload'

import { describe, expect, it } from 'vitest'

import { renderFormContext, summarizeField } from '../src/assistant/fieldContext'

const field = (config: Record<string, unknown>) => config as unknown as FlattenedField

describe('summarizeField', () => {
  it('carries the help text, options and constraints of a field', () => {
    expect(
      summarizeField(
        field({
          name: 'priority',
          type: 'select',
          admin: { description: 'How urgent the problem is.' },
          defaultValue: 'normal',
          options: [{ label: 'Normal', value: 'normal' }, 'urgent'],
          required: true,
        }),
      ),
    ).toMatchObject({
      name: 'priority',
      type: 'select',
      default: 'normal',
      help: 'How urgent the problem is.',
      label: 'Priority',
      options: ['Normal', 'urgent'],
      readOnly: false,
      required: true,
    })
  })

  it('prefers an explicit label and reports relationships', () => {
    expect(
      summarizeField(
        field({
          name: 'tags',
          type: 'relationship',
          hasMany: true,
          label: 'Topics',
          relationTo: 'tags',
        }),
      ),
    ).toMatchObject({ label: 'Topics', many: true, relatesTo: 'tags', required: false })
  })

  it('marks system-managed fields as read-only', () => {
    expect(
      summarizeField(field({ name: 'dueAt', type: 'date', admin: { readOnly: true } }))?.readOnly,
    ).toBe(true)
    expect(
      summarizeField(field({ name: 'overdue', type: 'checkbox', virtual: true }))?.readOnly,
    ).toBe(true)
  })

  it('leaves out fields the form does not show', () => {
    expect(summarizeField(field({ name: 'hash', type: 'text', hidden: true }))).toBeNull()
    expect(
      summarizeField(field({ name: 'createdAt', type: 'date', admin: { hidden: true } })),
    ).toBeNull()
  })
})

describe('renderFormContext', () => {
  const collection = {
    slug: 'tickets',
    custom: { assistantNotes: 'New tickets always start as Open.' },
    flattenedFields: [
      field({
        name: 'subject',
        type: 'text',
        admin: { description: 'One-line summary.' },
        maxLength: 200,
        required: true,
      }),
      field({ name: 'salt', type: 'text', hidden: true }),
    ],
    labels: { plural: 'Tickets' },
  } as unknown as SanitizedCollectionConfig

  it('renders visible fields with their help text, then the business rules', () => {
    const context = renderFormContext(collection)

    expect(context).toContain('<form name="Tickets">')
    expect(context).toContain('<field label="Subject" name="subject">')
    expect(context).toContain('type: text; required; max length: 200')
    expect(context).toContain('help text: One-line summary.')
    expect(context).toContain('<rules>\nNew tickets always start as Open.\n</rules>')
    expect(context).not.toContain('salt')
  })
})
