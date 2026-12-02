import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    ".system_config_test_*/**",
    ".api_test_*/**",
    ".auth_test_*/**",
    ".dashboard_test_*/**",
    ".requirement_states_test_*/**",
    "public/swagger/**",
  ]),
]);

export default eslintConfig;
