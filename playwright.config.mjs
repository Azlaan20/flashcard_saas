const config = {
  testMatch: "**/study.spec.mjs",
  use: {
    baseURL: "http://127.0.0.1:3125",
    launchOptions: { channel: "chromium" },
  },
  webServer: {
    command:
      "node node_modules/next/dist/bin/next start sandbox -H 127.0.0.1 -p 3125",
    url: "http://127.0.0.1:3125",
    timeout: 60000,
  },
};
export default config;
