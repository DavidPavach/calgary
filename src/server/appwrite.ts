import { Client, Databases, Storage, TablesDB } from "node-appwrite";
import { getRequiredEnv } from "#/utils/format";

// Environment Variables
const ENDPOINT = getRequiredEnv(
	process.env.APPWRITE_ENDPOINT,
	"AppWrite Endpoint",
);
const PROJECT_ID = getRequiredEnv(
	process.env.APPWRITE_PROJECT_ID,
	"AppWrite Project ID",
);
const API_KEY = getRequiredEnv(
	process.env.APPWRITE_API_KEY,
	"AppWrite API Key",
);
const DATABASE_ID = getRequiredEnv(
	process.env.APPWRITE_DATABASE_ID,
	"AppWrite Database ID",
);
const BUCKET_ID = getRequiredEnv(
	process.env.APPWRITE_BUCKET_ID,
	"AppWrite Bucket ID",
);
const COLLECTION_ID = getRequiredEnv(
	process.env.APPWRITE_COLLECTION_ID,
	"AppWrite Collection Id",
);

const client = new Client()
	.setEndpoint(ENDPOINT)
	.setProject(PROJECT_ID)
	.setKey(API_KEY);

const databases = new Databases(client);
const storage = new Storage(client);
const tablesDB: TablesDB = new TablesDB(client);

export function getAppwrite() {
	return {
		databases,
		storage,
		databaseId: DATABASE_ID,
		collectionId: COLLECTION_ID,
		bucketId: BUCKET_ID,
		tablesDB,
	};
}
