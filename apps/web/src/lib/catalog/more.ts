import {
  AtSign,
  FileType2,
  Link2,
  QrCode,
  ScanQrCode,
  Shapes,
} from "lucide-react";

import type { Section } from "./types";

export const qr: Section = {
  id: "qr",
  name: "QR",
  does: "Design codes that scan, and read the ones you have.",
  icon: QrCode,
  tools: [
    {
      path: "/qr/create",
      name: "QR code maker",
      does: "Links, UPI, Wi-Fi, calls, contacts and more, as real SVG.",
      icon: QrCode,
      words:
        "generator create upi wifi vcard phone whatsapp payment gpay phonepe paytm barcode",
      local: true,
    },
    {
      path: "/qr/scan",
      name: "QR code reader",
      does: "Read a code from a picture or your camera.",
      icon: ScanQrCode,
      words: "scan scanner decode camera barcode",
      local: true,
    },
  ],
};

export const links: Section = {
  id: "links",
  name: "Links",
  does: "Short links on n3y.in, and tidy long ones.",
  icon: Link2,
  tools: [
    {
      path: "/links/shorten",
      name: "Shorten a link",
      does: "Turn a long address into a short n3y.in one.",
      icon: Link2,
      words: "url shortener short n3y tiny",
    },
    {
      path: "/links/utm",
      name: "Campaign link",
      does: "Add UTM tags without typing them by hand.",
      icon: AtSign,
      words: "utm marketing tracking tags url",
      local: true,
    },
    {
      path: "/links/clean",
      name: "Clean a link",
      does: "Take the trackers out of an address.",
      icon: FileType2,
      words: "remove tracking utm fbclid url tracker privacy",
      local: true,
    },
  ],
};

export const draw: Section = {
  id: "draw",
  name: "Draw",
  does: "Sketch shapes, trees and flows on an endless page.",
  icon: Shapes,
  tools: [
    {
      path: "/draw",
      name: "Draw",
      does: "Shapes, connected trees and handwriting on an endless page. Draw alone or together.",
      icon: Shapes,
      words:
        "whiteboard diagram flowchart org chart tree mind map sketch board canvas pen",
      local: true,
    },
  ],
};
