import { ID, Query } from "node-appwrite";

// Utilities
import { mapAppwriteRow } from "#/utils/format";

// Server
import { getAppwrite } from "../appwrite";

// Types
import type { CreateDocumentPayload, UpdateDocumentPayload } from "../schema";
import { deleteStoredFile, uploadFile } from "./storage.server";

// Get Document by ID
export async function getDocumentRecord(id: string): Promise<DocRecord> {
	const { tablesDB, databaseId, collectionId } = getAppwrite();

	const row = await tablesDB.getRow({
		databaseId,
		tableId: collectionId,
		rowId: id,
	});

	return mapAppwriteRow<DocumentData>(row);
}

// Get Document by Document Number
export async function getDocumentByNumber(
	documentNumber: string,
): Promise<DocRecord | null> {
	const { tablesDB, databaseId, collectionId } = getAppwrite();

	const response = await tablesDB.listRows({
		databaseId,
		tableId: collectionId,
		queries: [Query.equal("documentNumber", documentNumber), Query.limit(1)],
	});

	const row = response.rows[0];

	if (!row) return null;

	return mapAppwriteRow<DocumentData>(row);
}

// Get All Documents
export async function getAllDocuments(): Promise<{
	total: number;
	rows: DocRecord[];
}> {
	const { tablesDB, databaseId, collectionId } = getAppwrite();

	const response = await tablesDB.listRows({
		databaseId,
		tableId: collectionId,
		queries: [Query.orderDesc("$createdAt"), Query.limit(100)],
	});
	const records = response.rows.map((row) => mapAppwriteRow<DocumentData>(row));

	return {
		total: response.total,
		rows: records,
	};
}

// Create Document
export async function createDocumentRecord(
	data: CreateDocumentPayload,
): Promise<DocRecord> {
	const { tablesDB, databaseId, collectionId } = getAppwrite();

	const uploaded = await uploadFile(data);

	try {
		const row = await tablesDB.createRow({
			databaseId,
			tableId: collectionId,
			rowId: ID.unique(),
			data: {
				documentNumber: data.documentNumber,
				title: data.title,
				holderName: data.holderName || "",
				fileId: uploaded.fileId,
				fileName: uploaded.fileName,
				mimeType: uploaded.mimeType,
				status: data.status,
			},
		});

		return mapAppwriteRow<DocumentData>(row);
	} catch (error) {
		await deleteStoredFile(uploaded.fileId).catch((cleanupError) => {
			console.error("Failed to clean up uploaded file", cleanupError);
		});

		throw error;
	}
}

// Update Document
export async function updateDocumentRecord(
	data: UpdateDocumentPayload,
): Promise<DocRecord> {
	const { tablesDB, databaseId, collectionId } = getAppwrite();

	const existing = await getDocumentRecord(data.id);

	const payload: Record<string, string> = {
		documentNumber: data.documentNumber,
		title: data.title,
		holderName: data.holderName || "",
		status: data.status,
	};

	const hasAnyFileField =
		Boolean(data.fileName) ||
		Boolean(data.mimeType) ||
		Boolean(data.fileBase64);

	const hasCompleteFile =
		Boolean(data.fileName) &&
		Boolean(data.mimeType) &&
		Boolean(data.fileBase64);

	if (hasAnyFileField && !hasCompleteFile) {
		throw new Error("File name, MIME type, and file data are all required.");
	}

	let newFileId: string | undefined;

	if (hasCompleteFile && data.fileName && data.mimeType && data.fileBase64) {
		const uploaded = await uploadFile({
			fileName: data.fileName,
			mimeType: data.mimeType,
			fileBase64: data.fileBase64,
		});

		newFileId = uploaded.fileId;

		payload.fileId = uploaded.fileId;
		payload.fileName = uploaded.fileName;
		payload.mimeType = uploaded.mimeType;
	}

	let updated: DocRecord;

	try {
		const row = await tablesDB.updateRow({
			databaseId,
			tableId: collectionId,
			rowId: data.id,
			data: payload,
		});

		updated = mapAppwriteRow<DocumentData>(row);
	} catch (error) {
		if (newFileId) {
			await deleteStoredFile(newFileId).catch((cleanupError) => {
				console.error("Failed to clean up replacement file", cleanupError);
			});
		}

		throw error;
	}

	// Delete the old file only after a successful update.
	if (newFileId) {
		await deleteStoredFile(existing.fileId).catch((error) => {
			console.error("Failed to delete old document file", error);
		});
	}

	return updated;
}

// Delete Document
export async function deleteDocumentRecord(id: string) {
	const { tablesDB, databaseId, collectionId } = getAppwrite();

	const existing = await getDocumentRecord(id);

	await tablesDB.deleteRow({
		databaseId,
		tableId: collectionId,
		rowId: id,
	});

	await deleteStoredFile(existing.fileId).catch((error) => {
		console.error("Failed to delete document file", error);
	});

	return { deleted: true };
}

// Get Active Document by File ID
export async function getActiveDocumentByFileId(
	fileId: string,
): Promise<DocRecord | null> {
	const { tablesDB, databaseId, collectionId } = getAppwrite();

	const response = await tablesDB.listRows({
		databaseId,
		tableId: collectionId,
		queries: [
			Query.equal("fileId", fileId),
			Query.equal("status", "active"),
			Query.limit(1),
		],
	});

	const row = response.rows[0];

	if (!row) return null;

	return mapAppwriteRow<DocumentData>(row);
}
