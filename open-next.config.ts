import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// No shared cache: almost every page is personal, and prices must be current.
export default defineCloudflareConfig({});
