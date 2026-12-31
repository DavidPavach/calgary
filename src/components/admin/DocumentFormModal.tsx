import { type SubmitEvent, useEffect, useId, useState } from "react";
import { fileToBase64 } from "#/lib/file";
import {
	createDocumentFn,
	updateDocumentFn,
} from "#/server/functions/document.functions";

interface DocumentFormModalProps {
	document: DocRecord | null;
	onClose: () => void;
	onSuccess: () => void | Promise<void>;
}

type DocumentStatus = "active" | "revoked";

export function DocumentFormModal({
	document,
	onClose,
	onSuccess,
}: DocumentFormModalProps) {
	const fileInputId = useId();

	const [documentNumber, setDocumentNumber] = useState("");
	const [title, setTitle] = useState("");
	const [holderName, setHolderName] = useState("");
	const [status, setStatus] = useState<DocumentStatus>("active");
	const [selectedFile, setSelectedFile] = useState<File | null>(null);

	const [saving, setSaving] = useState(false);
	const [error, setError] = useState("");

	const isEditing = Boolean(document);

	useEffect(() => {
		setDocumentNumber(document?.documentNumber ?? "");
		setTitle(document?.title ?? "");
		setHolderName(document?.holderName ?? "");
		setStatus(document?.status ?? "active");
		setSelectedFile(null);
		setError("");
	}, [document]);

	const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
		event.preventDefault();

		setError("");

		if (!document && !selectedFile) {
			setError("Please select a document file.");
			return;
		}

		setSaving(true);

		try {
			const values = {
				documentNumber: documentNumber.trim(),
				title: title.trim(),
				holderName: holderName.trim(),
				status,
			};

			const filePayload = selectedFile
				? {
						fileName: selectedFile.name,
						mimeType: selectedFile.type || "application/octet-stream",
						fileBase64: await fileToBase64(selectedFile),
					}
				: undefined;

			if (document) {
				await updateDocumentFn({
					data: {
						id: document.id,
						...values,
						...(filePayload ?? {}),
					},
				});
			} else if (filePayload) {
				await createDocumentFn({
					data: {
						...values,
						...filePayload,
					},
				});
			}

			await onSuccess();
			onClose();
		} catch (err: unknown) {
			setError(err instanceof Error ? err.message : "Failed to save document.");
		} finally {
			setSaving(false);
		}
	};

	const inputClass =
		"w-full rounded-lg border border-slate-300 px-3 py-2.5 smallText text-slate-900 outline-none transition focus:border-blue-500";

	return (
		// biome-ignore lint/a11y/useKeyWithClickEvents lint/a11y/noStaticElementInteractions: Backdrop is intentionally pointer-only.
		<div
			onClick={() => {
				if (!saving) onClose();
			}}
			className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4"
		>
			{/* biome-ignore lint/a11y/useKeyWithClickEvents: This handler only stops click bubbling. */}
			<form
				onClick={(event) => event.stopPropagation()}
				onSubmit={handleSubmit}
				className="my-auto w-full max-w-md rounded-xl bg-white p-4 md:p-5 xl:p-6 shadow-2xl"
			>
				<h2
					id="document-form-title"
					className="mb-1 text-lg md:text-xl xl:text-2xl font-bold text-slate-900"
				>
					{isEditing ? "Edit Document" : "Create Document"}
				</h2>

				<p className="mb-5 text-slate-500">
					{isEditing
						? "Update the document information."
						: "Upload a new verification document."}
				</p>

				{error && (
					<p
						role="alert"
						className="mb-4 rounded-lg bg-red-50 p-3 text-red-600"
					>
						{error}
					</p>
				)}

				<div className="space-y-3">
					<input
						type="text"
						placeholder="Document Number (e.g. DOC-2026-001)"
						value={documentNumber}
						onChange={(event) => setDocumentNumber(event.target.value)}
						required
						className={inputClass}
					/>

					<input
						type="text"
						placeholder="Document Title"
						value={title}
						onChange={(event) => setTitle(event.target.value)}
						required
						className={inputClass}
					/>

					<input
						type="text"
						placeholder="Holder Name (optional)"
						value={holderName}
						onChange={(event) => setHolderName(event.target.value)}
						className={inputClass}
					/>

					<select
						value={status}
						onChange={(event) =>
							setStatus(event.target.value as DocumentStatus)
						}
						className={inputClass}
					>
						<option value="active">Active</option>
						<option value="revoked">Revoked</option>
					</select>

					<div>
						<label
							htmlFor={fileInputId}
							className="mb-2 block smallestText font-medium text-slate-600"
						>
							{isEditing
								? "Replace File (optional)"
								: "Upload File (PDF or Image)"}
						</label>

						<input
							id={fileInputId}
							type="file"
							accept="application/pdf,image/*"
							onChange={(event) =>
								setSelectedFile(event.target.files?.[0] ?? null)
							}
							required={!isEditing}
							className="block w-full smallestText text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:smallestText file:font-medium file:text-slate-700 hover:file:bg-slate-200 "
						/>

						{isEditing && document && (
							<p className="mt-2 truncate smallestText text-slate-400">
								Current file: {document.fileName}
							</p>
						)}
					</div>
				</div>

				<div className="mt-6 flex justify-end gap-2">
					<button
						type="button"
						disabled={saving}
						onClick={onClose}
						className="rounded-lg border border-slate-300 px-4 py-2 smallText text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
					>
						Cancel
					</button>

					<button
						type="submit"
						disabled={saving}
						className="rounded-lg bg-blue-600 px-4 py-2 smallText font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
					>
						{saving
							? "Saving..."
							: isEditing
								? "Update Document"
								: "Create Document"}
					</button>
				</div>
			</form>
		</div>
	);
}
