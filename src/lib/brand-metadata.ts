import type { Metadata } from "next";
export const brandMetadata: Metadata = {
  icons: {
    icon: [
      { url: "/brand/icons/favicon.ico" },
      { url: "/brand/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/brand/icons/favicon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/brand/icons/favicon-192.png",
  },
};
