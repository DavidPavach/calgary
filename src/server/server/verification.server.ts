import { getDocumentByNumber } from "./document.server";

export type VerificationResult =
	| {
			valid: true;
			document: {
				documentNumber: string;
				title: string;
				holderName: string;
				mimeType: string;
				fileName: string;
				fileId: string;
			};
	  }
	| {
			valid: false;
			code: "NOT_FOUND" | "REVOKED";
			message: string;
	  };

// Verify Document
export async function verifyDocument(
	documentNumber: string,
): Promise<VerificationResult> {
	const document = await getDocumentByNumber(documentNumber.trim());

	if (!document) {
		return {
			valid: false,
			code: "NOT_FOUND",
			message: "Document not found",
		};
	}

	if (document.status !== "active") {
		return {
			valid: false,
			code: "REVOKED",
			message: "This document has been revoked",
		};
	}

	return {
		valid: true,
		document: {
			documentNumber: document.documentNumber,
			title: document.title,
			holderName: document.holderName || "",
			mimeType: document.mimeType,
			fileName: document.fileName,
			fileId: document.fileId,
		},
	};
}
