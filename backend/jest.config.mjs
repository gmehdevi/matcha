/** @type {import('jest').Config} */
const config = {
  preset: "ts-jest",
  testEnvironment: "node",
  testMatch: ["**/*.spec.ts"],
  verbose: true,
  modulePathIgnorePatterns: ["<rootDir>/dist/"],
};

export default config;
