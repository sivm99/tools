import {
  AppWindow,
  Bitcoin,
  CalendarDays,
  ContactRound,
  Globe,
  IndianRupee,
  type LucideIcon,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquareText,
  Phone,
  Type,
  Wifi,
} from "lucide-react";

import type { QrType } from "./schema";

/** `caption` is what a frame says until it is edited, `needs` what is still missing. */
export const TYPE_INFO: Record<
  QrType,
  { label: string; icon: LucideIcon; caption: string; needs: string }
> = {
  website: {
    label: "Website",
    icon: Globe,
    caption: "Scan to visit",
    needs: "Enter a web address",
  },
  text: {
    label: "Text",
    icon: Type,
    caption: "Scan to read",
    needs: "Type some text",
  },
  upi: {
    label: "UPI",
    icon: IndianRupee,
    caption: "Scan to pay",
    needs: "Enter your UPI ID",
  },
  phone: {
    label: "Call",
    icon: Phone,
    caption: "Scan to call",
    needs: "Enter a phone number",
  },
  sms: {
    label: "SMS",
    icon: MessageSquareText,
    caption: "Scan to text",
    needs: "Enter a phone number",
  },
  whatsapp: {
    label: "WhatsApp",
    icon: MessageCircle,
    caption: "Scan to chat",
    needs: "Enter a WhatsApp number",
  },
  email: {
    label: "Email",
    icon: Mail,
    caption: "Scan to write",
    needs: "Enter an email address",
  },
  wifi: {
    label: "Wi-Fi",
    icon: Wifi,
    caption: "Scan to join",
    needs: "Enter the network and its password",
  },
  contact: {
    label: "Contact",
    icon: ContactRound,
    caption: "Scan to save",
    needs: "Enter a name",
  },
  event: {
    label: "Event",
    icon: CalendarDays,
    caption: "Save the date",
    needs: "Enter a name and a start",
  },
  map: {
    label: "Place",
    icon: MapPin,
    caption: "Find us here",
    needs: "Enter a place",
  },
  app: {
    label: "App",
    icon: AppWindow,
    caption: "Get the app",
    needs: "Enter the app's store link",
  },
  crypto: {
    label: "Crypto",
    icon: Bitcoin,
    caption: "Scan to send",
    needs: "Enter a wallet address",
  },
};
