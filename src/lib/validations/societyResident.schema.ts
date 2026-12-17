import { z } from "zod";

// Each helper returns an error message, or "" if the value is valid (empty values are allowed)
const nameError = (value: string) => {
  const v = value.trim();
  if (!v) return "";
  if (v.length < 2) return "Name must be at least 2 characters";
  if (v.length > 50) return "Name cannot exceed 50 characters";
  if (!/^\p{L}[\p{L}\p{M}\s.'-]*$/u.test(v)) return "Name can contain letters only";
  return "";
};

const mobileError = (value: string) => {
  const v = value.replace(/[\s-]/g, "");
  if (!v) return "";
  if (!/^(?:\+91|91|0)?[6-9]\d{9}$/.test(v)) return "Enter a valid 10-digit mobile number";
  return "";
};

const emailError = (value: string) => {
  const v = value.trim();
  if (!v || z.string().email().safeParse(v).success) return "";
  return "Enter a valid email address";
};

const check = (getError: (value: string) => string) =>
  z.string().superRefine((value, ctx) => {
    const message = getError(value);
    if (message) ctx.addIssue({ code: "custom", message });
  });

const rows = (getError: (value: string) => string) =>
  z.array(z.object({ value: check(getError) }));

// Extra row: a completely empty row is ignored. If anything is filled, name and relationship are required
const extraRows = z.array(
  z
    .object({ name: z.string(), relationship: z.string(), mobile: z.string() })
    .superRefine((row, ctx) => {
      if (!row.name.trim() && !row.relationship && !row.mobile.trim()) return;
      const add = (field: string, message: string) =>
        message && ctx.addIssue({ code: "custom", path: [field], message });

      add("name", row.name.trim() ? nameError(row.name) : "Name is required");
      add("relationship", row.relationship ? "" : "Select a relationship");
      add("mobile", mobileError(row.mobile));
    }),
);

// Validation schema for the Add Society Resident form
export const societyResidentSchema = z.object({
  tower: z.string().min(1, "Tower / Block is required"),
  floor: z.string().min(1, "Floor is required"),
  fullName: check(nameError),
  mobile: check(mobileError),
  email: check(emailError),
  members: rows(nameError),
  contacts: rows(mobileError),
  extraMembers: extraRows,
  extraContacts: extraRows,
});

export type SocietyResidentFormValues = z.infer<typeof societyResidentSchema>;