import type { HelpTexts } from "../types";
import { tool, topic } from "../write";

export default {
  tools: {
    "/links/shorten": tool(
      "How shortening works",
      "Turns a long address into a short one on n3y.in that leads to the same page.",
      [
        "Paste the long address.",
        "Choose your own ending, if you like.",
        "Press the button and copy the short link.",
      ],
      "Up to 2,048 characters. While this page says that short links are coming, n3y.in isn't connected yet and nothing can be shortened. Anyone who has the short link can open it, so don't shorten private pages.",
      "There is no file. The address is sent to our server and on to n3y.in, which has to keep it for the short link to work.",
    ),
    "/links/utm": tool(
      "How campaign links work",
      "Adds small labels to an address, called UTM tags. Your website statistics then show where each visitor came from.",
      [
        "Paste the address of your page.",
        "Fill in where you will post it and what it is for.",
        "Copy the finished link and post that one.",
      ],
      "It only works if your site has statistics that read UTM tags, such as Google Analytics. Everyone can see the tags, so put nothing private in them.",
      "There is no file. The link is put together in this browser. What you type is kept in this page's own link.",
    ),
    "/links/clean": tool(
      "How cleaning works",
      "Takes the parts out of an address that only tell companies who shared it and who clicked, such as fbclid and utm_source.",
      [
        "Paste the address.",
        "See what is taken out.",
        "Copy the clean one and share that.",
      ],
      "Only known trackers are removed, so check that the page still opens. It can't look inside short links such as bit.ly, because it doesn't open anything.",
      "There is no file. The address is cleaned in this browser, and the page behind it isn't opened. What you paste is kept in this page's own link.",
    ),
  },
  fields: {
    "/links/shorten#url": topic(
      "Long address",
      "The page the short link leads to.",
      "Copy it from the address bar of your browser. The short link always goes to this same page: for another page, make a new one.",
      "https://example.com/shop/summer/shoes?size=42 all fits behind one short link.",
    ),
    "/links/shorten#slug": topic(
      "Your own ending",
      "What comes after n3y.in/. Letters, numbers, - and _, from 3 to 40 characters.",
      "Empty, you get a random one. An ending that is already taken can't be used again.",
      "“diwali-menu” gives n3y.in/diwali-menu, which people can remember and type.",
    ),
    "/links/utm#url": topic(
      "Your page",
      "The address people should end up on. It has to be a page of your own site, because only you see the statistics.",
      "Anything already in the address stays. Tags with the same name are replaced.",
      "https://example.com/menu becomes https://example.com/menu?utm_source=whatsapp and so on.",
    ),
    "/links/utm#source": topic(
      "Source",
      "Where you put the link: the name of the app, site or newsletter.",
      "Always write it the same way. “fb” and “facebook” are counted as two places.",
      "whatsapp, instagram or newsletter.",
    ),
    "/links/utm#medium": topic(
      "Medium",
      "What kind of place it is.",
      "Use a few general words, so that you can compare them: chat against email, paid against free.",
      "social for a post, email for a newsletter, cpc for an ad you pay for by the click.",
    ),
    "/links/utm#campaign": topic(
      "Campaign",
      "What the link is for: a sale, an event, a launch.",
      "Use the same name everywhere for one campaign. You then see all its visitors together, split by source.",
      "“Diwali Sale” is written as diwali_sale when tidying is on.",
    ),
    "/links/utm#term": topic(
      "Keyword",
      "The search word an ad was shown for.",
      "Only useful for paid search ads. Leave it empty for everything else.",
      "running shoes, for an ad people see when they search for that.",
    ),
    "/links/utm#content": topic(
      "Version",
      "Tells two links in the same place apart.",
      "Use it to find out which of the two gets more clicks. Otherwise leave it empty.",
      "“top_button” and “bottom_button” in one newsletter.",
    ),
    "/links/utm#tidy": topic(
      "Keep tags tidy",
      "Writes the tags in small letters, with _ instead of spaces.",
      "Statistics count “Sale” and “sale” as two things. This keeps them together.",
      "“ Diwali Sale ” becomes diwali_sale.",
    ),
    "/links/clean#url": topic(
      "Link to clean",
      "The address you want to share without its trackers. You can paste a whole message: the first link in it is used.",
      "Parts the page needs stay. If a site only passes you on to another one, you get the address of that other one.",
      "https://example.com/shoes?size=42&fbclid=abc becomes https://example.com/shoes?size=42.",
    ),
  },
} satisfies HelpTexts;
