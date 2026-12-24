import type { Config } from "@react-router/dev/config";

export default {
	appDirectory: "src",
	ssr: true,
	prerender: ["/", "/mr", "/hi"],
	future: {
		v8_viteEnvironmentApi: true,
	},
} satisfies Config;
