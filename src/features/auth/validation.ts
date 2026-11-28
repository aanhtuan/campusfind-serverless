import { z } from "zod";

export const displayNameSchema = z.string().trim().min(1, "Vui lòng nhập tên của bạn.").max(100, "Tên không được quá 100 ký tự.");
export const emailSchema = z.string().trim().email("Vui lòng nhập địa chỉ email hợp lệ.");
export const loginSchema = z.object({ email: emailSchema, password: z.string().min(1, "Vui lòng nhập mật khẩu.") });
export const registerSchema = loginSchema.extend({
  displayName: displayNameSchema,
  password: z.string().min(8, "Mật khẩu cần ít nhất 8 ký tự.").max(128, "Mật khẩu không được quá 128 ký tự."),
  confirmPassword: z.string(),
}).refine(value => value.password === value.confirmPassword, { path: ["confirmPassword"], message: "Mật khẩu xác nhận chưa khớp. Vui lòng nhập lại." });
