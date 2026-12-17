import { z } from "zod";

// Validation schema for the Add Parking Slot modal
export const addParkingSlotSchema = z.object({
  // Required, like P-001, B1-12 or 105
  slot: z.string().superRefine((value, ctx) => {
    const v = value.trim();
    let message = "";
    if (!v) message = "Parking slot number is required";
    else if (v.length > 20) message = "Slot number cannot exceed 20 characters";
    else if (!/^[A-Z0-9\s/-]+$/i.test(v) || !/\d/.test(v))
      message = "Enter a valid slot number (e.g. P-001)";
    if (message) ctx.addIssue({ code: "custom", message });
  }),

  parkingType: z.string().min(1, "Select a parking type"),
  area: z.string().min(1, "Select a parking area"),

  // Optional, "Common Parking" is used when empty
  tower: z.string(),
});

export type AddParkingSlotFormValues = z.infer<typeof addParkingSlotSchema>;