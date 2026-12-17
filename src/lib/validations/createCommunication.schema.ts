import { z } from 'zod'

// Must contain at least one letter or digit (blocks titles like "---" or "...")
const HAS_TEXT_RE = /[\p{L}\d]/u

// Length limits
export const CREATE_COMM_TITLE_MAX = 100
export const CREATE_COMM_MESSAGE_MIN = 5
export const CREATE_COMM_MESSAGE_MAX = 1000

// Main form schema
// "draft" needs only a valid title, "send" also needs a proper message
export const createCommunicationSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, 'Communication title is required')
      .min(3, 'Title must be at least 3 characters')
      .max(
        CREATE_COMM_TITLE_MAX,
        `Title must be under ${CREATE_COMM_TITLE_MAX} characters`,
      )
      .refine((val) => HAS_TEXT_RE.test(val), {
        message: 'Enter a valid title',
      }),

    // Message length limit applies to both draft and send
    message: z
      .string()
      .trim()
      .max(
        CREATE_COMM_MESSAGE_MAX,
        `Message must be under ${CREATE_COMM_MESSAGE_MAX} characters`,
      ),

    channel: z.string().min(1, 'Select a channel'),

    audience: z.array(z.string()).min(1, 'Select at least one audience'),

    action: z.enum(['draft', 'send']),
  })
  // Message is required only when sending
  .superRefine((d, ctx) => {
    if (d.action !== 'send') return

    if (!d.message) {
      ctx.addIssue({
        code: 'custom',
        path: ['message'],
        message: 'Message is required',
      })
    } else if (d.message.length < CREATE_COMM_MESSAGE_MIN) {
      ctx.addIssue({
        code: 'custom',
        path: ['message'],
        message: `Message must be at least ${CREATE_COMM_MESSAGE_MIN} characters`,
      })
    } else if (!HAS_TEXT_RE.test(d.message)) {
      ctx.addIssue({
        code: 'custom',
        path: ['message'],
        message: 'Enter a valid message',
      })
    }
  })

export type CreateCommunicationFormValues = z.infer<typeof createCommunicationSchema>