import { z } from "zod";

// Validation schema for the Add Parking Slot form
export const parkingSlotSchema = z.object({
  // Required, like P-A-001
  slotId: z.string().superRefine((value, ctx) => {
    const v = value.trim();
    let message = "";
    if (!v) message = "Parking slot ID is required";
    else if (v.length > 20) message = "Slot ID cannot exceed 20 characters";
    else if (!/^[A-Z0-9]+(?:[-/][A-Z0-9]+)*$/i.test(v) || !/\d/.test(v))
      message = "Enter a valid slot ID (e.g. P-A-001)";
    if (message) ctx.addIssue({ code: "custom", message });
  }),

  // Required dropdowns
  type: z.string().min(1, "Select a parking type"),
  level: z.string().min(1, "Select a parking level"),
  tower: z.string().min(1, "Select a tower / block"),

  // Optional, but must look like 2.5m * 5.0m if entered (*, x or × allowed)
  size: z.string().superRefine((value, ctx) => {
    const v = value.trim();
    if (!v) return;
    const match = v.match(/^(\d+(?:\.\d+)?)\s*m?\s*[*x×]\s*(\d+(?:\.\d+)?)\s*m?$/i);
    if (!match || Number(match[1]) <= 0 || Number(match[2]) <= 0)
      ctx.addIssue({ code: "custom", message: "Enter a valid size (e.g. 2.5m * 5.0m)" });
  }),

  // Required, 3-150 characters
  location: z.string().superRefine((value, ctx) => {
    const v = value.trim();
    let message = "";
    if (!v) message = "Slot location is required";
    else if (v.length < 3) message = "Location must be at least 3 characters";
    else if (v.length > 150) message = "Location cannot exceed 150 characters";
    if (message) ctx.addIssue({ code: "custom", message });
  }),

  status: z.string().min(1, "Select a status"),

  // Optional, max 500 characters
  remarks: z
    .string()
    .refine((v) => v.trim().length <= 500, "Remarks cannot exceed 500 characters"),
});

export type ParkingSlotFormValues = z.infer<typeof parkingSlotSchema>;