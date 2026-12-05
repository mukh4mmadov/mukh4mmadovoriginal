import { FlatCompat } from "@eslint/eslintrc";
import path from "node:path";
import { fileURLToPath } from "node:url";

const compat = new FlatCompat({
  baseDirectory: path.dirname(fileURLToPath(import.meta.url)),
});

const config = [
  { ignores: [".next/**", "node_modules/**", "public/**", ".kilo/**", "supabase/**"] },
  { files: ["**/*.{js,jsx,mjs,cjs}"] },
  ...compat.extends("next/core-web-vitals"),
  {
    files: ["src/components/shared/Navbar.jsx", "src/components/shared/Footer.jsx", "src/components/admin/AdminLayout.jsx", "src/components/shared/ShareResultButton.jsx", "src/components/exam/ReadingQuestionList.jsx"],
    rules: { "@next/next/no-img-element": "off" },
  },
];

export default config;
