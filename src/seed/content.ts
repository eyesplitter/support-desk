import type { Faker } from '@faker-js/faker'

import type { TicketStatus } from '../domain/ticketWorkflow'

/**
 * Text building blocks for the demo data. A ticket is assembled from a topic, so
 * its subject, description, tags and comment thread tell one consistent story.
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

type Case = {
  /** The agent's last public reply once a ticket with this subject is resolved. */
  resolution: string
  subject: string
}

export type Topic = {
  cases: Case[]
  /** Sentences for the ticket description. */
  details: string[]
  /** Internal notes an agent would leave on this kind of problem. */
  notes: string[]
  /** Names from TAGS; the first is always applied, the rest sometimes. */
  tags: string[]
}

const PROJECTS = [
  'Website Redesign',
  'Q3 Launch',
  'Mobile App',
  'Onboarding Flow',
  'Data Migration',
  'Brand Refresh',
  'Customer Portal',
  'Annual Report',
  'Sales Playbook',
  'Partner Program',
  'Checkout Revamp',
  'Holiday Campaign',
  'Office Move',
  'Security Audit',
  'Pricing Update',
  'Support Handbook',
  'Beta Program',
  'Help Centre',
  'Hiring Plan',
  'Product Tour',
  'Analytics Rollout',
  'Warehouse Sync',
  'Loyalty Program',
  'Vendor Review',
  'Roadmap 2027',
  'Design System',
]

/**
 * `{slot}` placeholders in the templates below are replaced by one of these.
 * Every subject has at least one, so the same subject rarely appears twice.
 */
const SLOTS: Record<string, (faker: Faker) => string> = {
  app: (faker) =>
    faker.helpers.arrayElement([
      'Slack',
      'Okta',
      'Zapier',
      'HubSpot',
      'Jira',
      'Salesforce',
      'Google Calendar',
      'Microsoft Teams',
    ]),
  area: (faker) =>
    faker.helpers.arrayElement([
      'reports page',
      'dashboard',
      'project board',
      'team settings',
      'activity feed',
      'calendar view',
      'notifications panel',
      'audit log',
      'search results',
      'customer list',
    ]),
  browser: (faker) => faker.helpers.arrayElement(['Chrome', 'Firefox', 'Safari', 'Edge']),
  code: (faker) =>
    `${faker.string.alpha({ casing: 'upper', length: 2 })}-${faker.number.int({ max: 9999, min: 1000 })}`,
  count: (faker) => String(faker.number.int({ max: 40, min: 3 })),
  country: (faker) => faker.location.country(),
  device: (faker) =>
    faker.helpers.arrayElement(['iPhone', 'iPad', 'Android phone', 'Android tablet']),
  format: (faker) => faker.helpers.arrayElement(['CSV', 'Excel', 'PDF', 'JSON']),
  minutes: (faker) => String(faker.number.int({ max: 45, min: 2 })),
  month: (faker) => faker.date.month(),
  number: (faker) => String(faker.number.int({ max: 98000, min: 1200 })),
  percent: (faker) => String(faker.number.int({ max: 95, min: 15 })),
  person: (faker) => faker.person.firstName(),
  plan: (faker) => faker.helpers.arrayElement(['Free', 'Pro', 'Enterprise']),
  project: (faker) => faker.helpers.arrayElement(PROJECTS),
  seats: (faker) => String(faker.number.int({ max: 60, min: 3 })),
  seconds: (faker) => String(faker.number.int({ max: 120, min: 20 })),
  time: (faker) =>
    `${faker.number.int({ max: 18, min: 7 })}:${faker.helpers.arrayElement(['00', '30'])}`,
  version: (faker) =>
    `4.${faker.number.int({ max: 14, min: 0 })}.${faker.number.int({ max: 9, min: 0 })}`,
  weekday: (faker) => faker.date.weekday(),
}

const TOPICS: Topic[] = [
  {
    tags: ['billing', 'account'],
    cases: [
      {
        subject: 'Charged twice for the {month} invoice (#{number})',
        resolution:
          'I have refunded the duplicate charge. It should appear on your statement within three to five business days.',
      },
      {
        subject: 'Refund request for order #{number}',
        resolution:
          'The refund is approved and on its way to the original payment method. Allow three to five business days.',
      },
      {
        subject: 'Invoice #{number} shows the wrong VAT number',
        resolution:
          'A corrected invoice with the right VAT number is attached and has also been sent to your billing address.',
      },
      {
        subject: 'Card declined when upgrading to {plan} with {seats} seats',
        resolution:
          'The bank was blocking the payment as unusual. The retry went through, and your new plan is active.',
      },
      {
        subject: 'Still billed in {month} after cancelling (invoice #{number})',
        resolution:
          'The subscription is now cancelled and the charge made after your cancellation is refunded in full.',
      },
      {
        subject: 'Need invoice #{number} and the later ones resent to accounting',
        resolution:
          'I have sent the invoices to the accounting address on file. Let me know if they do not arrive.',
      },
      {
        subject: 'Invoice #{number} lists {seats} seats, we have fewer',
        resolution:
          'I removed the deactivated users from the seat count and issued a credit note for the difference.',
      },
      {
        subject: 'Switching {seats} seats from monthly to annual billing',
        resolution:
          'Your workspace is on annual billing now. The unused part of this month was credited to the new invoice.',
      },
      {
        subject: 'Payment failed email, but the card was charged (#{number})',
        resolution:
          'The payment did go through; the email was sent by mistake. Your account is paid up and nothing is owed.',
      },
      {
        subject: 'Please change the billing address on invoice #{number}',
        resolution:
          'The billing address is updated. A corrected invoice is attached, and future ones will use the new address.',
      },
    ],
    details: [
      'Our bank statement shows the charge clearly, and I can send a copy if needed.',
      'The finance team needs a corrected document before the end of the month.',
      'We have the confirmation email from {month} and can forward it.',
      'The amount does not match the quote we were sent in {month}.',
      'Our accountant will not accept the invoice in its current form.',
      'This is the second month in a row we have had to ask about billing.',
    ],
    notes: [
      'Checked with the payment provider; their record matches what the customer describes.',
      'Escalated to the payments team, waiting for their answer.',
      'Customer is on a legacy plan; the old price still applies until renewal.',
      'Within policy, so no approval from finance is needed.',
    ],
  },
  {
    tags: ['login', 'security'],
    cases: [
      {
        subject: '{person} cannot log in after a password reset',
        resolution:
          'An old session was interfering with the new password. I signed out all sessions, and the login works now.',
      },
      {
        subject: 'Two-factor codes arrive {minutes} minutes late on my {device}',
        resolution:
          'The text message provider had delivery delays. I switched your account to app-based codes, which arrive instantly.',
      },
      {
        subject: 'Account locked after {count} failed attempts',
        resolution:
          'I have cleared the lock. You can log in again, and the reset link I sent lets you choose a new password.',
      },
      {
        subject: 'Password reset email for {person} goes to an old address',
        resolution:
          'The old address is removed. Reset and security emails now go to the current one only.',
      },
      {
        subject: 'Login page keeps redirecting back to itself in {browser} ({version})',
        resolution:
          'A blocked cookie caused the loop. The fix is released; please reload the page and sign in again.',
      },
      {
        subject: 'Unrecognised sign-in on {weekday} from {country}',
        resolution:
          'We found no sign of unauthorised access. All sessions were ended, and your new password is the only way in.',
      },
      {
        subject: 'Former employee {person} still has access to our workspace',
        resolution:
          'The account is deactivated and its sessions are ended. Their tickets were moved to the workspace owner.',
      },
      {
        subject: 'Lost my {device}, need to reset two-factor for {person}',
        resolution:
          'Two-factor authentication has been reset after verifying your identity. Please set it up again at the next sign-in.',
      },
      {
        subject: '"Session expired" every {minutes} minutes in {browser}',
        resolution:
          'Your workspace had a very short session timeout configured. I restored the default of eight hours.',
      },
      {
        subject: 'Sign-in link sent at {time} opens the login page again',
        resolution:
          'Sign-in links are valid for fifteen minutes and only once. I sent a fresh one, which should let you in.',
      },
    ],
    details: [
      'I have tried several times today with the same result.',
      'I checked the spam folder and asked our IT person; nothing on our side has changed.',
      'This is blocking our whole team from starting work this morning.',
      'Nobody on our side recognises what the alert email describes.',
      'It started on {weekday} and happens on every device I have tried.',
      'A colleague in the same office has no problem at all.',
    ],
    notes: [
      'Auth log confirms what the customer describes.',
      'Verified identity over the phone using the billing contact on file.',
      'No suspicious activity on the account in the last 30 days.',
      'Sessions revoked as a precaution.',
    ],
  },
  {
    tags: ['bug', 'mobile'],
    cases: [
      {
        subject: 'App {version} crashes when opening the {area} on {device}',
        resolution:
          'The crash is fixed in the latest version, which is in the stores now. Please update and let me know if it comes back.',
      },
      {
        subject: 'Saved changes on the {area} disappear after refresh ({browser})',
        resolution:
          'Changes were not being saved when two tabs were open. A fix went out this morning; could you confirm it works now?',
      },
      {
        subject: 'Notification settings reset every night since {version}',
        resolution:
          'A nightly job was overwriting the settings. It is corrected, and I restored your previous choices.',
      },
      {
        subject: 'Search finds nothing for "{project}"',
        resolution:
          'The search index for your workspace was out of date. I rebuilt it, and the project shows up now.',
      },
      {
        subject: 'Date picker opens on {month} instead of today on {device}',
        resolution:
          'The picker was reading the wrong time zone on that device. The fix is released in the latest app version.',
      },
      {
        subject: 'Avatar uploaded by {person} is displayed rotated',
        resolution:
          'We now read the orientation stored in the photo. Please upload the picture once more and it will display upright.',
      },
      {
        subject: '{area}: buttons do not respond in {browser} ({version})',
        resolution:
          'A browser extension was blocking one of our scripts. We changed how it loads, so the buttons work with the extension on.',
      },
      {
        subject: 'Blank screen after updating to {version} on {device}',
        resolution:
          'Cached data from the previous version caused the blank screen. I cleared it on our side; reopening the app is enough.',
      },
      {
        subject: 'Comments are posted twice from the {device} app ({version})',
        resolution:
          'The app retried on a slow connection and posted twice. That is fixed, and I removed the duplicate comments.',
      },
      {
        subject: 'Sorting on the {area} ignores the selected column in {browser}',
        resolution:
          'Sorting was being reset by a saved view. Engineering has shipped the correction, and I tested it on your account.',
      },
    ],
    details: [
      'It started right after the latest update; reinstalling did not help.',
      'I can reproduce it every time on two different devices.',
      'A screenshot of the error is attached to the first comment.',
      'It works in a private browser window, so it may be related to cached data.',
      'Other people on my team see the same thing.',
      'Nothing unusual shows up until I open that screen.',
    ],
    notes: [
      'Reproduced on the latest build and filed with engineering.',
      'Same root cause as two other tickets this week. Linking them for engineering.',
      'Engineering has a fix in review.',
      'Workaround confirmed. Leaving open until the permanent fix ships.',
    ],
  },
  {
    tags: ['performance', 'bug'],
    cases: [
      {
        subject: 'The {area} takes {seconds} seconds to load',
        resolution:
          'We added a database index for this page, and it now loads in under two seconds on your account.',
      },
      {
        subject: 'Timeouts when saving the "{project}" project',
        resolution:
          'Large projects are now saved in smaller parts, so the timeout no longer occurs. Your last changes are intact.',
      },
      {
        subject: 'Dashboard is slow every morning around {time}',
        resolution:
          'A scheduled report was competing with the dashboard at that hour. We moved it to the night, and mornings are fast again.',
      },
      {
        subject: 'Bulk import hangs at {percent}% on a {format} file',
        resolution:
          'Large imports now run in the background, and you get an email when they are done. Yours has completed.',
      },
      {
        subject: 'Getting 504 errors on the API since {weekday} (request {code})',
        resolution:
          'The timeouts were caused by an incident on our side, which is resolved. Sorry for the disruption.',
      },
      {
        subject: '{format} export of {number} rows never finishes',
        resolution:
          'Exports of this size are now generated in the background. The finished file is in your inbox.',
      },
      {
        subject: 'Typing in search on the {area} lags in {browser}',
        resolution:
          'Search was querying on every keystroke. It now waits until you pause, which removes the lag.',
      },
      {
        subject: 'Pages take {seconds} seconds to load for our whole office',
        resolution:
          'The slowdown came from a change released last week. It has been rolled back, and load times are normal.',
      },
      {
        subject: 'File uploads stall at {percent}% in {browser}',
        resolution:
          'Uploads now resume after a dropped connection instead of stalling. Please try the file once more.',
      },
    ],
    details: [
      'It used to take two or three seconds a month ago.',
      'Smaller workspaces in our company do not seem to be affected.',
      'Our monitoring shows the same thing from two different offices.',
      'Several customers of ours have started complaining as well.',
      'It is noticeably worse during our morning stand-up.',
      'We have not changed anything in how we use the product.',
    ],
    notes: [
      'Confirmed in our monitoring for their workspace.',
      'Checked the logs: the problem starts right after the deploy on Tuesday.',
      'Their workspace has ten times the average amount of data.',
      'Raised with the platform team as a priority.',
    ],
  },
  {
    tags: ['integration', 'how-to'],
    cases: [
      {
        subject: '{app} webhook deliveries failing with 401 since {weekday}',
        resolution:
          'The signing secret had been rotated on our side. I re-issued it, and deliveries are being accepted again.',
      },
      {
        subject: '{app} integration stopped posting updates for "{project}"',
        resolution:
          'The connection had lost access to that project. I re-authorised it, and updates are flowing again.',
      },
      {
        subject: 'API returns 429 after about {count} requests a minute',
        resolution:
          'Your key was on an older, lower limit. I have raised it to the documented value.',
      },
      {
        subject: 'How to rotate the API key used by {app} before {weekday}?',
        resolution:
          'Create a second key, switch the integration to it, then revoke the first. Both keys work in parallel, so there is no downtime.',
      },
      {
        subject: '{app} sync creates duplicate events since {month}',
        resolution:
          'The duplicates came from two active connections to the same account. I removed the older one and cleaned up the copies.',
      },
      {
        subject: 'SSO setup with {app}: metadata URL rejected (error {code})',
        resolution:
          'The metadata URL has to be the public one, not the admin console link. With that changed, the SSO test passes.',
      },
      {
        subject: 'Webhook for order #{number} is missing the customer ID',
        resolution:
          'That field is only sent in version 2 of the webhook. I switched your endpoint to version 2.',
      },
      {
        subject: 'Cannot reconnect {app} after {person} left the company',
        resolution:
          'The integration belonged to the deactivated account. I moved it to the workspace owner, and reconnecting works now.',
      },
      {
        subject: 'API returns 403 for a key that worked in {month} (request {code})',
        resolution:
          'The key had lost one permission when roles were reorganised. I restored it, and the request succeeds now.',
      },
      {
        subject: '{app} shows "connected" but nothing arrives since {weekday}',
        resolution:
          'The connection was authorised but paused after repeated errors. I resumed it and replayed the missed events.',
      },
    ],
    details: [
      'Nothing changed on our side; the same setup worked last week.',
      'We followed the public documentation step by step.',
      'We need to know before our release on {weekday}.',
      'Our developer can share request IDs if that helps.',
      'Reconnecting from the settings page did not change anything.',
      'This integration is part of our daily process, so the impact is noticeable.',
    ],
    notes: [
      'Integration logs for their workspace confirm the failures.',
      'Reproduced with a test workspace.',
      'Asked the integrations team to look at their connection.',
      'Docs are unclear on this point. Filed a correction with the docs team.',
    ],
  },
  {
    tags: ['data-export', 'how-to'],
    cases: [
      {
        subject: '{format} export of "{project}" is missing the last column',
        resolution:
          'The export has been regenerated with all columns. The download link is in your inbox.',
      },
      {
        subject: 'Export of {month} data requested at {time} never arrived',
        resolution:
          'The export job had failed on one malformed row. I fixed the row and reran it; the file is in your inbox.',
      },
      {
        subject: 'Import fails on row {number}: special characters',
        resolution:
          'Please save the file as UTF-8 before importing. I tested your sample that way and it imports cleanly.',
      },
      {
        subject: 'Need a full data export for {seats} users before renewal in {month}',
        resolution:
          'Your complete data export is ready. The secure download link is valid for seven days.',
      },
      {
        subject: 'Scheduled {weekday} {time} report shows last week instead of this week',
        resolution:
          'The report used UTC instead of your time zone. I changed the workspace time zone, so it covers the right week now.',
      },
      {
        subject: '{format} export has dates in the wrong format since {version}',
        resolution:
          'Exports follow the date format in your profile again. That was a regression, and it is fixed.',
      },
      {
        subject: 'Import of {number} rows stops without an error',
        resolution:
          'The import stopped at an empty line in the middle of the file. It now skips empty lines and reports how many.',
      },
      {
        subject: 'Totals in the {format} export do not match the {area}',
        resolution:
          'The screen includes archived items and the export did not. Both now use the same filter, and the totals match.',
      },
      {
        subject: 'How do I export only the {month} tickets to {format}?',
        resolution:
          'Filter the list by date first, then choose Export: it exports exactly what the filter shows.',
      },
    ],
    details: [
      'The file opens, but it is not what we expected to see.',
      'The progress bar completes and then nothing happens.',
      'Legal asked for a copy of our data in a machine-readable format.',
      'We need the numbers for a board meeting on {weekday}.',
      'The same thing worked without problems in {month}.',
      'I can send the file if that helps you investigate.',
    ],
    notes: [
      'Found the job in the export queue; it matches the description.',
      'Reproduced with the sample file the customer sent.',
      'Generated the file manually in the meantime and shared it through a secure link.',
      'Not a defect in the data itself, only in how it is written to the file.',
    ],
  },
  {
    tags: ['feature-request'],
    cases: [
      {
        subject: 'Dark mode for the {area}: {seats} of us are asking',
        resolution:
          'Thank you for the suggestion. Dark mode is planned, and I have added your team to the list we notify when it ships.',
      },
      {
        subject: 'Request: export the {area} to {format}',
        resolution:
          'I have logged this with the product team and added your use case. Until then, the CSV export opens in most tools.',
      },
      {
        subject: 'Can we get per-team permissions for {seats} people?',
        resolution:
          'Per-team permissions are on the roadmap for next quarter. I have added you to the early access list.',
      },
      {
        subject: 'Would like to bulk-edit due dates in "{project}"',
        resolution:
          'Good news: bulk editing of due dates shipped last week. Select the rows and choose Edit from the toolbar.',
      },
      {
        subject: 'Request: keyboard shortcuts on the {area}, like in {app}',
        resolution:
          'I have passed this to the product team with your examples. A first set of shortcuts is planned for the next release.',
      },
      {
        subject: 'Request: {app} integration for the {area}',
        resolution:
          'We do not have this integration yet. I logged the request, and in the meantime our API can cover the same case.',
      },
      {
        subject: 'Could the {area} remember my filters in {browser}?',
        resolution:
          'Saved views do this today: set the filters, then choose Save view. I agree it should be easier to find.',
      },
      {
        subject: 'Custom fields on the {area} for "{project}"',
        resolution:
          'Custom fields are available on the Enterprise plan. I have sent you a short guide to setting them up.',
      },
      {
        subject: 'Request: {weekday} summary email at {time} for managers',
        resolution:
          'Scheduled reports can do this already. I set one up for you as an example; adjust it under Reports, then Schedules.',
      },
    ],
    details: [
      'This would save our team a few hours every week.',
      'We currently work around it with a spreadsheet, which is error-prone.',
      'It is the main thing keeping two other departments from adopting the product.',
      'Happy to join a call and explain the use case in more detail.',
      'Our previous tool had this, and people keep asking for it.',
      'We would be glad to test an early version.',
    ],
    notes: [
      'Third request for this from the same segment this quarter. Added to the product board.',
      'Checked with the product team for the current status.',
      'Customer offered to join a research call. Passed the contact to product.',
      'Suggested the closest workaround in the meantime.',
    ],
  },
  {
    tags: ['onboarding', 'account', 'how-to'],
    cases: [
      {
        subject: 'How do I invite {seats} people at once?',
        resolution:
          'Under Settings, then Team, choose Invite and paste the addresses separated by commas. Invitations are valid for seven days.',
      },
      {
        subject: 'Cannot find where to rename the workspace to "{project}"',
        resolution:
          'The workspace name is under Settings, then General. Only the workspace owner sees that field, which is why it was hidden.',
      },
      {
        subject: 'Question about migrating {number} records from our old tool',
        resolution:
          'I have sent the import template and a short guide. For this volume the import takes about ten minutes.',
      },
      {
        subject: 'Which plan includes audit logs for {seats} users?',
        resolution:
          'Audit logs are part of the Enterprise plan. I have sent you a comparison of the plans for your team size.',
      },
      {
        subject: 'Trial ended on {weekday}, {count} days early',
        resolution:
          'The trial was shortened by an expired promo code. I have extended it by 14 days so you can finish the evaluation.',
      },
      {
        subject: 'How do we add {seats} more seats to {plan}?',
        resolution:
          'Seats are added under Settings, then Billing. They are active immediately and charged pro rata on the next invoice.',
      },
      {
        subject: 'Where do I set up the {app} connection for "{project}"?',
        resolution:
          'Connections live under Settings, then Integrations. After connecting, pick the project in the second step.',
      },
      {
        subject: 'Can {person} and I both own the same workspace?',
        resolution:
          'A workspace has one owner, but any number of admins with the same permissions except billing. I made them an admin.',
      },
      {
        subject: 'What happens to our {number} records if we downgrade from {plan}?',
        resolution:
          'Your data stays intact after a downgrade. Features above the new plan become read-only; nothing is deleted.',
      },
    ],
    details: [
      'We signed up last week and are still finding our way around.',
      'The help centre article seems to describe an older version of the screen.',
      'A short pointer in the right direction would be enough.',
      'I am setting this up for a team of {seats}.',
      'I could not find the answer in the documentation.',
      'We would like to have everything in place by {weekday}.',
    ],
    notes: [
      'New account, created recently. Sent the getting-started guide as well.',
      'Help centre article is outdated; reported it to the docs team.',
      'Good candidate for an onboarding call. Offered one.',
      'Answered from the internal knowledge base.',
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

type Comment = { body: string; internal: boolean }

const publicReplies = (bodies: string[]): Comment[] =>
  bodies.map((body) => ({ body, internal: false }))
const internalNotes = (bodies: string[]): Comment[] =>
  bodies.map((body) => ({ body, internal: true }))

/** The agent's first reply. */
const FIRST_REPLIES = publicReplies([
  'Thanks for getting in touch. I am looking into this now and will update you by the end of the day.',
  'Sorry for the trouble. I have picked this up and will come back to you shortly.',
  'Thank you for the detailed report, it helps a lot. Let me check what happened on our side.',
  'Thanks for reaching out. I can see your account and am checking the details now.',
  'I am sorry about this. I have started investigating and will keep you posted here.',
  'Thank you for your patience. I have taken this ticket and am reviewing it now.',
])

/** Questions to the customer; also the last reply of a ticket that is waiting on them. */
const QUESTIONS = publicReplies([
  'Could you tell me roughly when this last worked as expected?',
  'Could you send a screenshot of what you see, including the address bar?',
  'Which email address do you use to sign in? I want to make sure I am looking at the right account.',
  'Does this affect everyone on your team or only you?',
  'Can you share the exact time it last happened, with your time zone? I will match it against our logs.',
  'Is it all right if I sign in to your workspace to see this for myself?',
  'Who is the best person on your side to contact if we need to arrange a call?',
])

/** Everything else that happens between the first reply and the outcome. */
const MIDDLE: Comment[] = [
  ...publicReplies([
    'Customer replied by email: still seeing the same problem this morning.',
    'Customer replied by email with more details, see attachment.',
    'Customer replied by email: it affects the whole team, not only them.',
    'Customer called and asked for an update.',
    'Customer replied by email and offered to join a call if that helps.',
    'A quick update: I have passed this to the team that owns this area.',
    'A quick update: we know what is going on and are working on it.',
    'I have not forgotten about this. I expect to have news for you tomorrow.',
    'Thanks, that is exactly what I needed. I will get back to you once I know more.',
  ]),
  ...internalNotes([
    'Called the customer, they will send a screen recording.',
    'Customer is up for renewal next month. Handle with care.',
    'Second contact about this from the same company this week.',
    'Asked a colleague from the second line to take a look.',
    'Promised the customer an update by tomorrow noon.',
  ]),
]

function fill(faker: Faker, template: string): string {
  return template.replace(/\{(\w+)\}/g, (_match, slot: string) => {
    const make = SLOTS[slot]
    if (!make) throw new Error(`Unknown placeholder {${slot}} in "${template}"`)
    return make(faker)
  })
}

export type TicketContent = {
  description: string
  /** The reply that closes the thread once the ticket is resolved. */
  resolution: string
  subject: string
  tags: string[]
  topic: Topic
}

/**
 * @param usedSubjects subjects already given out. A clash is re-rolled within
 * the same topic, so the retries do not skew the mix of topics.
 */
export function ticketContent(faker: Faker, usedSubjects: Set<string>): TicketContent {
  const topic = faker.helpers.arrayElement(TOPICS)
  const [mainTag, ...otherTags] = topic.tags
  const details = faker.helpers.arrayElements(topic.details, { max: 3, min: 2 })

  let chosen = faker.helpers.arrayElement(topic.cases)
  let subject = fill(faker, chosen.subject)
  for (let attempt = 0; attempt < 5 && usedSubjects.has(subject); attempt++) {
    chosen = faker.helpers.arrayElement(topic.cases)
    subject = fill(faker, chosen.subject)
  }
  usedSubjects.add(subject)

  return {
    description: [
      faker.helpers.arrayElement(OPENERS),
      details.map((detail) => fill(faker, detail)).join(' '),
      faker.helpers.arrayElement(CLOSERS),
    ].join('\n\n'),
    resolution: chosen.resolution,
    subject,
    tags: [mainTag, ...otherTags.filter(() => faker.datatype.boolean(0.35))],
    topic,
  }
}

/**
 * The comment thread of one ticket, oldest first, with no comment repeated.
 * It opens with the agent's first reply and ends the way the status says it
 * did: the resolution for a finished ticket, a question for one that is
 * waiting on the customer.
 */
export function commentThread(
  faker: Faker,
  { content, length, status }: { content: TicketContent; length: number; status: TicketStatus },
): Comment[] {
  if (length === 0) return []

  const ending: Comment | null =
    status === 'resolved' || status === 'closed'
      ? { body: content.resolution, internal: false }
      : status === 'waiting_on_customer'
        ? faker.helpers.arrayElement(QUESTIONS)
        : null
  if (ending && length === 1) return [ending]

  const middlePool = [...MIDDLE, ...QUESTIONS, ...internalNotes(content.topic.notes)].filter(
    (comment) => comment.body !== ending?.body,
  )
  const middle = faker.helpers.arrayElements(middlePool, length - 1 - (ending ? 1 : 0))

  return [faker.helpers.arrayElement(FIRST_REPLIES), ...middle, ...(ending ? [ending] : [])]
}
