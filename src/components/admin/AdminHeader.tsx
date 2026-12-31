interface AdminHeaderProps {
	totalDocuments: number;
	onCreate: () => void;
	onLogout: () => void;
}

export function AdminHeader({
	totalDocuments,
	onCreate,
	onLogout,
}: AdminHeaderProps) {
	return (
		<header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
			<div>
				<h1 className="text-2xl md:text-3xl xl:text-4xl font-bold text-slate-900">
					Verification Documents
				</h1>

				<p className="mt-1 text-slate-500">
					{totalDocuments} document
					{totalDocuments === 1 ? "" : "s"}
				</p>
			</div>

			<div className="flex flex-wrap gap-2">
				<button
					type="button"
					onClick={onCreate}
					className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white transition hover:bg-blue-700 cursor-pointer"
				>
					+ New Document
				</button>

				<button
					type="button"
					onClick={onLogout}
					className="rounded-lg border border-slate-300 bg-white px-4 py-2 font-medium text-slate-700 transition hover:bg-slate-100 cursor-pointer"
				>
					Logout
				</button>
			</div>
		</header>
	);
}
