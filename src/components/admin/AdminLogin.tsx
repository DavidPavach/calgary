import { type SubmitEvent, useState } from "react";

// Functions
import { adminLoginFn } from "#/server/functions/auth.functions";

interface AdminLoginProps {
	onSuccess: () => void;
}

export function AdminLogin({ onSuccess }: AdminLoginProps) {
	const [username, setUsername] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState("");
	const [loading, setLoading] = useState(false);

	const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
		event.preventDefault();

		setError("");
		setLoading(true);

		try {
			await adminLoginFn({
				data: {
					username,
					password,
				},
			});

			onSuccess();
		} catch {
			setError("Invalid username or password.");
		} finally {
			setLoading(false);
		}
	};

	return (
		<div className="flex min-h-dvh items-center justify-center bg-slate-100 p-4">
			<form
				onSubmit={handleSubmit}
				className="w-full max-w-sm rounded-xl bg-white p-4 md:p-5 xl:p-6 shadow"
			>
				<h1 className="mb-1 md:text-2xl xl:text-3xl text-xl font-bold text-slate-900 tracking-tighter">
					Document Admin
				</h1>

				<p className="mb-5 text-slate-500">
					Sign in to manage verification files
				</p>

				{error && (
					<p
						role="alert"
						className="mb-3 rounded-lg bg-red-50 p-3 text-red-600"
					>
						{error}
					</p>
				)}

				<div className="space-y-3">
					<input
						type="text"
						placeholder="Username"
						autoComplete="username"
						value={username}
						onChange={(event) => setUsername(event.target.value)}
						required
						className="w-full rounded-lg border border-slate-300 px-3 py-3 smallText outline-none focus:border-blue-500"
					/>

					<input
						type="password"
						placeholder="Password"
						autoComplete="current-password"
						value={password}
						onChange={(event) => setPassword(event.target.value)}
						required
						className="w-full rounded-lg border border-slate-300 px-3 py-3 smallText outline-none focus:border-blue-500"
					/>
				</div>

				<button
					type="submit"
					disabled={loading}
					className="mt-4 w-full rounded-lg bg-blue-600 py-3 cursor-pointer smallText font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
				>
					{loading ? "Signing in..." : "Sign In"}
				</button>
			</form>
		</div>
	);
}
