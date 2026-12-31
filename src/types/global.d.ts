declare type DocumentStatus = "active" | "revoked";

declare interface DocumentData {
	documentNumber: string;
	title: string;
	holderName: string;
	fileId: string;
	fileName: string;
	mimeType: string;
	status: DocumentStatus;
}

declare interface DocRecord extends DocumentData {
	id: string;
	createdAt: string;
	updatedAt: string;
}
