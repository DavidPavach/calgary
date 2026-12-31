import { createFileRoute } from "@tanstack/react-router";

// UIs
import AdminPortal from "#/components/admin/AdminPortal";
import { APP_NAME } from "./__root";

export const Route = createFileRoute("/admin")({
	head: () => ({
		meta: [
			{
				title: `Calgary Chambers | ${APP_NAME}`,
			},
		],
	}),
	component: AdminPortal,
});
