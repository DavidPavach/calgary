import { z } from "zod";

// Shared
export const DocumentStatusSchema = z.enum(["active", "revoked"]);

export const GetDocumentSchema = z.object({
	id: z.string().min(1, { error: "Document ID is required" }),
});

// Authentication
export const AdminLoginSchema = z.object({
	username: z.string().trim().min(1, { error: "Username is required" }),
	password: z.string().min(1, { error: "Password is required" }),
});

// File
export const FilePayloadSchema = z.object({
	fileName: z.string().trim().min(1, { error: "File name is required" }),
	mimeType: z.string().trim().min(1, { error: "MIME type is required" }),
	fileBase64: z.string().min(1, { error: "File is required" }),
});

// Create Document
export const CreateDocumentSchema = FilePayloadSchema.extend({
	documentNumber: z
		.string()
		.trim()
		.min(1, { error: "Document number is required" }),
	title: z.string().trim().min(1, { error: "Title is required" }),
	holderName: z.string().trim().optional(),
	status: DocumentStatusSchema,
});

// Update Document
export const UpdateDocumentSchema = z
	.object({
		id: z.string().min(1, { error: "Document ID is req{ error: uired" }),
		documentNumber: z.string().trim().min(1, "Document number is required"),
		title: z.string().trim().min(1, "Title is required"),
		holderName: z.string().trim().optional(),
		status: DocumentStatusSchema,
		fileName: z.string().trim().min(1).optional(),
		mimeType: z.string().trim().min(1).optional(),
		fileBase64: z.string().min(1).optional(),
	})
	.refine(
		(data) => {
			const fields = [data.fileName, data.mimeType, data.fileBase64];

			return (
				fields.every(Boolean) || fields.every((field) => field === undefined)
			);
		},
		{
			error: "File name, MIME type and file content must be provided together",
			path: ["fileBase64"],
		},
	);

// Delete Document
export const DeleteDocumentSchema = z.object({
	id: z.string().min(1, { error: "Document ID is required" }),
});

// Verification
export const VerifyDocumentSchema = z.object({
	documentNumber: z
		.string()
		.trim()
		.min(1, { error: "Document number is required" }),
});

// Types
export type AdminLoginPayload = z.infer<typeof AdminLoginSchema>;
export type FilePayload = z.infer<typeof FilePayloadSchema>;
export type CreateDocumentPayload = z.infer<typeof CreateDocumentSchema>;
export type UpdateDocumentPayload = z.infer<typeof UpdateDocumentSchema>;
