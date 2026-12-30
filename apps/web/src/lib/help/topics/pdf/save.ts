import type { Topic } from "../../types";
import { topic } from "../../write";

/** Size, pictures, passwords and details. */
export const saveFields: Record<string, Topic> = {
  "/pdf/compress#dpi": topic(
    "Picture sharpness",
    "How many dots a picture keeps for every inch it takes up on the page. That is what dpi means.",
    "Lower makes the file smaller and pictures softer. Pictures that are already below it aren't touched.",
    "At 130 dpi, a photo across a whole A4 page keeps 1,075 dots of width. Good on a screen; for printing go up to 200.",
  ),
  "/pdf/compress#quality": topic(
    "Picture quality",
    "How closely each picture follows the original after it is saved again.",
    "Lower makes the file smaller. Go too low and you see smudges around letters in scans.",
    "68 suits reading on a screen. For scanned pages with small print, stay at 80 or more.",
  ),
  "/pdf/compress#grayscale": topic(
    "Black and white",
    "Turns the pictures in the PDF grey.",
    "It saves some more space. Coloured text and lines keep their colour: only pictures change.",
    "Useful for scans of printed letters, where the colour is only the yellow of the paper.",
  ),
  "/pdf/protect#password": topic(
    "Password",
    "What people have to type to open the PDF, up to 127 characters.",
    "Longer is safer than complicated. Send it another way than the file itself, such as by phone.",
    "Four unrelated words, like “river-lamp-seven-coat”, are easy to say and hard to guess. A birthday isn't.",
  ),
  "/pdf/protect#again": topic(
    "Password again",
    "The same password once more, because you can't see what you typed.",
    "The button only works when both are the same.",
    "Type “lamp7” above and “lamp8” here, and it tells you they are different.",
  ),
  "/pdf/protect#print": topic(
    "Printing",
    "Whether someone who has the password may print the PDF.",
    "Off asks PDF apps to refuse printing. It is a request: some apps ignore it, and anyone can take a photo of the screen.",
    "Send a draft with printing off, so that no paper copies go around by accident.",
  ),
  "/pdf/protect#copy": topic(
    "Copying",
    "Whether readers may copy text and pictures out of the PDF.",
    "Off asks PDF apps to refuse. Programs that read aloud for blind people still work. Some apps ignore it.",
    "With it off, most readers can select a paragraph but not copy it.",
  ),
  "/pdf/protect#edit": topic(
    "Changing",
    "Whether readers may change pages, add notes and fill in forms.",
    "Turn it on when people have to fill in the PDF and send it back.",
    "Lock an application form with this off, and most apps won't let anyone type in it.",
  ),
  "/pdf/pdf-to-images#format": topic(
    "Kind of picture",
    "PNG keeps every dot as it is. JPEG throws a little away to be much smaller for photos.",
    "Choose PNG for text and drawings, JPEG for pages full of photos.",
    "A page of text as PNG has clean letters. As JPEG at low quality you see grey specks around them.",
  ),
  "/pdf/pdf-to-images#dpi": topic(
    "Sharpness",
    "How many dots every inch of the page gets. That is what dpi means.",
    "Higher gives larger, sharper pictures and bigger files. Twice the dpi is four times as many dots.",
    "An A4 page becomes 1240 × 1754 dots at 150 dpi, and 2480 × 3508 at 300.",
  ),
  "/pdf/metadata#title": topic(
    "Title",
    "The name of the document. Many readers show it in the tab instead of the file name.",
    "Leave it empty to keep the title it has now. To remove it, switch on the wipe below.",
    "A file called “scan_0042.pdf” with the title “Lease 2027” can show up as “Lease 2027”.",
  ),
  "/pdf/metadata#author": topic(
    "Author",
    "Who made the document. Apps often fill in the name of the computer's owner by themselves.",
    "Leave it empty to keep the name it has now. To remove it, switch on the wipe below.",
    "Check this before you send a job application on a friend's laptop.",
  ),
  "/pdf/metadata#subject": topic(
    "Subject",
    "One line about what the document is for.",
    "Few people see it, but search on a computer can find it. Leave it empty to keep what it has now.",
    "“Tax papers 2026” lets you find the file by that phrase, whatever it is called.",
  ),
  "/pdf/metadata#keywords": topic(
    "Keywords",
    "Words to find the document by, with commas between them.",
    "Leave it empty to keep what it has now.",
    "“rent, flat, Pune, 2027” on a lease.",
  ),
  "/pdf/metadata#strip": topic(
    "Wipe everything else",
    "Clears what the PDF says about itself: the names, the dates and the app that made it.",
    "Only what you type above is written back. It doesn't look inside photos: a location saved in one stays.",
    "Type a title, leave the rest empty and switch this on. The new file has that title and nothing else.",
  ),
};
