import type { Faker } from '@faker-js/faker'

/**
 * Text building blocks for the demo data. Tickets are assembled from a topic so
 * that subject, description, tags and comments tell a consistent story.
 */

export const TAGS: { description: string; name: string }[] = [
  { name: 'billing', description: 'Invoices, charges, refunds and payment methods.' },
  { name: 'login', description: 'Sign-in, passwords and two-factor authentication.' },
  { name: 'bug', description: 'The product does something it should not.' },
  {
    name: 'feature-request',
    description: 'The customer asks for something the product cannot do yet.',
  },
  { name: 'performance', description: 'Slow pages, timeouts and outages.' },
  { name: 'integration', description: 'API, webhooks and third-party connections.' },
  { name: 'data-export', description: 'Exports, imports and reports.' },
  { name: 'account', description: 'Profile, team members, plans and cancellations.' },
  { name: 'mobile', description: 'Problems specific to the iOS or Android app.' },
  { name: 'onboarding', description: 'Questions from customers in their first weeks.' },
  { name: 'security', description: 'Suspicious activity and access concerns. Handle first.' },
  { name: 'how-to', description: 'Usage questions with no defect behind them.' },
]

type Topic = {
  details: string[]
  subjects: string[]
  /** Names from TAGS; the first is always applied, the rest sometimes. */
  tags: string[]
}

const TOPICS: Topic[] = [
  {
    tags: ['billing', 'account'],
    subjects: [
      'Charged twice for the {month} invoice',
      'Refund request for order #{number}',
      'Invoice shows the wrong VAT number',
      'Card declined when upgrading to Pro',
      'Still billed after cancelling the subscription',
      'Need invoices for {month} resent to accounting',
    ],
    details: [
      'Our bank statement shows two identical charges on the same day.',
      'The finance team needs a corrected document before the end of the month.',
      'The payment page returns "transaction could not be completed" for every card we try.',
      'We cancelled in the account settings three weeks ago and have the confirmation email.',
    ],
  },
  {
    tags: ['login', 'security'],
    subjects: [
      'Cannot log in after password reset',
      'Two-factor code never arrives',
      'Account locked after too many attempts',
      'Password reset email goes to an old address',
      'Login page keeps redirecting back to itself',
      'Unrecognised sign-in from another country',
    ],
    details: [
      'The reset link opens, accepts the new password, and then the old error comes back.',
      'I waited ten minutes and requested the code four times; nothing in spam either.',
      'A colleague who left the company still receives the security emails for this account.',
      'This is blocking our whole team from starting work this morning.',
    ],
  },
  {
    tags: ['bug', 'mobile'],
    subjects: [
      'App crashes when opening the dashboard',
      'Saved changes disappear after refresh',
      'Notification settings reset every night',
      'Search returns no results for exact matches',
      'Date picker shows the wrong month on Android',
      'Uploaded avatar is displayed rotated',
    ],
    details: [
      'It started right after the latest update; reinstalling did not help.',
      'I can reproduce it every time on two different devices.',
      'A screenshot of the error is attached to the first comment.',
      'It works in a private browser window, so it may be related to cached data.',
    ],
  },
  {
    tags: ['performance', 'bug'],
    subjects: [
      'Reports page takes over a minute to load',
      'Timeouts when saving large projects',
      'Dashboard is slow every morning around 9:00',
      'Bulk import hangs at 80%',
      'Getting 504 errors on the API since {month}',
    ],
    details: [
      'The page used to load in two or three seconds a month ago.',
      'Smaller projects save fine; the problem starts at roughly 2,000 items.',
      'Our monitoring shows response times above 30 seconds for this endpoint.',
      'Several customers of ours have started complaining as well.',
    ],
  },
  {
    tags: ['integration', 'how-to'],
    subjects: [
      'Webhook deliveries failing with 401',
      'Slack integration stopped posting updates',
      'API rate limit seems lower than documented',
      'How to rotate an API key without downtime?',
      'Calendar sync creates duplicate events',
      'SSO setup with Okta: metadata URL rejected',
    ],
    details: [
      'Nothing changed on our side; the same payload was accepted last week.',
      'The integration page says "connected" but nothing has arrived since Monday.',
      'We followed the public documentation step by step.',
      'We need to know before our release on {weekday}.',
    ],
  },
  {
    tags: ['data-export', 'how-to'],
    subjects: [
      'CSV export is missing the last column',
      'Export of {month} data never arrives by email',
      'Import fails on rows with special characters',
      'Need a full data export before contract renewal',
      'Scheduled report shows last week instead of this week',
    ],
    details: [
      'The file opens, but the totals do not match what the screen shows.',
      'The progress bar completes and then nothing happens.',
      'Names with accents are replaced by question marks.',
      'Legal asked for a complete copy of our data in a machine-readable format.',
    ],
  },
  {
    tags: ['feature-request'],
    subjects: [
      'Please add dark mode to the reports page',
      'Request: export to Excel, not only CSV',
      'Can we get per-team permissions?',
      'Would like to bulk-edit due dates',
      'Request: keyboard shortcuts for common actions',
    ],
    details: [
      'This would save our team a few hours every week.',
      'We currently work around it with a spreadsheet, which is error-prone.',
      'It is the main thing keeping two other departments from adopting the product.',
      'Happy to join a call and explain the use case in more detail.',
    ],
  },
  {
    tags: ['onboarding', 'account', 'how-to'],
    subjects: [
      'How do I invite the rest of my team?',
      'Cannot find where to change the workspace name',
      'Question about migrating from our old tool',
      'Which plan includes audit logs?',
      'Trial ended early: was that intended?',
    ],
    details: [
      'We signed up last week and are still finding our way around.',
      'The help centre article seems to describe an older version of the screen.',
      'We have about {number} records in the old system.',
      'A short pointer in the right direction would be enough.',
    ],
  },
]

const OPENERS = ['Hello,', 'Hi team,', 'Good morning,', 'Hi,', 'Hello support,']

const CLOSERS = [
  'Thanks in advance.',
  'Please let me know what else you need from me.',
  'This is fairly urgent for us.',
  'Thank you.',
  'Looking forward to your reply.',
]

const AGENT_REPLIES = [
  'Thanks for the report. I can reproduce this on our side and have passed it to engineering.',
  'Could you tell me which browser and version you are using, and roughly when it last worked?',
  'I have issued the correction; you should see it within three to five business days.',
  'A fix went out this morning. Could you try again and confirm it works for you now?',
  'I reset the affected setting on your account. Please sign out and back in once.',
  'Sorry for the trouble. I am looking into it now and will update you by the end of the day.',
  'This is expected behaviour, but I agree it is confusing. Here is how to get the result you want.',
  'I have sent the documents to the address on file. Let me know if they do not arrive.',
]

const INTERNAL_NOTES = [
  'Checked the logs: the error starts right after the deploy on Tuesday.',
  'Same root cause as two other tickets this week. Linking them for engineering.',
  'Customer is on a legacy plan; the limit they hit does not apply to new plans.',
  'Escalated to the payments team, waiting for their answer.',
  'Called the customer, they will send a screen recording.',
  'Workaround confirmed. Leaving open until the permanent fix ships.',
]

const CUSTOMER_FOLLOW_UPS = [
  'Customer replied by email: it works now, thank you.',
  'Customer replied by email: still seeing the same problem this morning.',
  'Customer sent the requested details, see attachment.',
  'Customer asked for an update.',
]

function fill(faker: Faker, template: string): string {
  return template
    .replace('{month}', faker.date.month())
    .replace('{weekday}', faker.date.weekday())
    .replace('{number}', String(faker.number.int({ max: 98000, min: 1200 })))
}

export function ticketContent(faker: Faker): {
  description: string
  subject: string
  tags: string[]
} {
  const topic = faker.helpers.arrayElement(TOPICS)
  const [mainTag, ...otherTags] = topic.tags
  const details = faker.helpers.arrayElements(topic.details, { max: 3, min: 2 })

  return {
    description: [
      faker.helpers.arrayElement(OPENERS),
      details.map((detail) => fill(faker, detail)).join(' '),
      faker.helpers.arrayElement(CLOSERS),
    ].join('\n\n'),
    subject: fill(faker, faker.helpers.arrayElement(topic.subjects)),
    tags: [mainTag, ...otherTags.filter(() => faker.datatype.boolean(0.35))],
  }
}

export function commentContent(faker: Faker): { body: string; internal: boolean } {
  const roll = faker.number.float()
  if (roll < 0.25) return { body: faker.helpers.arrayElement(INTERNAL_NOTES), internal: true }
  if (roll < 0.45) return { body: faker.helpers.arrayElement(CUSTOMER_FOLLOW_UPS), internal: false }
  return { body: faker.helpers.arrayElement(AGENT_REPLIES), internal: false }
}
