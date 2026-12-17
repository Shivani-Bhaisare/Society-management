import { z } from "zod";

// Validation schema for the New Journal Entry form
export const journalEntrySchema = (ledgers: string[]) =>
  z
    .object({
      // 3-200 characters, must contain at least one letter
      narration: z.string().superRefine((value, ctx) => {
        const v = value.trim();
        let message = "";
        if (!v) message = "Narration is required";
        else if (v.length < 3) message = "Narration must be at least 3 characters";
        else if (v.length > 200) message = "Narration cannot exceed 200 characters";
        else if (!/\p{L}/u.test(v)) message = "Narration must contain letters";
        if (message) ctx.addIssue({ code: "custom", message });
      }),

      // Valid number, greater than 0, up to 2 decimal places
      amount: z.string().superRefine((value, ctx) => {
        const v = value.trim();
        let message = "";
        if (!v) message = "Amount is required";
        else if (!/^(\d+(\.\d{0,2})?|\.\d{1,2})$/.test(v)) message = "Enter a valid amount";
        else if (Number(v) <= 0) message = "Amount must be greater than 0";
        if (message) ctx.addIssue({ code: "custom", message });
      }),

      debitLedger: z.string().refine((v) => ledgers.includes(v), "Select a debit ledger"),
      creditLedger: z.string().refine((v) => ledgers.includes(v), "Select a credit ledger"),
    })
    .superRefine((data, ctx) => {
      if (data.debitLedger && data.debitLedger === data.creditLedger) {
        ctx.addIssue({
          code: "custom",
          path: ["creditLedger"],
          message: "Debit and credit ledger cannot be the same",
        });
      }
    });

export type JournalEntryFormValues = z.infer<ReturnType<typeof journalEntrySchema>>;