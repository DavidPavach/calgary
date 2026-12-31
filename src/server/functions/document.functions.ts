import { createServerFn } from "@tanstack/react-start";
import {
	CreateDocumentSchema,
	DeleteDocumentSchema,
	GetDocumentSchema,
	UpdateDocumentSchema,
} from "../schema";
import { requireAdmin } from "../server/auth.server";
import {
	createDocumentRecord,
	deleteDocumentRecord,
	getAllDocuments,
	getDocumentRecord,
	updateDocumentRecord,
} from "../server/document.server";

// Create Document
export const createDocumentFn = createServerFn({
	method: "POST",
})
	.inputValidator(CreateDocumentSchema)
	.handler(async ({ data }) => {
		requireAdmin();

		return await createDocumentRecord(data);
	});

// Get Document
export const fetchDocumentFn = createServerFn({
	method: "GET",
})
	.inputValidator(GetDocumentSchema)
	.handler(async ({ data }) => {
		requireAdmin();

		return await getDocumentRecord(data.id);
	});

// Get All Documents
export const fetchAllDocumentsFn = createServerFn({
	method: "GET",
}).handler(async () => {
	requireAdmin();

	return await getAllDocuments();
});

// Update Document
export const updateDocumentFn = createServerFn({
	method: "POST",
})
	.inputValidator(UpdateDocumentSchema)
	.handler(async ({ data }) => {
		requireAdmin();

		return await updateDocumentRecord(data);
	});

// Delete Document
export const deleteDocumentFn = createServerFn({
	method: "POST",
})
	.inputValidator(DeleteDocumentSchema)
	.handler(async ({ data }) => {
		requireAdmin();

		return await deleteDocumentRecord(data.id);
	});
