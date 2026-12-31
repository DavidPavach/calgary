import type { Models } from "node-appwrite";

// For Getting Env
export function getRequiredEnv(value: string | undefined, name: string) {
	if (!value) {
		throw new Error(`Missing required environment variable: ${name}`);
	}

	return value;
}

// Reusable Appwrite Mapper
export function mapAppwriteRow<T>(row: Models.Row): T & {
	id: string;
	createdAt: string;
	updatedAt: string;
} {
	const {
		$id,
		$createdAt,
		$updatedAt,
		$databaseId,
		$tableId,
		$permissions,
		$sequence,
		...data
	} = row;

	return {
		...(data as T),
		id: $id,
		createdAt: $createdAt,
		updatedAt: $updatedAt,
	};
}
