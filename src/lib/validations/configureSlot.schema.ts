import { z } from "zod";

// Limits
export const SLOT_MAX_DURATION = 1440; // minutes (24 hours)
export const SLOT_MAX_CAPACITY = 10000;

// Allowed slot status values
export const SLOT_STATUSES = ["Available", "Full", "Closed"] as const;

// Strict yyyy-mm-dd format (also blocks 5+ digit years)
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// 24-hour time format (HH:mm), same as the time input value
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

// Today's date in local time as yyyy-mm-dd (used for the "not in past" check)
function todayStr() {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

// Whole number field coming from a number input as a string
const wholeNumber = (opts: {
  requiredMsg: string;
  invalidMsg: string;
  tooBigMsg: string;
  max: number;
}) =>
  z.string().superRefine((val, ctx) => {
    const text = val.trim();
    if (!text) {
      ctx.addIssue({ code: "custom", message: opts.requiredMsg });
      return;
    }
    // Digits only (blocks decimals, negatives and values like 1e3)
    if (!/^\d+$/.test(text)) {
      ctx.addIssue({ code: "custom", message: opts.invalidMsg });
      return;
    }
    const n = Number(text);
    if (n <= 0) {
      ctx.addIssue({ code: "custom", message: opts.invalidMsg });
    } else if (n > opts.max) {
      ctx.addIssue({ code: "custom", message: opts.tooBigMsg });
    }
  });

// Main form schema
export const configureSlotSchema = z
  .object({
    amenity: z.string().min(1, "Amenity is required"),

    // Booking date: required, valid format, and not in the past (today is fine)
    date: z
      .string()
      .min(1, "Booking date is required")
      .regex(DATE_RE, "Enter a valid booking date")
      .refine((val) => !DATE_RE.test(val) || val >= todayStr(), {
        message: "Booking date cannot be in the past",
      }),

    duration: wholeNumber({
      requiredMsg: "Slot duration is required",
      invalidMsg: "Enter a valid duration (whole minutes)",
      tooBigMsg: `Duration cannot be more than ${SLOT_MAX_DURATION} minutes`,
      max: SLOT_MAX_DURATION,
    }),

    startTime: z
      .string()
      .min(1, "Start time is required")
      .regex(TIME_RE, "Enter a valid start time"),

    endTime: z
      .string()
      .min(1, "End time is required")
      .regex(TIME_RE, "Enter a valid end time"),

    capacity: wholeNumber({
      requiredMsg: "Capacity is required",
      invalidMsg: "Enter a valid number",
      tooBigMsg: `Capacity cannot be more than ${SLOT_MAX_CAPACITY}`,
      max: SLOT_MAX_CAPACITY,
    }),

    status: z.enum(SLOT_STATUSES, {
      message: "Slot availability is required",
    }),
  })
  // End time must be after start time (only when both are valid)
  .superRefine((d, ctx) => {
    if (
      TIME_RE.test(d.startTime) &&
      TIME_RE.test(d.endTime) &&
      d.endTime <= d.startTime
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["endTime"],
        message: "Must be after start time",
      });
    }
  });

export type ConfigureSlotFormValues = z.infer<typeof configureSlotSchema>;