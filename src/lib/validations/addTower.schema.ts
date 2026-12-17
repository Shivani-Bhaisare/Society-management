import { z } from "zod";

// Validation schema for the Add Tower / Block form
export const addTowerSchema = z.object({
  // Required, 2-50 characters, like Tower A
  name: z.string().superRefine((value, ctx) => {
    const v = value.trim();
    let message = "";
    if (!v) message = "Tower / Block name is required";
    else if (v.length < 2) message = "Name must be at least 2 characters";
    else if (v.length > 50) message = "Name cannot exceed 50 characters";
    else if (!/^[\p{L}\p{M}\p{N}\s.&/-]+$/u.test(v) || !/\p{L}/u.test(v))
      message = "Enter a valid name (e.g. Tower A)";
    if (message) ctx.addIssue({ code: "custom", message });
  }),

  // Required, like TWR-A
  code: z.string().superRefine((value, ctx) => {
    const v = value.trim();
    let message = "";
    if (!v) message = "Tower / Block code is required";
    else if (v.length > 20) message = "Code cannot exceed 20 characters";
    else if (!/^[A-Z0-9]+(?:[-/][A-Z0-9]+)*$/i.test(v)) message = "Enter a valid code (e.g. TWR-A)";
    if (message) ctx.addIssue({ code: "custom", message });
  }),

  // Required, whole number between 1 and 200
  floors: z.string().superRefine((value, ctx) => {
    let message = "";
    const n = Number(value);
    if (!value.trim()) message = "Number of floors is required";
    else if (!Number.isInteger(n) || n < 1) message = "Enter a valid number of floors";
    else if (n > 200) message = "Floors cannot exceed 200";
    if (message) ctx.addIssue({ code: "custom", message });
  }),

  status: z.enum(["Active", "Inactive"]),

  // Optional (the textareas already stop at 500 characters)
  description: z.string().max(500, "Description cannot exceed 500 characters"),
  notes: z.string().max(500, "Notes cannot exceed 500 characters"),
});

export type AddTowerFormValues = z.infer<typeof addTowerSchema>;