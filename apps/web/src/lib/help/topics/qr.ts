import type { HelpTexts } from "../types";
import { LOCAL, tool } from "../write";
import { contentFields } from "./qr/content";
import { designFields } from "./qr/design";

export default {
  tools: {
    "/qr/create": tool(
      "How the QR code maker works",
      "Makes a QR code: a square pattern a phone's camera can read. Yours can open a link, take a UPI payment, join a Wi-Fi network and more.",
      [
        "Choose what the code is for.",
        "Fill in the boxes.",
        "Design it, and keep an eye on the note that says whether it scans.",
        "Download it, and try it with your own phone before you print.",
      ],
      "What you type is inside the picture itself. The code never expires and nobody can count or stop its scans, but it can't be changed after printing either. Everyone who scans it can read it.",
      "The code is made in this browser, and your logo stays on your device. What you type is kept in this page's link, except the Wi-Fi password and the logo. Share that link only with people who may read it.",
    ),
    "/qr/scan": tool(
      "How the QR code reader works",
      "Shows what is inside a QR code before you open it.",
      [
        "Drop a picture or a screenshot, or use the camera.",
        "Read what the code says, and check the address if it is a link.",
        "Open or copy it.",
      ],
      "Up to 50 MB a picture. A code that is blurred, shiny or photographed at an angle may not be found: crop close to it and try again. A code can lead anywhere, so don't open an address you don't trust.",
      `${LOCAL} There is one exception: if no code is found, the picture is sent to our server for one more try and deleted there right after.`,
    ),
  },
  fields: { ...contentFields, ...designFields },
} satisfies HelpTexts;
