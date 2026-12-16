// The screens to capture. Copy this to a temporary folder, not into the app's repo, and edit it.
import { readFileSync } from "node:fs";

/** Types in the search box and waits for the results. */
const search = async (page, text) => {
  await page.getByPlaceholder(/search/i).fill(text);
  await page.waitForTimeout(1500);
};

export default {
  baseURL: "http://localhost:3000", // a test server with demo data

  // Runs before each page opens. Signs in and sets the theme the way this app stores them.
  // The token comes from a file, so it's never in this list or in the output.
  setup: async (context, { scheme }) => {
    const token = readFileSync(process.env.TOKEN_FILE, "utf8").trim();
    await context.addInitScript(
      ([theme, token]) => {
        localStorage.setItem("theme", theme);
        localStorage.setItem("auth_token", token);
      },
      [scheme, token],
    );
  },

  busy: [".skeleton"], // what this app shows while loading, besides the usual spinners
  forbid: ["Real Name", "real-server.local"], // the user's name, company, email and server address
  context: { timezoneId: "America/New_York" },

  screens: [
    { name: "web-library", path: "/items" },
    { name: "web-search", path: "/items", prepare: (page) => search(page, "harbor") },
    {
      name: "web-details",
      path: "/items",
      prepare: async (page) => {
        await page.getByRole("link", { name: "Spring campaign" }).click();
        await page.getByRole("dialog").waitFor();
      },
    },
    { name: "web-library-phone", path: "/items", device: "phone" },
  ],
};
