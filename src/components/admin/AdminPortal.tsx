import { useCallback, useEffect, useState } from "react";
import { QrModal } from "#/components/QrModal";
import {
	adminLogoutFn,
	checkAdminSessionFn,
} from "#/server/functions/auth.functions";
import {
	deleteDocumentFn,
	fetchAllDocumentsFn,
} from "#/server/functions/document.functions";
import { AdminHeader } from "./AdminHeader";
import { AdminLogin } from "./AdminLogin";
import { DocumentFormModal } from "./DocumentFormModal";
import { DocumentTable } from "./DocumentTable";

const VERIFY_BASE_URL = "https://calgarychambers.com";

function AdminPortal() {
	const [authed, setAuthed] = useState(false);
	const [authReady, setAuthReady] = useState(false);

	const [documents, setDocuments] = useState<DocRecord[]>([]);

	const [loading, setLoading] = useState(false);
	const [error, setError] = useState("");

	const [modalOpen, setModalOpen] = useState(false);
	const [editingDocument, setEditingDocument] = useState<DocRecord | null>(
		null,
	);

	const [qrDocument, setQrDocument] = useState<DocRecord | null>(null);
	const [deletingId, setDeletingId] = useState<string | null>(null);

	useEffect(() => {
		const checkSession = async () => {
			const { authenticated } = await checkAdminSessionFn();
			setAuthed(authenticated);
			setAuthReady(true);
		};

		checkSession();
	}, []);

	const refreshDocuments = useCallback(async () => {
		setLoading(true);
		setError("");

		try {
			const result = await fetchAllDocumentsFn();
			setDocuments(result.rows);
		} catch (err: unknown) {
			setError(
				err instanceof Error ? err.message : "Failed to load documents.",
			);
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		if (!authed) return;

		void refreshDocuments();
	}, [authed, refreshDocuments]);

	// Logout
	const handleLogout = async () => {
		await adminLogoutFn();

		setAuthed(false);
		setDocuments([]);
		setEditingDocument(null);
		setQrDocument(null);
		setModalOpen(false);
		setError("");
	};

	// Create Document
	const handleCreate = () => {
		setEditingDocument(null);
		setModalOpen(true);
	};

	// Handle Editing
	const handleEdit = (document: DocRecord) => {
		setEditingDocument(document);
		setModalOpen(true);
	};

	// Close Modal=
	const handleCloseModal = () => {
		setModalOpen(false);
		setEditingDocument(null);
	};

	// Handle Delete
	const handleDelete = async (document: DocRecord) => {
		const confirmed = window.confirm(
			`Delete ${document.documentNumber}? This will remove the file from storage too.`,
		);

		if (!confirmed) return;

		setDeletingId(document.id);
		setError("");

		try {
			await deleteDocumentFn({
				data: {
					id: document.id,
				},
			});

			await refreshDocuments();
		} catch (err: unknown) {
			setError(
				err instanceof Error ? err.message : "Failed to delete document.",
			);
		} finally {
			setDeletingId(null);
		}
	};

	if (!authReady) {
		return (
			<div className="flex min-h-dvh items-center justify-center bg-slate-100">
				<p className="smallText text-blue-600">Loading...</p>
			</div>
		);
	}

	if (!authed) {
		return <AdminLogin onSuccess={() => setAuthed(true)} />;
	}

	return (
		<div className="min-h-dvh bg-slate-50 p-4 md:p-6 xl:p-8">
			<div className="mx-auto max-w-6xl">
				<AdminHeader
					totalDocuments={documents.length}
					onCreate={handleCreate}
					onLogout={handleLogout}
				/>

				{error && (
					<div
						role="alert"
						className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-4 smallText text-red-700"
					>
						<p>{error}</p>

						<button
							type="button"
							onClick={() => {
								void refreshDocuments();
							}}
							className="shrink-0 font-medium hover:underline"
						>
							Retry
						</button>
					</div>
				)}

				<DocumentTable
					documents={documents}
					loading={loading}
					deletingId={deletingId}
					onEdit={handleEdit}
					onDelete={handleDelete}
					onShowQr={setQrDocument}
				/>
			</div>

			{modalOpen && (
				<DocumentFormModal
					document={editingDocument}
					onClose={handleCloseModal}
					onSuccess={refreshDocuments}
				/>
			)}

			{qrDocument && (
				<QrModal
					documentNumber={qrDocument.documentNumber}
					title={qrDocument.title}
					verifyBaseUrl={VERIFY_BASE_URL}
					onClose={() => setQrDocument(null)}
				/>
			)}
		</div>
	);
}

export default AdminPortal;
