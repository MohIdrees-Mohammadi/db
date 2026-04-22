import { z } from 'zod';

// ── Shared sanitizer ──────────────────────────────────────────────
/** Strip characters commonly used in injection attacks while keeping Dari/Persian text */
export const sanitizeText = (input: string): string =>
  input
    .replace(/[<>'"`;\\]/g, '')   // remove HTML / SQL meta-characters
    .replace(/--/g, '')           // remove SQL comment sequences
    .replace(/\/\*/g, '')         // remove block-comment openers
    .trim();

/** Sanitize before passing to Supabase .eq / .ilike etc. */
export const sanitizeSearchQuery = (q: string): string =>
  q.replace(/[%_\\]/g, '\\$&')   // escape Postgres LIKE wildcards
   .replace(/[<>'"`;]/g, '')
   .trim();

// ── Reusable field schemas ────────────────────────────────────────
const textField = (maxLen = 255) =>
  z.string().trim().max(maxLen).transform(sanitizeText);

const optionalTextField = (maxLen = 255) =>
  z.string().trim().max(maxLen).transform(sanitizeText).optional().or(z.literal(''));

const phoneField = z
  .string()
  .trim()
  .max(20)
  .regex(/^[+\d\s()-]*$/, 'شماره تلفن نامعتبر')
  .optional()
  .or(z.literal(''));

const emailField = z.string().trim().email('ایمیل نامعتبر').max(255);

const positiveNumber = z.coerce.number().min(0, 'عدد باید مثبت باشد');

// ── Form schemas ──────────────────────────────────────────────────

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, 'رمز عبور الزامی است').max(128),
});

export const signupSchema = z.object({
  email: emailField,
  password: z.string().min(6, 'رمز عبور حداقل ۶ کاراکتر').max(128),
  displayName: textField(100),
});

export const customerSchema = z.object({
  name: textField(100),
  phone: phoneField,
  passport: optionalTextField(50),
});

export const supplierSchema = z.object({
  name: textField(100),
  phone: phoneField,
  company: optionalTextField(100),
});

export const productSchema = z.object({
  name: textField(150),
  sku: textField(50),
  quantity: z.coerce.number().int().min(0),
  cost_price: positiveNumber,
  sell_price: positiveNumber,
  unit: textField(30),
});

export const expenseSchema = z.object({
  category: textField(100),
  amount: positiveNumber,
  description: optionalTextField(500),
});

export const employeeSchema = z.object({
  full_name: textField(100),
  position: textField(100),
  phone: phoneField,
  base_salary: positiveNumber,
  father_name: optionalTextField(100),
  national_id: optionalTextField(50),
  address: optionalTextField(300),
  department: optionalTextField(100),
  emergency_contact: optionalTextField(100),
  notes: optionalTextField(500),
});

export const cameraSchema = z.object({
  name: textField(100),
  stream_url: z.string().trim().url('آدرس استریم نامعتبر').max(500),
  location: optionalTextField(200),
  category: optionalTextField(50),
  notes: optionalTextField(500),
});

export const neighborSchema = z.object({
  name: textField(100),
  phone: phoneField,
  shop_name: optionalTextField(100),
});

export const warehouseSchema = z.object({
  name: textField(100),
  type: textField(50),
});

export const categorySchema = z.object({
  name: textField(100),
});

// ── Helper to validate & return typed data or toast errors ────────
export function validateForm<T>(
  schema: z.ZodSchema<T>,
  data: unknown
): { success: true; data: T } | { success: false; errors: string[] } {
  const result = schema.safeParse(data);
  if (result.success) {
    return { success: true, data: result.data };
  }
  const errors = result.error.issues.map((e) => e.message);
  return { success: false, errors };
}
