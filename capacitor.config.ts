import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.vicebeach.gta1986",
  appName: "Vice Beach 1986",
  webDir: "dist",
  android: {
    backgroundColor: "#000000",
    allowMixedContent: true,
  },
  server: {
    androidScheme: "https",
  },
};

export default config;
