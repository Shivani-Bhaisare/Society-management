import { z } from "zod";

// Validation schema for the Generate Invoice form
export const generateInvoiceSchema = (periods: string[]) =>
  z.object({
    // 2-50 characters, letters only (spaces . ' - allowed)
    resident: z.string().superRefine((value, ctx) => {
      const v = value.trim();
      let message = "";
      if (!v) message = "Resident name is required";
      else if (v.length < 2) message = "Name must be at least 2 characters";
      else if (v.length > 50) message = "Name cannot exceed 50 characters";
      else if (!/^\p{L}[\p{L}\p{M}\s.'-]*$/u.test(v)) message = "Name can contain letters only";
      if (message) ctx.addIssue({ code: "custom", message });
    }),

    // Like A-1258, B/204 or 101
    unit: z.string().superRefine((value, ctx) => {
      const v = value.trim();
      let message = "";
      if (!v) message = "Unit is required";
      else if (v.length > 15) message = "Unit cannot exceed 15 characters";
      else if (!/^(?=.*\d)[a-zA-Z0-9]+(?:\s*[-/]?\s*[a-zA-Z0-9]+)*$/.test(v)) message = "Enter a valid unit (e.g. A-1258)";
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
    period: z.string().refine((v) => !!v && periods.includes(v), "Select a billing period"),
  });

export type GenerateInvoiceFormValues = z.infer<ReturnType<typeof generateInvoiceSchema>>;