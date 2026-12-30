import type { Topic } from "../../types";
import { topic } from "../../write";

const margin = (side: string, example: string) =>
  topic(
    `Cut from the ${side}`,
    `How much of the page to trim at the ${side}, as a share of the whole page.`,
    "Higher trims more. It is measured on the page as you see it, also when the page was turned.",
    example,
    "crop-margins",
  );

/** Splitting, turning, cropping and placing pages. */
export const layoutFields: Record<string, Topic> = {
  "/pdf/merge#bookmarks": topic(
    "Bookmark each file",
    "Bookmarks are the list of chapters in the side panel of a PDF reader.",
    "On, each file gets one with its name, and the bookmarks it already had go under it. Off, the list stays empty.",
    "Join “Rent.pdf” and “Bills.pdf”, and the reader lists Rent and Bills. Tap Bills to jump to its first page.",
  ),
  "/pdf/split#mode": topic(
    "Where to cut",
    "Three ways to divide the pages into files.",
    "“By hand” cuts where you tap. “Every few” makes files of the same length. “Each page” makes one file per page.",
    "Six pages, “Every few” with 2: you get three files with pages 1-2, 3-4 and 5-6.",
    "split-modes",
  ),
  "/pdf/split#ranges": topic(
    "Pages in each file",
    "Which pages go into which file. A comma starts a new file.",
    "Pages you don't name are left out. The larger number first turns the order around. One part gives one PDF, several come as a ZIP.",
    "“1-3, 4-6” makes two files of three pages. “5-3” makes one file with pages 5, 4 and 3.",
  ),
  "/pdf/split#every": topic(
    "Pages in each file",
    "How many pages go into every file.",
    "The last file takes what is left, so it can be shorter.",
    "A 12-page PDF with 5 pages in each file becomes 3 files: 5, 5 and 2 pages.",
  ),
  "/pdf/organize#pages": topic(
    "The order of the pages",
    "Every page as a tile, in the order it will have in the new file.",
    "Drag tiles to move them. Turn, repeat or delete the ones you selected. The new order is kept in this page's link; the file isn't.",
    "To put the last page first, drag it to the start. To print a form twice, select it and repeat it.",
  ),
  "/pdf/rotate#angle": topic(
    "Turn",
    "Which way the pages turn: a quarter to the left, a quarter to the right, or half a turn.",
    "It is added to how the page stands now.",
    "If the top of the page points to the left, choose Right. If it is upside down, choose Over.",
  ),
  "/pdf/crop#top": margin(
    "top",
    "5% off the top of an A4 page trims 1.5 cm of its 29.7 cm.",
  ),
  "/pdf/crop#right": margin(
    "right",
    "10% off both sides of an A4 page leaves 16.8 cm of its 21 cm.",
  ),
  "/pdf/crop#bottom": margin(
    "bottom",
    "10% off the bottom of an A4 page trims 3 cm, enough to hide most page numbers.",
  ),
  "/pdf/crop#left": margin(
    "left",
    "10% off both sides of an A4 page leaves 16.8 cm of its 21 cm.",
  ),
  "/pdf/images-to-pdf#page": topic(
    "Page size",
    "The paper each picture is put on. A4 is normal in most countries, Letter in the US and Canada.",
    "“As picture” makes every page as large as its picture, with no paper size at all. Best for reading on a screen.",
    "With no margin, a 1200 × 800 photo gets a page of 31.8 × 21.2 cm.",
  ),
  "/pdf/images-to-pdf#orientation": topic(
    "Page direction",
    "Whether the paper stands upright or lies on its side.",
    "“Auto” decides for every picture: wide ones get a sideways page. The other two treat all pictures alike.",
    "Mix 3 tall and 2 wide photos on Auto, and you get 3 upright pages and 2 sideways ones.",
  ),
  "/pdf/images-to-pdf#margin": topic(
    "Margin",
    "The empty edge around each picture, in points. 72 points are one inch, 28 are about 1 cm.",
    "Higher leaves more white and makes the picture smaller. Most printers can't print right up to the edge.",
    "24 points leave 0.8 cm on every side.",
  ),
  "/pdf/images-to-pdf#fit": topic(
    "How the picture fits",
    "What to do when the picture and the paper have different shapes.",
    "“Show all of it” keeps the whole picture and leaves white beside it. “Fill the page” leaves no white and cuts off what sticks out.",
    "A 3000 × 2000 photo on an upright A4 page with the usual margin: filling the page cuts off 54% of its width.",
    "page-fit",
  ),
  "/pdf/n-up#perSheet": topic(
    "Pages on a sheet",
    "How many pages share one sheet. They go from left to right, then down.",
    "More saves paper and makes the text smaller. Beyond 4, ordinary text gets hard to read.",
    "10 pages at 4 on a sheet need 3 sheets. Each A4 page is shown at 47% of its size.",
    "sheet-order",
  ),
  "/pdf/n-up#page": topic(
    "Paper",
    "The paper you will print on. A4 is normal in most countries, Letter in the US and Canada.",
    "Choose what is in your printer. The wrong one gets cut off or shrunk when you print.",
    "A4 is 21 × 29.7 cm. Letter is 21.6 × 27.9 cm: a little wider and shorter.",
  ),
  "/pdf/n-up#gap": topic(
    "Space between",
    "The gap between the pages and around the edge of the sheet, in points. 28 points are about 1 cm.",
    "Higher leaves room to cut or write, and makes the pages smaller.",
    "12 points are 0.4 cm. With no gap, 4 A4 pages on A4 are shown at exactly half their size.",
  ),
  "/pdf/n-up#border": topic(
    "Line around each page",
    "A thin grey line around every page on the sheet.",
    "On, you see where one page ends and the next begins. Turn it off if the pages have their own frame.",
    "Slides with a white background run into each other without it.",
  ),
};
