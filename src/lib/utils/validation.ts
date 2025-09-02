// Form validation schemas using Zod

import { z } from 'zod';

// Authentication schemas
export const signUpSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password must be less than 128 characters')
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
      'Password must contain at least one lowercase letter, one uppercase letter, and one number'
    ),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

export const signInSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const resetPasswordSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
});

export const updatePasswordSchema = z.object({
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password must be less than 128 characters')
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
      'Password must contain at least one lowercase letter, one uppercase letter, and one number'
    ),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

// Folder schemas
export const createFolderSchema = z.object({
  name: z
    .string()
    .min(1, 'Folder name is required')
    .max(100, 'Folder name must be less than 100 characters')
    .regex(/^[^\/\\:*?"<>|]+$/, 'Folder name contains invalid characters'),
});

export const updateFolderSchema = z.object({
  name: z
    .string()
    .min(1, 'Folder name is required')
    .max(100, 'Folder name must be less than 100 characters')
    .regex(/^[^\/\\:*?"<>|]+$/, 'Folder name contains invalid characters'),
});

// Transcript schemas
export const createTranscriptSchema = z.object({
  title: z
    .string()
    .min(1, 'Title is required')
    .max(200, 'Title must be less than 200 characters'),
  content: z.string().min(1, 'Content is required'),
  folder_id: z.string().uuid().optional(),
  duration: z.number().min(0).optional(),
});

export const updateTranscriptSchema = z.object({
  title: z
    .string()
    .min(1, 'Title is required')
    .max(200, 'Title must be less than 200 characters')
    .optional(),
  folder_id: z.string().uuid().nullable().optional(),
});

// Chat schemas
export const sendMessageSchema = z.object({
  content: z
    .string()
    .min(1, 'Message cannot be empty')
    .max(4000, 'Message is too long'),
  folder_id: z.string().uuid(),
});

// Search schemas
export const searchSchema = z.object({
  query: z
    .string()
    .min(1, 'Search query is required')
    .max(500, 'Search query is too long'),
  folder_id: z.string().uuid().optional(),
});

// Type inference helpers
export type SignUpFormData = z.infer<typeof signUpSchema>;
export type SignInFormData = z.infer<typeof signInSchema>;
export type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>;
export type UpdatePasswordFormData = z.infer<typeof updatePasswordSchema>;
export type CreateFolderFormData = z.infer<typeof createFolderSchema>;
export type UpdateFolderFormData = z.infer<typeof updateFolderSchema>;
export type CreateTranscriptFormData = z.infer<typeof createTranscriptSchema>;
export type UpdateTranscriptFormData = z.infer<typeof updateTranscriptSchema>;
export type SendMessageFormData = z.infer<typeof sendMessageSchema>;
export type SearchFormData = z.infer<typeof searchSchema>;
