// Functions
interface DocumentTableProps {
	documents: DocRecord[];
	loading: boolean;
	deletingId?: string | null;
	onEdit: (document: DocRecord) => void;
	onDelete: (document: DocRecord) => void;
	onShowQr: (document: DocRecord) => void;
}

export function DocumentTable({
	documents,
	loading,
	deletingId,
	onEdit,
	onDelete,
	onShowQr,
}: DocumentTableProps) {
	return (
		<div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow">
			<div className="overflow-x-auto">
				<table className="w-full min-w-187.5 text-left">
					<thead className="border-b border-slate-200 bg-slate-100 smallText uppercase text-slate-600">
						<tr>
							<th className="px-4 py-3">Doc Number</th>
							<th className="px-4 py-3">Title</th>
							<th className="px-4 py-3">Holder</th>
							<th className="px-4 py-3">Type</th>
							<th className="px-4 py-3">Status</th>
							<th className="px-4 py-3 text-right">Actions</th>
						</tr>
					</thead>

					<tbody className="divide-y divide-slate-200">
						{loading ? (
							<tr>
								<td
									colSpan={6}
									className="px-4 py-10 text-center text-slate-500"
								>
									Loading documents...
								</td>
							</tr>
						) : documents.length === 0 ? (
							<tr>
								<td
									colSpan={6}
									className="px-4 py-10 text-center text-slate-500"
								>
									No documents yet. Click "+ New Document" to upload one.
								</td>
							</tr>
						) : (
							documents.map((doc) => {
								const isDeleting = deletingId === doc.id;

								return (
									<tr key={doc.id} className="transition hover:bg-slate-50">
										<td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
											{doc.documentNumber}
										</td>

										<td className="px-4 py-3 text-slate-800 whitespace-nowrap">
											{doc.title}
										</td>

										<td className="px-4 py-3 text-slate-600 whitespace-nowrap">
											{doc.holderName || "—"}
										</td>

										<td className="px-4 py-3 smallText text-slate-500 whitespace-nowrap">
											{doc.mimeType}
										</td>

										<td className="px-4 py-3">
											<span
												className={`inline-flex rounded-full px-2.5 py-1 smallText font-medium ${
													doc.status === "active"
														? "bg-green-100 text-green-700"
														: "bg-red-100 text-red-700"
												}`}
											>
												{doc.status}
											</span>
										</td>

										<td className="px-4 py-3 text-right">
											<div className="flex justify-end gap-2 whitespace-nowrap">
												<button
													type="button"
													onClick={() => onShowQr(doc)}
													className="rounded-md bg-indigo-50 px-2.5 py-1.5 smallText font-medium text-indigo-700 hover:bg-indigo-100"
												>
													QR Code
												</button>

												<button
													type="button"
													onClick={() => onEdit(doc)}
													className="rounded-md bg-slate-100 px-2.5 py-1.5 smallText font-medium text-slate-700 hover:bg-slate-200"
												>
													Edit
												</button>

												<button
													type="button"
													disabled={isDeleting}
													onClick={() => onDelete(doc)}
													className="rounded-md bg-red-50 px-2.5 py-1.5 smallText font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
												>
													{isDeleting ? "Deleting..." : "Delete"}
												</button>
											</div>
										</td>
									</tr>
								);
							})
						)}
					</tbody>
				</table>
			</div>
		</div>
	);
}
