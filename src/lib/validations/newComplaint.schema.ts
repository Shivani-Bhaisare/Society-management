import { z } from "zod";

// Today's date in local time as YYYY-MM-DD (same format as <input type="date">)
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

// Validation schema for the Create Complaint form
export const newComplaintSchema = z
  .object({
    // Required, 3-100 characters, must contain at least one letter
    title: z.string().superRefine((value, ctx) => {
      const v = value.trim();
      let message = "";
      if (!v) message = "Complaint title is required";
      else if (v.length < 3) message = "Title must be at least 3 characters";
      else if (v.length > 100) message = "Title cannot exceed 100 characters";
      else if (!/\p{L}/u.test(v)) message = "Title must contain letters";
      if (message) ctx.addIssue({ code: "custom", message });
    }),

    // Required
    category: z.string().min(1, "Select a category"),

    // Optional dropdown
    priority: z.string(),

    // Optional, but must be a valid Indian mobile number if entered
    contact: z.string().refine((value) => {
      const v = value.trim().replace(/[\s-]/g, "");
      return !v || /^(?:\+91|91|0)?[6-9]\d{9}$/.test(v);
    }, "Enter a valid 10-digit mobile number"),

    // Optional, cannot be in the future
    dateReported: z
      .string()
      .refine((v) => !v || v <= today(), "Reported date cannot be in the future"),

    // Required, 10-1000 characters
    description: z.string().superRefine((value, ctx) => {
      const v = value.trim();
      let message = "";
      if (!v) message = "Description is required";
      else if (v.length < 10) message = "Description must be at least 10 characters";
      else if (v.length > 1000) message = "Description cannot exceed 1000 characters";
      if (message) ctx.addIssue({ code: "custom", message });
    }),

    // Optional dropdown
    tower: z.string(),

    // Optional, letters / numbers with - or /
    flat: z.string().refine((value) => {
      const v = value.trim();
      return !v || (v.length <= 15 && /\d/.test(v) && /^[a-zA-Z0-9\s/-]+$/.test(v));
    }, "Enter a valid flat number (e.g. 100 or A-101)"),

    // Optional, letters only
    residentName: z.string().superRefine((value, ctx) => {
      const v = value.trim();
      if (!v) return;
      let message = "";
      if (v.length < 2) message = "Name must be at least 2 characters";
      else if (v.length > 50) message = "Name cannot exceed 50 characters";
      else if (!/^\p{L}[\p{L}\p{M}\s.'-]*$/u.test(v)) message = "Name can contain letters only";
      if (message) ctx.addIssue({ code: "custom", message });
    }),

    // Optional fields
    assignTo: z.string(),
    resolutionDate: z.string(),
    team: z.string(),
  })
  .superRefine((data, ctx) => {
    if (data.dateReported && data.resolutionDate && data.resolutionDate < data.dateReported) {
      ctx.addIssue({
        code: "custom",
        path: ["resolutionDate"],
        message: "Resolution date cannot be before reported date",
      });
    }
  });

export type NewComplaintFormValues = z.infer<typeof newComplaintSchema>;