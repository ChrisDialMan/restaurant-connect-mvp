import { z } from "zod";

export const PASSWORD_HELP =
  "Mindst 10 tegn med stort bogstav, lille bogstav og et tal.";

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function normalizeDanishPhone(value: string): string | null {
  let digits = value.replace(/[\s-]/g, "");
  if (digits.startsWith("+45")) digits = digits.slice(3);
  else if (digits.startsWith("0045")) digits = digits.slice(4);
  if (!/^[0-9]{8}$/.test(digits)) return null;
  return digits;
}

export function normalizeCvr(value: string): string | null {
  const digits = value.replace(/[\s-]/g, "");
  if (!/^[0-9]{8}$/.test(digits) || digits === "00000000") return null;
  return digits;
}

export function validatePassword(password: string): string | null {
  if (password.length < 10) {
    return "Adgangskoden skal være på mindst 10 tegn.";
  }
  const bytes = new TextEncoder().encode(password).length;
  if (bytes > 72) {
    return "Adgangskoden må højst være 72 bytes lang.";
  }
  if (!/[A-ZÆØÅ]/.test(password)) {
    return "Adgangskoden skal indeholde mindst ét stort bogstav.";
  }
  if (!/[a-zæøå]/.test(password)) {
    return "Adgangskoden skal indeholde mindst ét lille bogstav.";
  }
  if (!/[0-9]/.test(password)) {
    return "Adgangskoden skal indeholde mindst ét tal.";
  }
  return null;
}

export const signupSchema = z.object({
  email: z.string().trim().email("Indtast en gyldig e-mailadresse.").max(254),
  password: z.string().superRefine((val, ctx) => {
    const err = validatePassword(val);
    if (err) ctx.addIssue({ code: z.ZodIssueCode.custom, message: err });
  }),
});

export const onboardingSchema = z
  .object({
    role: z.enum(["medarbejder", "restaurant"], {
      errorMap: () => ({ message: "Vælg om du er medarbejder eller restaurant." }),
    }),
    displayName: z
      .string()
      .trim()
      .min(2, "Navn skal være på mindst 2 tegn.")
      .max(80, "Navn må højst være 80 tegn."),
    restaurantName: z.string().trim().max(100).optional().default(""),
    cvr: z.string().trim().optional().default(""),
    city: z.string().trim().min(2, "Angiv by eller område.").max(60),
    bio: z.string().trim().max(500).optional().default(""),
    acceptedTerms: z.literal(true, {
      errorMap: () => ({ message: "Du skal acceptere vilkår og ansvarsfraskrivelse." }),
    }),
  })
  .superRefine((data, ctx) => {
    if (data.role === "restaurant") {
      if (!data.restaurantName || data.restaurantName.length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["restaurantName"],
          message: "Angiv restaurantens navn (mindst 2 tegn).",
        });
      }
      if (!normalizeCvr(data.cvr)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["cvr"],
          message: "Angiv et gyldigt 8-cifret dansk CVR-nummer.",
        });
      }
    }
  });

export const createShiftSchema = z.object({
  title: z.string().trim().min(3, "Titel skal være mindst 3 tegn.").max(100),
  role_category: z.enum([
    "tjener",
    "kok",
    "bartender",
    "opvasker",
    "koekkenassistent",
    "runner",
    "andet",
  ]),
  area: z.string().trim().min(2, "Angiv bydel eller område.").max(80),
  address_hint: z.string().trim().max(120).optional().default(""),
  shift_date: z.string().regex(/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/, "Vælg en gyldig dato."),
  start_time: z.string().regex(/^[0-9]{2}:[0-9]{2}$/, "Angiv starttidspunkt (TT:MM)."),
  end_time: z.string().regex(/^[0-9]{2}:[0-9]{2}$/, "Angiv sluttidspunkt (TT:MM)."),
  informational_hourly_rate_dkk: z
    .number()
    .min(100, "Vejledende timeløn skal være mindst 100 kr.")
    .max(2000, "Vejledende timeløn må højst være 2.000 kr.")
    .nullable()
    .optional(),
  is_urgent: z.boolean().default(false),
  description: z.string().trim().max(1500).optional().default(""),
  dress_code: z.string().trim().max(120).optional().default(""),
});

export const createPaymentRequestSchema = z.object({
  amountDkk: z
    .number({ invalid_type_error: "Angiv et gyldigt beløb i kroner." })
    .min(1, "Beløbet skal være mindst 1 kr.")
    .max(1000000, "Beløbet er for højt."),
  purpose: z.enum(["freelancer_faktura", "aftalt_udlaeg"]),
  recipientPhone: z.string().superRefine((val, ctx) => {
    if (!normalizeDanishPhone(val)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Angiv et gyldigt 8-cifret dansk telefonnummer.",
      });
    }
  }),
  note: z.string().trim().max(300).optional().default(""),
  consentGiven: z.literal(true, {
    errorMap: () => ({
      message: "Du skal give samtykke til, at nummeret vises til den matchede restaurant.",
    }),
  }),
});

export const createRatingSchema = z.object({
  stars: z.number().int().min(1, "Vælg mellem 1 og 5 stjerner.").max(5),
  comment: z.string().trim().max(500).optional().default(""),
});

export function formatOreAsDkk(ore: number): string {
  const dkk = ore / 100;
  return new Intl.NumberFormat("da-DK", {
    style: "currency",
    currency: "DKK",
    minimumFractionDigits: dkk % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(dkk);
}

export function formatDanishPhone(digits8: string): string {
  if (digits8.length !== 8) return digits8;
  return [digits8.slice(0, 2), digits8.slice(2, 4), digits8.slice(4, 6), digits8.slice(6, 8)].join(" ");
}
