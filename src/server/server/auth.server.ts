import { createHmac, timingSafeEqual } from "node:crypto";
import {
	deleteCookie,
	getCookie,
	setCookie,
} from "@tanstack/react-start/server";

import { getRequiredEnv } from "#/utils/format";
import type { AdminLoginPayload } from "../schema";

// Environment Variables
const ADMIN_USERNAME = getRequiredEnv(
	process.env.ADMIN_USERNAME,
	"Admin Username",
);
const ADMIN_PASSWORD = getRequiredEnv(
	process.env.ADMIN_PASSWORD,
	"Admin Password",
);
const SESSION_SECRET = getRequiredEnv(
	process.env.ADMIN_SESSION_SECRET,
	"Admin Session Secret",
);

const SESSION_COOKIE = "admin_session";
const SESSION_DURATION = 60 * 60 * 24;

function sign(value: string): string {
	return createHmac("sha256", SESSION_SECRET).update(value).digest("hex");
}

function safeEqual(a: string, b: string): boolean {
	const first = Buffer.from(a);
	const second = Buffer.from(b);

	return first.length === second.length && timingSafeEqual(first, second);
}

function createSession(): string {
	const expiresAt = Math.floor(Date.now() / 1000) + SESSION_DURATION;
	const payload = `${ADMIN_USERNAME}:${expiresAt}`;
	return `${payload}:${sign(payload)}`;
}

// Check if Admin is Authenticated
export function isAdminAuthenticated(): boolean {
	const session = getCookie(SESSION_COOKIE);
	if (!session) return false;

	const [username, expiry, signature, ...rest] = session.split(":");
	if (!username || !expiry || !signature || rest.length) {
		return false;
	}

	const payload = `${username}:${expiry}`;

	if (!safeEqual(sign(payload), signature)) {
		return false;
	}
	if (!safeEqual(username, ADMIN_USERNAME)) {
		return false;
	}
	const expiresAt = Number(expiry);

	return (
		Number.isFinite(expiresAt) && expiresAt > Math.floor(Date.now() / 1000)
	);
}

// Require Admin
export function requireAdmin(): void {
	if (!isAdminAuthenticated()) {
		throw new Error("Unauthorized");
	}
}

// Authenticate Admin
export async function authenticateAdmin(data: AdminLoginPayload) {
	if (
		!safeEqual(data.username, ADMIN_USERNAME) ||
		!safeEqual(data.password, ADMIN_PASSWORD)
	) {
		throw new Error("Invalid username or password");
	}

	setCookie(SESSION_COOKIE, createSession(), {
		httpOnly: true,
		secure: process.env.NODE_ENV === "production",
		sameSite: "lax",
		path: "/",
		maxAge: SESSION_DURATION,
	});

	return { ok: true };
}

// Logout
export async function logoutAdmin() {
	deleteCookie(SESSION_COOKIE, {
		path: "/",
	});

	return { success: true };
}
