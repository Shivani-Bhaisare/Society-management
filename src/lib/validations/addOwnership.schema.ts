import { z } from "zod";

// Validation schema for the Add Ownership form
export const addOwnershipSchema = z
  .object({
    tower: z.string().min(1, "Tower / Block is required"),
    floor: z.string().min(1, "Floor is required"),

    owners: z.array(
      z.object({
        // Optional, but must be a valid name if entered
        name: z.string().superRefine((value, ctx) => {
          const v = value.trim();
          if (!v) return;
          let message = "";
          if (v.length < 2) message = "Name must be at least 2 characters";
          else if (v.length > 50) message = "Name cannot exceed 50 characters";
          else if (!/^\p{L}[\p{L}\p{M}\s.'-]*$/u.test(v)) message = "Name can contain letters only";
          if (message) ctx.addIssue({ code: "custom", message });
        }),
      }),
    ),

    moveInDate: z.string(),
    moveOutDate: z.string(),
  })
  .superRefine((data, ctx) => {
    // The same owner cannot be added twice
    const seen = new Set<string>();
    data.owners.forEach((owner, index) => {
      const key = owner.name.trim().replace(/\s+/g, " ").toLowerCase();
      if (!key) return;
      if (seen.has(key))
        ctx.addIssue({
          code: "custom",
          path: ["owners", index, "name"],
          message: "This owner is already added",
        });
      seen.add(key);
    });

    if (data.moveInDate && data.moveOutDate && data.moveOutDate < data.moveInDate)
      ctx.addIssue({
        code: "custom",
        path: ["moveOutDate"],
        message: "Move-out date cannot be before move-in date",
      });
  });

export type AddOwnershipFormValues = z.infer<typeof addOwnershipSchema>;