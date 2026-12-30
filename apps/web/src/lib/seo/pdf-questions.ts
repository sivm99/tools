import type { Questions } from "./questions";

export const pdfQuestions: Record<string, Questions> = {
  "/pdf/merge": [
    [
      "Can I change the order of the PDFs?",
      "Yes. Drag the files into the order you want before you press Merge. To move single pages, use Organize PDF on the result.",
    ],
    [
      "Does merging lower the quality?",
      "No. The pages are put together as they are, without making their pictures smaller.",
    ],
  ],
  "/pdf/split": [
    [
      "How do I take one page out of a PDF?",
      "Drop the PDF and leave out every page but the one you need by tapping them, or choose “Each page” to get every page as its own file.",
    ],
    [
      "Can I split a PDF every few pages?",
      "Yes. Choose “Every few” and type how many pages each part gets. The parts come together in a ZIP.",
    ],
  ],
  "/pdf/compress": [
    [
      "Why didn't my PDF get smaller?",
      "Only the pictures inside a PDF are shrunk. A file that is mostly text has little to give, so you may get your own file back unchanged.",
    ],
    [
      "Will the text become blurry?",
      "No. Text is never turned into a picture, so it stays sharp and you can still search and copy it.",
    ],
  ],
  "/pdf/organize": [
    [
      "How do I delete a page from a PDF?",
      "Drop the PDF, tap the page to select it and press delete. Save the PDF, and the new copy no longer has that page.",
    ],
    [
      "Can I add an empty page?",
      "Yes. You can put a blank page anywhere, which helps when you print on both sides.",
    ],
  ],
  "/pdf/unlock": [
    [
      "Can it open a PDF when I don't know the password?",
      "No. You have to type the password once. The tool makes a copy that opens without it; it does not guess or break passwords.",
    ],
    [
      "Does it work with bank statements and e-Aadhaar?",
      "Yes, with any PDF whose password you have. The message that came with the file usually says how its password is made.",
    ],
  ],
  "/pdf/protect": [
    [
      "How strong is the lock?",
      "The file is encrypted with AES-256, the strongest encryption a PDF can have. It is as safe as the password you choose, so take a long one.",
    ],
    [
      "Can I stop people from printing or copying?",
      "You can choose whether readers may print, copy or change the file. Most PDF readers respect it, but it can't be fully enforced once someone has the password.",
    ],
  ],
  "/pdf/images-to-pdf": [
    [
      "How do I turn several JPG photos into one PDF?",
      "Drop all of them at once, drag them into order and press the button. Each photo gets its own page.",
    ],
    [
      "Which paper sizes are there?",
      "A4, Letter, or a page that is exactly as big as the picture. You can also set the margin around it.",
    ],
  ],
  "/pdf/pdf-to-images": [
    [
      "Should I take PNG or JPG?",
      "PNG keeps text and lines crisp. JPG makes much smaller files and suits pages that are mostly photos.",
    ],
    [
      "How do I get sharper pictures?",
      "Raise the sharpness. 150 dots per inch is fine for a screen, and 300 suits printing.",
    ],
  ],
  "/pdf/rotate": [
    [
      "Does the PDF stay rotated after I save it?",
      "Yes. The turn is saved in the file, so it opens the right way round everywhere.",
    ],
    [
      "Can I rotate only one page?",
      "Yes. Pick the pages to turn, and all others stay as they are.",
    ],
  ],
  "/pdf/crop": [
    [
      "Can I crop all pages at once?",
      "Yes. Drag the edges on one page and the same crop goes to every page you picked.",
    ],
    [
      "Is the cropped part deleted?",
      "No, only hidden. Someone with a PDF editor can bring it back, so don't use a crop to hide something secret.",
    ],
  ],
  "/pdf/watermark": [
    [
      "Can I repeat the watermark over the whole page?",
      "Yes. Choose between one large mark in the middle and a pattern that fills the page.",
    ],
    [
      "Can a watermark be removed again?",
      "Someone with a PDF editor can take it out. It shows what a copy is for, but it is not a lock. Keep your original without the mark.",
    ],
  ],
  "/pdf/page-numbers": [
    [
      "Can I start numbering from another number?",
      "Yes. Type the first number, and pick the pages it applies to if the cover should stay without one.",
    ],
    [
      "Can it say “Page 1 of 10”?",
      "You can choose a plain number, a number with the total, or the word Page in front.",
    ],
  ],
  "/pdf/n-up": [
    [
      "How do I print two pages on one sheet?",
      "Choose 2 pages per sheet and your paper, save the PDF and print it at full size. Both pages stand side by side.",
    ],
    [
      "Will it still be readable?",
      "Two pages on A4 are easy to read. With 6 or 9 the letters get small, which suits slides better than long text.",
    ],
  ],
  "/pdf/extract-text": [
    [
      "Why does my scanned PDF give no text?",
      "A scan is a photo of a page, so there are no letters in it to take out. This tool doesn't read pictures.",
    ],
    [
      "Does it keep tables and fonts?",
      "No. You get plain text. Tables become ordinary lines, and the look of the page is gone.",
    ],
  ],
  "/pdf/metadata": [
    [
      "What is PDF metadata?",
      "Details stored beside the pages: the title, the author, the keywords, and often the name of the program that made the file.",
    ],
    [
      "How do I remove the author from a PDF?",
      "Switch on “Wipe everything else” and save. The copy no longer has the author or the other hidden details.",
    ],
  ],
  "/pdf/repair": [
    [
      "Why won't my PDF open?",
      "Often a download or an upload stopped too early, or the list that says where each page is got damaged. The second one can be rebuilt.",
    ],
    [
      "Can every damaged PDF be saved?",
      "No. The tool saves pages that are still in the file. What was never downloaded can't come back, so try to get the file again too.",
    ],
  ],
};
