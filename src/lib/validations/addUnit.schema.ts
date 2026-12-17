import { z } from 'zod'

// Length limits
export const UNIT_NUMBER_MAX = 15

// Max area allowed (in sq.ft)
export const UNIT_MAX_AREA = 100000

// Unit / flat number: letters, numbers, space, hyphen and slash (e.g. A-101, 1204, B/204)
const UNIT_NUMBER_RE = /^[A-Za-z0-9][A-Za-z0-9\s\-/]*$/

// Area format: digits with up to 2 decimals (e.g. 850 or 850.50)
const AREA_RE = /^\d+(\.\d{1,2})?$/

// Optional area field: empty is fine, but if filled it must be a valid positive number
const optionalArea = (label: string) =>
  z.string().superRefine((val, ctx) => {
    const text = val.trim()
    if (!text) return
    if (!AREA_RE.test(text)) {
      ctx.addIssue({
        code: 'custom',
        message: `Enter a valid ${label} (max 2 decimals)`,
      })
      return
    }
    const n = Number(text)
    if (n <= 0) {
      ctx.addIssue({ code: 'custom', message: 'Area must be greater than 0' })
    } else if (n > UNIT_MAX_AREA) {
      ctx.addIssue({
        code: 'custom',
        message: `Area cannot be more than ${UNIT_MAX_AREA.toLocaleString('en-IN')} sq.ft`,
      })
    }
  })

// Main form schema
export const addUnitSchema = z
  .object({
    tower: z.string().min(1, 'Please select a tower / block'),

    floor: z.string().min(1, 'Please select a floor'),

    number: z
      .string()
      .trim()
      .min(1, 'Unit / flat number is required')
      .max(
        UNIT_NUMBER_MAX,
        `Unit number must be under ${UNIT_NUMBER_MAX} characters`,
      )
      .regex(UNIT_NUMBER_RE, 'Use only letters, numbers, - and / (e.g. A-101)'),

    flatType: z.string().min(1, 'Please select a flat type'),

    // Optional
    carpetArea: optionalArea('carpet area'),
    builtUpArea: optionalArea('built-up area'),
  })
  // Built-up area cannot be smaller than carpet area (only when both are filled)
  .superRefine((d, ctx) => {
    const carpet = d.carpetArea.trim()
    const builtUp = d.builtUpArea.trim()
    if (!AREA_RE.test(carpet) || !AREA_RE.test(builtUp)) return

    if (Number(builtUp) < Number(carpet)) {
      ctx.addIssue({
        code: 'custom',
        path: ['builtUpArea'],
        message: 'Built-up area cannot be less than carpet area',
      })
    }
  })

export type AddUnitFormValues = z.infer<typeof addUnitSchema>