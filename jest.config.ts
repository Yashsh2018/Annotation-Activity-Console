import type { Config } from "jest";

const config: Config = {
  testEnvironment: "jsdom",
  transform: {
    "^.+\\.tsx?$": [
      "ts-jest",
      {
        tsconfig: "tsconfig.json",
        // Use ESM-compatible JSX transform
        jsx: "react-jsx",
      },
    ],
  },
  moduleNameMapper: {
    // Handle @/ path alias
    "^@/(.*)$": "<rootDir>/src/$1",
    // Handle CSS imports
    "\\.(css|less|scss|sass)$": "identity-obj-proxy",
  },
  setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"],
  testPathIgnorePatterns: ["<rootDir>/node_modules/", "<rootDir>/.next/"],
  transformIgnorePatterns: [
    // Transform ESM-only packages (react-markdown, remark-gfm, etc.)
    "node_modules/(?!(react-markdown|remark-gfm|rehype-sanitize|unified|remark-parse|remark-rehype|rehype-stringify|hast-util-sanitize|mdast-util-from-markdown|mdast-util-to-hast|micromark|devlop|unist-util-|hast-util-|mdast-util-|ccount|escape-string-regexp|markdown-table|property-information|space-separated-tokens|comma-separated-tokens|vfile|trim-lines|zwitch|longest-streak|bail|trough|is-plain-obj|stringify-entities|character-entities-html4|character-entities-legacy)/)",
  ],
};

export default config;
