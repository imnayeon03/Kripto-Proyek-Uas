import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist", "node_modules"] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2024,
      globals: globals.browser,
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "react-refresh/only-export-components": [
        "warn",
        { allowConstantExport: true },
      ],
      "@typescript-eslint/no-explicit-any": "error",
      "no-restricted-syntax": [
        "error",
        {
          selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
          message:
            "dangerouslySetInnerHTML dilarang; render semua data tak tepercaya sebagai teks (NFR-SEC-11).",
        },
        {
          selector: "Identifier[name='dangerouslySetInnerHTML']",
          message:
            "dangerouslySetInnerHTML dilarang; render semua data tak tepercaya sebagai teks (NFR-SEC-11).",
        },
      ],
    },
  },
  {
    files: ["src/crypto/**/*.ts"],
    rules: {
      "no-console": "error",
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["react", "react-*"],
              message: "Modul crypto/ harus bebas dari React (Arch §5.1).",
            },
          ],
        },
      ],
      "no-restricted-globals": [
        "error",
        {
          name: "fetch",
          message: "Modul crypto/ tidak boleh melakukan request jaringan.",
        },
        {
          name: "localStorage",
          message: "Modul crypto/ tidak boleh mengakses Web Storage.",
        },
        {
          name: "sessionStorage",
          message: "Modul crypto/ tidak boleh mengakses Web Storage.",
        },
        {
          name: "indexedDB",
          message: "Modul crypto/ tidak boleh mengakses IndexedDB.",
        },
        {
          name: "document",
          message: "Modul crypto/ harus bebas dari DOM (Arch §5.1).",
        },
        {
          name: "window",
          message: "Modul crypto/ harus bebas dari DOM; gunakan globalThis.",
        },
      ],
      "no-restricted-syntax": [
        "error",
        {
          selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
          message:
            "dangerouslySetInnerHTML dilarang; render semua data tak tepercaya sebagai teks.",
        },
        {
          selector: "Identifier[name='dangerouslySetInnerHTML']",
          message:
            "dangerouslySetInnerHTML dilarang; render semua data tak tepercaya sebagai teks.",
        },
        {
          selector:
            "MemberExpression[object.name='Math'][property.name='random']",
          message:
            "Math.random() dilarang pada jalur kripto (NFR-SEC-03).",
        },
      ],
    },
  },
);
