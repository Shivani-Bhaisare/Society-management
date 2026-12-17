import { z } from "zod";

const NAME_REGEX = /^\p{L}[\p{L}\p{M}\s.'-]*$/u;

const isMobile = (value: string) =>
  /^(?:\+91|91|0)?[6-9]\d{9}$/.test(value.replace(/[\s-]/g, ""));

// Returns the error for a person's name, or "" if it is valid
const nameError = (v: string) => {
  if (v.length < 2) return "Name must be at least 2 characters";
  if (v.length > 50) return "Name cannot exceed 50 characters";
  if (!NAME_REGEX.test(v)) return "Name can contain letters only";
  return "";
};

// Validation for one vehicle (all fields are optional)
const vehicleSchema = z.object({
  // Like MP 04 AB 1234 or 22 BH 1234 AA
  registration: z.string().refine((value) => {
    const v = value.replace(/[\s-]/g, "").toUpperCase();
    return !v || /^(?:[A-Z]{2}\d{1,2}[A-Z]{0,3}\d{4}|\d{2}BH\d{4}[A-Z]{1,2})$/.test(v);
  }, "Enter a valid registration (e.g. MP 04 AB 1234)"),

  model: z.string().refine((v) => v.trim().length <= 50, "Model cannot exceed 50 characters"),

  // Like P-A-001
  parkingSlot: z.string().refine((value) => {
    const v = value.trim();
    return !v || (v.length <= 20 && /\d/.test(v) && /^[a-zA-Z0-9\s/-]+$/.test(v));
  }, "Enter a valid parking slot (e.g. P-A-001)"),
});

// Validation schema for the Add / Edit Resident form
export const residentSchema = z.object({
  name: z.string().superRefine((value, ctx) => {
    const v = value.trim();
    const message = v ? nameError(v) : "Full name is required";
    if (message) ctx.addIssue({ code: "custom", message });
  }),

  mobile: z.string().superRefine((value, ctx) => {
    let message = "";
    if (!value.trim()) message = "Mobile number is required";
    else if (!isMobile(value)) message = "Enter a valid 10-digit mobile number";
    if (message) ctx.addIssue({ code: "custom", message });
  }),

  email: z.string().refine((value) => {
    const v = value.trim();
    return !v || z.string().email().safeParse(v).success;
  }, "Enter a valid email"),

  occupation: z.string().refine((v) => v.trim().length <= 50, "Occupation cannot exceed 50 characters"),

  tower: z.string().min(1, "Select a tower"),
  floor: z.string().min(1, "Select a floor"),
  unit: z.string().min(1, "Select a flat / unit"),

  household: z.string().refine((v) => {
    if (!v.trim()) return true;
    const n = Number(v);
    return Number.isInteger(n) && n >= 0 && n <= 50;
  }, "Enter a whole number between 0 and 50"),

  emergencyName: z.string().superRefine((value, ctx) => {
    const v = value.trim();
    const message = v ? nameError(v) : "";
    if (message) ctx.addIssue({ code: "custom", message });
  }),

  emergencyPhone: z.string().refine(
    (v) => !v.trim() || isMobile(v),
    "Enter a valid 10-digit mobile number",
  ),

  vehicles: z.array(vehicleSchema),
});

export type ResidentFormValues = z.infer<typeof residentSchema>;