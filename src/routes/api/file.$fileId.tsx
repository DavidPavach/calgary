import { createFileRoute } from "@tanstack/react-router";

// Server
import { getActiveDocumentByFileId } from "#/server/server/document.server";
import { getStoredFile } from "#/server/server/storage.server";

export const Route = createFileRoute("/api/file/$fileId")({
	server: {
		handlers: {
			GET: async ({ params }) => {
				try {
					const document = await getActiveDocumentByFileId(params.fileId);

					if (!document) {
						return new Response("File not found", { status: 404 });
					}

					const { metadata, buffer } = await getStoredFile(document.fileId);

					const safeFileName = metadata.name.replace(/["\r\n\\]/g, "_");

					return new Response(buffer, {
						status: 200,
						headers: {
							"Content-Type": metadata.mimeType || "application/octet-stream",
							"Content-Disposition": `inline; filename="${safeFileName}"`,
							"X-Content-Type-Options": "nosniff",
							"Cache-Control": "no-store",
							"Access-Control-Allow-Origin": "*",
						},
					});
				} catch (error) {
					console.error("File retrieval failed", error);
					return new Response("File not found", { status: 404 });
				}
			},
		},
	},
});
