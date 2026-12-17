import { z } from 'zod'

// Length limits
export const CREATE_POLL_TITLE_MIN = 3
export const CREATE_POLL_TITLE_MAX = 100
export const CREATE_POLL_QUESTION_MIN = 5
export const CREATE_POLL_QUESTION_MAX = 500
export const CREATE_POLL_OPTION_MAX = 100

// Must contain at least one letter or digit (blocks text like "---" or "...")
const HAS_TEXT_RE = /[\p{L}\d]/u

// datetime-local format: yyyy-mm-ddThh:mm (also blocks 5+ digit years)
const DATETIME_RE = /^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/

// Current local date and time in the same format as the datetime-local input
function nowStr() {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

// Optional date-time: empty is fine, but if filled it must be valid
const optionalDateTime = (invalidMsg: string) =>
  z.string().refine((val) => val === '' || DATETIME_RE.test(val), {
    message: invalidMsg,
  })

// Main form schema
// "draft" needs only a valid title, "publish" needs everything
export const createPollSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, 'Poll title is required')
      .min(
        CREATE_POLL_TITLE_MIN,
        `Title must be at least ${CREATE_POLL_TITLE_MIN} characters`,
      )
      .max(
        CREATE_POLL_TITLE_MAX,
        `Title must be under ${CREATE_POLL_TITLE_MAX} characters`,
      )
      .refine((val) => HAS_TEXT_RE.test(val), {
        message: 'Enter a valid title',
      }),

    category: z.string().min(1, 'Select a voting category'),

    votingType: z.string().min(1, 'Select a voting type'),

    audience: z.string().min(1, 'Select an audience'),

    // Length limit applies to both draft and publish
    question: z
      .string()
      .trim()
      .max(
        CREATE_POLL_QUESTION_MAX,
        `Question must be under ${CREATE_POLL_QUESTION_MAX} characters`,
      ),

    isMultiple: z.boolean(),

    options: z.array(z.string()),

    startAt: optionalDateTime('Enter a valid start date and time'),
    endAt: optionalDateTime('Enter a valid end date and time'),

    action: z.enum(['draft', 'publish']),
  })
  .superRefine((d, ctx) => {
    const startOk = DATETIME_RE.test(d.startAt)
    const endOk = DATETIME_RE.test(d.endAt)

    // Options checks (only for Multiple Choice polls)
    if (d.isMultiple) {
      const filled = d.options.map((o) => o.trim()).filter(Boolean)

      if (filled.some((o) => o.length > CREATE_POLL_OPTION_MAX)) {
        ctx.addIssue({
          code: 'custom',
          path: ['options'],
          message: `Each option must be under ${CREATE_POLL_OPTION_MAX} characters`,
        })
      } else if (d.action === 'publish' && filled.length < 2) {
        ctx.addIssue({
          code: 'custom',
          path: ['options'],
          message: 'Add at least 2 options',
        })
      } else if (
        new Set(filled.map((o) => o.toLowerCase())).size !== filled.length
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['options'],
          message: 'Options must be different from each other',
        })
      }
    }

    // End must be after start (checked whenever both are filled)
    if (startOk && endOk && d.endAt <= d.startAt) {
      ctx.addIssue({
        code: 'custom',
        path: ['endAt'],
        message: 'End must be after start',
      })
    }

    // Extra checks only when publishing
    if (d.action !== 'publish') return

    if (!d.question) {
      ctx.addIssue({
        code: 'custom',
        path: ['question'],
        message: 'Question is required',
      })
    } else if (d.question.length < CREATE_POLL_QUESTION_MIN) {
      ctx.addIssue({
        code: 'custom',
        path: ['question'],
        message: `Question must be at least ${CREATE_POLL_QUESTION_MIN} characters`,
      })
    } else if (!HAS_TEXT_RE.test(d.question)) {
      ctx.addIssue({
        code: 'custom',
        path: ['question'],
        message: 'Enter a valid question',
      })
    }

    if (!d.startAt) {
      ctx.addIssue({
        code: 'custom',
        path: ['startAt'],
        message: 'Start date and time is required',
      })
    }

    if (!d.endAt) {
      ctx.addIssue({
        code: 'custom',
        path: ['endAt'],
        message: 'End date and time is required',
      })
    } else if (endOk && d.endAt <= nowStr()) {
      ctx.addIssue({
        code: 'custom',
        path: ['endAt'],
        message: 'End must be in the future',
      })
    }
  })

export type CreatePollFormValues = z.infer<typeof createPollSchema>