import { z } from "zod";

// Length limits
export const EQUIPMENT_ID_MIN = 2;
export const EQUIPMENT_ID_MAX = 20;
export const EQUIPMENT_NAME_MIN = 3;
export const EQUIPMENT_NAME_MAX = 60;
export const EQUIPMENT_LOCATION_MIN = 2;
export const EQUIPMENT_LOCATION_MAX = 80;

// Equipment ID: letters, numbers, hyphen, underscore and slash only (e.g. FE-001, FS/12)
const ID_RE = /^[A-Za-z0-9][A-Za-z0-9\-_/]*$/;

// Must contain at least one letter or digit (blocks text like "---" or "...")
const HAS_TEXT_RE = /[\p{L}\d]/u;

// Strict yyyy-mm-dd format (also blocks 5+ digit years)
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// Today's date in local time as yyyy-mm-dd (used for the "not in past" check)
function todayStr() {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

// Main form schema
export const fireEquipmentSchema = z.object({
  equipmentId: z
    .string()
    .trim()
    .min(1, "Equipment ID is required")
    .min(
      EQUIPMENT_ID_MIN,
      `Equipment ID must be at least ${EQUIPMENT_ID_MIN} characters`,
    )
    .max(
      EQUIPMENT_ID_MAX,
      `Equipment ID must be under ${EQUIPMENT_ID_MAX} characters`,
    )
    .regex(ID_RE, "Use only letters, numbers, - _ / (no spaces)"),

  name: z
    .string()
    .trim()
    .min(1, "Equipment / system name is required")
    .min(
      EQUIPMENT_NAME_MIN,
      `Name must be at least ${EQUIPMENT_NAME_MIN} characters`,
    )
    .max(
      EQUIPMENT_NAME_MAX,
      `Name must be under ${EQUIPMENT_NAME_MAX} characters`,
    )
    .refine((val) => HAS_TEXT_RE.test(val), {
      message: "Enter a valid name",
    }),

  location: z
    .string()
    .trim()
    .min(1, "Location is required")
    .min(
      EQUIPMENT_LOCATION_MIN,
      `Location must be at least ${EQUIPMENT_LOCATION_MIN} characters`,
    )
    .max(
      EQUIPMENT_LOCATION_MAX,
      `Location must be under ${EQUIPMENT_LOCATION_MAX} characters`,
    )
    .refine((val) => HAS_TEXT_RE.test(val), {
      message: "Enter a valid location",
    }),

  // Next inspection: required, valid format, and not in the past (today is fine)
  nextInspection: z
    .string()
    .min(1, "Next inspection date is required")
    .regex(DATE_RE, "Enter a valid inspection date")
    .refine((val) => !DATE_RE.test(val) || val >= todayStr(), {
      message: "Inspection date cannot be in the past",
    }),
});

export type FireEquipmentFormValues = z.infer<typeof fireEquipmentSchema>;