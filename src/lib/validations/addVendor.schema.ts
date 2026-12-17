import { z } from "zod";

// Validation schema for the Add Vendor form
export const addVendorSchema = (amcEnabled: boolean) =>
  z
    .object({
      // Required, 2-100 characters, must contain at least one letter
      name: z.string().superRefine((value, ctx) => {
        const v = value.trim();
        let message = "";
        if (!v) message = "Vendor name is required";
        else if (v.length < 2) message = "Vendor name must be at least 2 characters";
        else if (v.length > 100) message = "Vendor name cannot exceed 100 characters";
        else if (!/\p{L}/u.test(v)) message = "Vendor name must contain letters";
        if (message) ctx.addIssue({ code: "custom", message });
      }),

      category: z.string().min(1, "Select a service category"),

      // Required, Indian mobile number
      mobile: z.string().superRefine((value, ctx) => {
        const v = value.replace(/[\s-]/g, "");
        let message = "";
        if (!v) message = "Mobile number is required";
        else if (!/^(?:\+91|91|0)?[6-9]\d{9}$/.test(v)) message = "Enter a valid 10-digit mobile number";
        if (message) ctx.addIssue({ code: "custom", message });
      }),

      email: z.string().refine((value) => {
        const v = value.trim();
        return !v || z.string().email().safeParse(v).success;
      }, "Enter a valid email"),

      address: z.string().refine((v) => v.trim().length <= 300, "Address cannot exceed 300 characters"),

      businessType: z.string(),
      gstStatus: z.string(),

      // Like 27AABCM1234C1Z5
      gstin: z.string().refine((value) => {
        const v = value.trim().toUpperCase();
        return !v || /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(v);
      }, "Enter a valid GSTIN (e.g. 27AABCM1234C1Z5)"),

      // Like AABCM1234C
      pan: z.string().refine((value) => {
        const v = value.trim().toUpperCase();
        return !v || /^[A-Z]{5}\d{4}[A-Z]$/.test(v);
      }, "Enter a valid PAN (e.g. AABCM1234C)"),

      contractStart: z.string().min(1, "Contract start date is required"),
      contractEnd: z.string().min(1, "Contract end date is required"),
      amcStart: z.string(),
      amcEnd: z.string(),
    })
    .superRefine((data, ctx) => {
      const add = (field: string, message: string) =>
        ctx.addIssue({ code: "custom", path: [field], message });

      // GSTIN is required for Registered and Composition vendors
      if (["Registered", "Composition"].includes(data.gstStatus) && !data.gstin.trim())
        add("gstin", "GSTIN is required for a GST registered vendor");

      if (data.contractStart && data.contractEnd && data.contractEnd < data.contractStart)
        add("contractEnd", "End date cannot be before start date");

      // AMC dates are checked only when the AMC toggle is on
      if (amcEnabled) {
        if (!data.amcStart) add("amcStart", "AMC start date is required");
        if (!data.amcEnd) add("amcEnd", "AMC end date is required");
        else if (data.amcStart && data.amcEnd < data.amcStart)
          add("amcEnd", "End date cannot be before start date");
      }
    });

export type AddVendorFormValues = z.infer<ReturnType<typeof addVendorSchema>>;