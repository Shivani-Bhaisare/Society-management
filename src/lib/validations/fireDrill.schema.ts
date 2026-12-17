import { z } from "zod";

const pad = (n: number) => String(n).padStart(2, "0");

// Current local date (YYYY-MM-DD) and time (HH:mm), same format as the inputs
const now = () => {
  const d = new Date();
  return {
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  };
};

// Validation schema for the Schedule Fire Drill form
export const fireDrillSchema = z
  .object({
    date: z.string().superRefine((value, ctx) => {
      let message = "";
      if (!value) message = "Date is required";
      else if (value < now().date) message = "Date cannot be in the past";
      if (message) ctx.addIssue({ code: "custom", message });
    }),

    time: z.string().min(1, "Time is required"),

    // Required, 3-150 characters, must contain at least one letter
    location: z.string().superRefine((value, ctx) => {
      const v = value.trim();
      let message = "";
      if (!v) message = "Location / towers is required";
      else if (v.length < 3) message = "Location must be at least 3 characters";
      else if (v.length > 150) message = "Location cannot exceed 150 characters";
      else if (!/\p{L}/u.test(v)) message = "Location must contain letters";
      if (message) ctx.addIssue({ code: "custom", message });
    }),

    // Required, 2-50 characters, letters only (spaces . ' - allowed)
    coordinator: z.string().superRefine((value, ctx) => {
      const v = value.trim();
      let message = "";
      if (!v) message = "Coordinator is required";
      else if (v.length < 2) message = "Name must be at least 2 characters";
      else if (v.length > 50) message = "Name cannot exceed 50 characters";
      else if (!/^\p{L}[\p{L}\p{M}\s.'-]*$/u.test(v)) message = "Name can contain letters only";
      if (message) ctx.addIssue({ code: "custom", message });
    }),
  })
  .superRefine((data, ctx) => {
    // For a drill scheduled today, the time must still be ahead
    const current = now();
    if (data.date === current.date && data.time && data.time <= current.time)
      ctx.addIssue({ code: "custom", path: ["time"], message: "Time must be in the future" });
  });

export type FireDrillFormValues = z.infer<typeof fireDrillSchema>;