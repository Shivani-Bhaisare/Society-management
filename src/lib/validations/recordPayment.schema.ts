import { z } from "zod";

// Validation schema for the Record Payment form
export const recordPaymentSchema = (methods: string[]) =>
  z.object({
    // 2-50 characters, letters only (spaces . ' - allowed)
    payer: z.string().superRefine((value, ctx) => {
      const v = value.trim();
      let message = "";
      if (!v) message = "Payer name is required";
      else if (v.length < 2) message = "Name must be at least 2 characters";
      else if (v.length > 50) message = "Name cannot exceed 50 characters";
      else if (!/^\p{L}[\p{L}\p{M}\s.'-]*$/u.test(v)) message = "Name can contain letters only";
      if (message) ctx.addIssue({ code: "custom", message });
    }),

    // Like A - 120, B/204 or 101
    unit: z.string().superRefine((value, ctx) => {
      const v = value.trim();
      let message = "";
      if (!v) message = "Unit is required";
      else if (v.length > 15) message = "Unit cannot exceed 15 characters";
      else if (!/^[a-zA-Z0-9\s/-]+$/.test(v) || !/\d/.test(v)) message = "Enter a valid unit (e.g. A - 120)";
      if (message) ctx.addIssue({ code: "custom", message });
    }),

    // Greater than 0, max 1 crore, up to 2 decimal places
    amount: z.string().superRefine((value, ctx) => {
      let message = "";
      if (!value.trim()) message = "Amount is required";
      else if (!Number.isFinite(Number(value)) || Number(value) <= 0) message = "Amount must be greater than 0";
      else if (Number(value) > 10000000) message = "Amount cannot exceed ₹1,00,00,000";
      else if (!/^\d*(\.\d{1,2})?$/.test(value)) message = "Enter a valid amount (max 2 decimal places)";
      if (message) ctx.addIssue({ code: "custom", message });
    }),

    // Must be one of the available options
    method: z.string().refine((v) => !!v && methods.includes(v), "Select a payment method"),

    // Like INV-2026-1582
    invoice: z.string().superRefine((value, ctx) => {
      const v = value.trim();
      let message = "";
      if (!v) message = "Invoice number is required";
      else if (v.length > 30) message = "Invoice number cannot exceed 30 characters";
      else if (!/^[A-Z0-9]+(?:[-/][A-Z0-9]+)*$/i.test(v) || !/\d/.test(v))
        message = "Enter a valid invoice number (e.g. INV-2026-1582)";
      if (message) ctx.addIssue({ code: "custom", message });
    }),
  });

export type RecordPaymentFormValues = z.infer<ReturnType<typeof recordPaymentSchema>>;