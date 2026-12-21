module.exports = {
  moduleFileExtensions: ["js", "json", "ts"],
  rootDir: ".",
  testRegex: ".*\\.spec\\.ts$",
  transform: {
    "^.+\\.(t|j)s$": [
      "ts-jest",
      {
        tsconfig: {
          ...require("./tsconfig.json").compilerOptions,
          allowJs: true,
        },
      },
    ],
  },
  transformIgnorePatterns: [
    "node_modules/(?!(\\.pnpm/(?:@nestjs\\+jwt|pg-boss|path-to-regexp)|@nestjs/jwt|pg-boss|path-to-regexp))",
  ],
  moduleNameMapper: {
    "^@english-learning/contracts$": "<rootDir>/../../packages/contracts/dist/index.js",
    "^@english-learning/shared$": "<rootDir>/../../packages/shared/dist/index.js",
  },
  testEnvironment: "node",
};
