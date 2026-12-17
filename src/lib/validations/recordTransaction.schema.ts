import { z } from "zod";

// Today's date in local time as YYYY-MM-DD (same format as <input type="date">)
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

// Validation schema for the Record Transaction form
export const recordTransactionSchema = z.object({
  // Required, 3-150 characters, must contain at least one letter
  description: z.string().superRefine((value, ctx) => {
    const v = value.trim();
    let message = "";
    if (!v) message = "Description is required";
    else if (v.length < 3) message = "Description must be at least 3 characters";
    else if (v.length > 150) message = "Description cannot exceed 150 characters";
    else if (!/\p{L}/u.test(v)) message = "Description must contain letters";
    if (message) ctx.addIssue({ code: "custom", message });
  }),

  // Required, valid number greater than 0, max 1 crore, up to 2 decimal places
  amount: z.string().superRefine((value, ctx) => {
    let message = "";
    if (!value) message = "Amount is required";
    else if (!/^(\d+(\.\d{0,2})?|\.\d{1,2})$/.test(value)) message = "Enter a valid amount (max 2 decimal places)";
    else if (Number(value) <= 0) message = "Amount must be greater than 0";
    else if (Number(value) > 10000000) message = "Amount cannot exceed ₹1,00,00,000";
    if (message) ctx.addIssue({ code: "custom", message });
  }),

  // Required, cannot be in the future
  date: z.string().superRefine((value, ctx) => {
    let message = "";
    if (!value) message = "Pick a date";
    else if (value > today()) message = "Date cannot be in the future";
    if (message) ctx.addIssue({ code: "custom", message });
  }),

  category: z.string().min(1, "Select a category"),
  paymentMode: z.string().min(1, "Select a payment mode"),
  bankAccount: z.string().min(1, "Select a bank account"),

  // Optional (the textarea already stops at 300 characters)
  notes: z.string().max(300, "Notes cannot exceed 300 characters"),
});

export type RecordTransactionFormValues = z.infer<typeof recordTransactionSchema>;