import { ID } from "node-appwrite";
import { InputFile } from "node-appwrite/file";

import { getAppwrite } from "../appwrite";
import type { FilePayload } from "../schema";

// Upload File
export async function uploadFile(data: FilePayload) {
	const { storage, bucketId } = getAppwrite();

	const buffer = Buffer.from(data.fileBase64, "base64");

	if (!buffer.length) {
		throw new Error("Invalid file content");
	}

	const uploaded = await storage.createFile({
		bucketId,
		fileId: ID.unique(),
		file: InputFile.fromBuffer(buffer, data.fileName),
	});

	return {
		fileId: uploaded.$id,
		fileName: data.fileName,
		mimeType: data.mimeType,
	};
}

// Get File
export async function getStoredFile(fileId: string) {
	const { storage, bucketId } = getAppwrite();

	const [metadata, buffer] = await Promise.all([
		storage.getFile({ bucketId, fileId }),
		storage.getFileView({ bucketId, fileId }),
	]);

	return {
		metadata,
		buffer,
	};
}

// Delete File
export async function deleteStoredFile(fileId: string): Promise<void> {
	const { storage, bucketId } = getAppwrite();

	try {
		await storage.deleteFile({ bucketId, fileId });
	} catch (error) {
		// Only ignore genuinely missing files.
		if (
			typeof error === "object" &&
			error !== null &&
			"code" in error &&
			error.code === 404
		) {
			return;
		}

		throw error;
	}
}
