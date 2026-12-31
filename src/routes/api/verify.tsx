import { createFileRoute } from "@tanstack/react-router";

// Schema
import { VerifyDocumentSchema } from "#/server/schema";

// Server
import { verifyDocument } from "../../server/server/verification.server";

const headers = {
	"Access-Control-Allow-Origin": "*",
	"Access-Control-Allow-Methods": "GET, OPTIONS",
	"Access-Control-Allow-Headers": "Content-Type",
	"Cache-Control": "no-store",
};

export const Route = createFileRoute("/api/verify")({
	server: {
		handlers: {
			OPTIONS: async () => {
				return new Response(null, {
					status: 204,
					headers,
				});
			},

			GET: async ({ request }) => {
				const url = new URL(request.url);

				const parsed = VerifyDocumentSchema.safeParse({
					documentNumber: url.searchParams.get("doc"),
				});

				if (!parsed.success) {
					return Response.json(
						{ valid: false, message: "Document number is required" },
						{ status: 400, headers },
					);
				}

				try {
					const result = await verifyDocument(parsed.data.documentNumber);

					if (!result.valid) {
						return Response.json(result, {
							status: result.code === "REVOKED" ? 403 : 404,
							headers,
						});
					}

					const { fileId, ...document } = result.document;

					const fileUrl = new URL(
						`/api/file/${encodeURIComponent(fileId)}`,
						url.origin,
					).toString();

					return Response.json(
						{ valid: true, document: { ...document, fileUrl } },
						{ status: 200, headers },
					);
				} catch (error) {
					console.error("Document verification failed", error);
					return Response.json(
						{ valid: false, message: "Verification error" },
						{ status: 500, headers },
					);
				}
			},
		},
	},
});
