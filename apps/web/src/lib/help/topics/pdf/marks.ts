import type { Topic } from "../../types";
import { topic } from "../../write";

/** What is written on the pages: watermarks and page numbers. */
export const marksFields: Record<string, Topic> = {
  "/pdf/watermark#text": topic(
    "Words",
    "What is written across the pages, up to 80 characters.",
    "It is real text, sharp at any zoom. Only Latin letters, numbers and common signs work.",
    "“Copy for Asha, 12 March” tells you later whose copy got passed on.",
  ),
  "/pdf/watermark#layout": topic(
    "Place",
    "Once in the middle of the page, or repeated all over it.",
    "“All over” is harder to crop out, and harder to read through.",
    "Use Once for DRAFT on a report. Use All over for a scan of an ID you send to someone.",
  ),
  "/pdf/watermark#size": topic(
    "Size of the words",
    "How large the letters are, in points, as in a word processor.",
    "Higher is larger. Words that are too long for the page run over its edge.",
    "At 56 points a capital letter is 1.4 cm tall.",
  ),
  "/pdf/watermark#angle": topic(
    "Angle",
    "How far the words are turned. 0° is level.",
    "Below 0 they climb to the right. Above 0 they fall to the right.",
    "−35° runs from the bottom left to the top right, as most stamps do. 90° reads from top to bottom.",
  ),
  "/pdf/watermark#opacity": topic(
    "Strength",
    "How solid the words are. At 100% they cover what is under them.",
    "Lower lets the page show through. Too low, and it disappears in print.",
    "18% can be seen and still lets you read the text. Try 30% for a scan with a grey background.",
  ),
  "/pdf/watermark#color": topic(
    "Colour of the words",
    "The ink of the watermark.",
    "Strong colours need less strength to be seen. On a black and white printer every colour turns grey.",
    "Red at 18% looks pink on white paper.",
  ),
  "/pdf/page-numbers#position": topic(
    "Place of the number",
    "One of six places: left, middle or right, at the top or the bottom.",
    "Every page gets its number in the same place, also when some pages are sideways.",
    "Bottom middle suits a letter. Top right is easy to find in a printed stack.",
    "page-corners",
  ),
  "/pdf/page-numbers#format": topic(
    "How it is written",
    "Only the number, the number with the last one, or with the word Page.",
    "“1 of 9” shows readers when a page is missing. The second number is the last number printed, not the count of pages.",
    "8 pages starting at 1 end with “8 of 8”. Starting at 5 they end with “12 of 12”.",
  ),
  "/pdf/page-numbers#start": topic(
    "First number",
    "The number on the first page that gets one.",
    "The pages after it count on from there. Pages you didn't choose are skipped and don't count.",
    "For a report with a 2-page cover, choose pages “3-” and first number 1. Page 3 of the file then says 1.",
  ),
  "/pdf/page-numbers#size": topic(
    "Size of the number",
    "How large the number is, in points, as in a word processor.",
    "Match it to the text on the page, or go a little smaller.",
    "Most letters use 11 or 12 points. 9 looks quiet, 18 stands out.",
  ),
  "/pdf/page-numbers#margin": topic(
    "Distance from the edge",
    "The gap between the number and the edge of the page, in points.",
    "Higher moves the number inwards. Under 14 points many printers cut it off.",
    "28 points are 1 cm.",
  ),
  "/pdf/page-numbers#color": topic(
    "Colour of the number",
    "The ink of the number.",
    "Dark grey is easy to read and doesn't draw attention. Pages with a dark background need a light colour.",
    "On slides with a black background, choose white.",
  ),
};
