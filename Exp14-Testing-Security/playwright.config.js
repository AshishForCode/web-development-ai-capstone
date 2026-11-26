const { defineConfig } = require("@playwright/test");

module.exports = defineConfig({
  testDir: "./test",
  testMatch: "smoke.spec.js",
  use: {
    headless: true,
    launchOptions: process.env.PW_CHANNEL
      ? { channel: process.env.PW_CHANNEL }
      : {}
  },
  reporter: "list"
});
