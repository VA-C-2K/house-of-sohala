import { index, type RouteConfig, route } from "@react-router/dev/routes";

export default [
	route(":lang?", "routes/layout.tsx", [index("routes/home.tsx")]),
] satisfies RouteConfig;
