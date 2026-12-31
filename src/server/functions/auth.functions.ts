import { createServerFn } from "@tanstack/react-start";
// Schemas
import { AdminLoginSchema } from "../schema";
import {
	authenticateAdmin,
	isAdminAuthenticated,
	logoutAdmin,
} from "../server/auth.server";

// Login
export const adminLoginFn = createServerFn({
	method: "POST",
})
	.inputValidator(AdminLoginSchema)
	.handler(async ({ data }) => {
		return await authenticateAdmin(data);
	});

// Check Session
export const checkAdminSessionFn = createServerFn({
	method: "GET",
}).handler(async () => {
	return {
		authenticated: isAdminAuthenticated(),
	};
});

// Logout
export const adminLogoutFn = createServerFn({
	method: "POST",
}).handler(async () => {
	return await logoutAdmin();
});
