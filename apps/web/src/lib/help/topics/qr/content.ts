import type { Topic } from "../../types";
import { topic } from "../../write";

/** What goes in the code. */
export const contentFields: Record<string, Topic> = {
  "/qr/create#type": topic(
    "What the code is for",
    "Decides what a phone does after scanning: open a page, start a call, join a Wi-Fi network.",
    "Each kind has its own boxes. What you typed for the others is kept.",
    "Take UPI for a shop counter, Wi-Fi for a guest room, Contact for a business card.",
  ),
  "/qr/create#url": topic(
    "Web address",
    "The page that opens.",
    "Short addresses make codes with larger squares, which scan from further away. You can leave out https://.",
    "Type hishivam.com, and the code says https://hishivam.com.",
  ),
  "/qr/create#text": topic(
    "Text",
    "Words the phone shows as they are, up to 2,000 characters.",
    "Every extra word makes the pattern finer and harder to scan. Beyond 500 characters, print it large.",
    "“Table 7. Please order at the bar.”",
  ),
  "/qr/create#vpa": topic(
    "UPI ID",
    "The address the money goes to. You find it in your payment app, under your profile.",
    "It is checked for its form, not for whether it exists.",
    "It looks like name@bank. Pay yourself ₹1 with the finished code before you print it.",
  ),
  "/qr/create#payee": topic(
    "Name",
    "The name you want payers to see.",
    "Payment apps also show the name from your bank, and trust that one more.",
    "Use the name on your shop sign, so people know they are paying the right one.",
  ),
  "/qr/create#amount": topic(
    "Amount",
    "How many rupees to pay, up to ₹10,00,000.",
    "Filled in, the payer finds it already typed. Empty, they type it themselves.",
    "“1,499.5” goes into the code as 1499.50. For a shop counter, leave it empty.",
  ),
  "/qr/create#note": topic(
    "Note",
    "A few words that go along with the payment.",
    "It helps you tell later what a payment was for.",
    "“Order 42”, or the month for a tuition fee.",
  ),
  "/qr/create#phone": topic(
    "Phone number",
    "The number the phone uses after scanning.",
    "Add the country code if people abroad may scan it. For WhatsApp, ten digits alone are taken as an Indian mobile number.",
    "For WhatsApp, “98765 43210” becomes 919876543210.",
  ),
  "/qr/create#message": topic(
    "Message",
    "Text that is already typed when the chat opens.",
    "People can change it, and nothing is sent until they press send.",
    "“Hi, I'd like to book a table for …” saves your guests the typing.",
  ),
  "/qr/create#ssid": topic(
    "Network name",
    "The name of the Wi-Fi, exactly as phones show it.",
    "Capitals and spaces count. One wrong letter, and phones can't find it.",
    "“Cafe Guest” and “cafe guest” are two different networks.",
  ),
  "/qr/create#wifiPassword": topic(
    "Wi-Fi password",
    "The password of the network, so that guests don't have to type it.",
    "It is written into the code, so anyone who scans it can read it. It isn't put in this page's link: after a reload, type it again.",
    "For visitors, set up a guest network in your router and share that one, not your own.",
  ),
  "/qr/create#security": topic(
    "Security",
    "The kind of lock the Wi-Fi uses.",
    "Nearly every router uses WPA; WPA2 and WPA3 belong here too. WEP is for very old ones. None is for networks without a password.",
    "Not sure? Choose WPA.",
  ),
  "/qr/create#hidden": topic(
    "Hidden network",
    "Some routers don't show their name in the list of networks.",
    "On, the phone looks for the name anyway. Leave it off for normal networks.",
    "If you had to type the name by hand on your own phone, turn it on.",
  ),
  "/qr/create#allDay": topic(
    "All day",
    "For events that have a date but no hour.",
    "On, you only choose dates, and the event sits at the top of the day.",
    "A fair from 3 to 5 March: turn it on, with 3 March as the start and 5 March as the end.",
  ),
  "/qr/create#start": topic(
    "Starts",
    "When the event begins.",
    "It is local time: 9:00 stays 9:00, wherever the phone is.",
    "A wedding at 11:00 in Jaipur shows as 11:00 on a phone from London too.",
  ),
  "/qr/create#end": topic(
    "Ends",
    "When the event is over. You can leave it empty.",
    "It can't be before the start.",
    "For a talk from 18:00, put 19:30, so that people can plan their way home.",
  ),
  "/qr/create#place": topic(
    "Place",
    "An address, a name or coordinates.",
    "Coordinates are exact. A name is looked up, so add the town.",
    "“18.9220, 72.8347” is the Gateway of India. Long-press a spot in Google Maps to get its numbers.",
  ),
  "/qr/create#mapAs": topic(
    "Opens in",
    "Which map opens after scanning.",
    "Google Maps works on every phone and takes names. “Any maps app” lets the phone choose, but needs coordinates.",
    "Take Google Maps if people should find a shop by its name.",
  ),
  "/qr/create#store": topic(
    "Store",
    "Where the app is: Google Play for Android phones, the App Store for iPhones.",
    "One code leads to one store.",
    "For both, make two codes, and write Android and iPhone under them.",
  ),
  "/qr/create#app": topic(
    "App link",
    "The app's page in the store.",
    "In the store, open the app and use Share to copy its link. The id alone works as well.",
    "com.example.app for Google Play, or the number after “id” in an App Store link.",
  ),
  "/qr/create#coin": topic(
    "Coin",
    "Which currency the wallet is for.",
    "It has to match the address. Coins sent to the wrong kind of address are usually lost.",
    "An Ethereum address starts with 0x.",
  ),
  "/qr/create#wallet": topic(
    "Wallet address",
    "Where the coins go. Copy it from your wallet app, don't type it.",
    "It is checked for its form, not for whether it is yours. Payments can't be taken back.",
    "Compare the first and last four characters with your wallet before you print.",
  ),
  "/qr/create#coinAmount": topic(
    "Amount",
    "How many coins to send, not their value in rupees or dollars.",
    "Empty, the payer types it. Not every wallet app reads it.",
    "“0.05” with Bitcoin means 0.05 bitcoin.",
  ),
};
