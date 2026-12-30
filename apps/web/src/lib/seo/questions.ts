import { pdfQuestions } from "./pdf-questions";

export type Questions = readonly (readonly [
  question: string,
  answer: string,
])[];

/** What people ask before they use a tool. Limits and privacy come from its help and are added by the page. */
export const QUESTIONS: Record<string, Questions> = {
  ...pdfQuestions,
  "/image/compress": [
    [
      "How do I compress a photo to 50 KB?",
      "Choose “Exact size”, type 50 and drop the photo. It is made to fit under 50 KB, and scaled down a little only if it has to be.",
    ],
    [
      "Which format gives the smallest file?",
      "Usually WebP. If a form accepts only JPG, choose JPEG: it opens everywhere.",
    ],
  ],
  "/image/resize": [
    [
      "How do I keep the picture from being stretched?",
      "Type only the width or only the height. The other side follows, so the picture keeps its shape.",
    ],
    [
      "Can I make a picture larger?",
      "Yes, but it won't get more detail than it had. For a logo or a drawing, turn it into an SVG instead: that stays sharp at any size.",
    ],
  ],
  "/image/crop": [
    [
      "Can I crop a passport photo?",
      "Yes. Pick the passport shape and move the frame over the face. Check the size your office asks for, as it differs between countries.",
    ],
    [
      "Is my photo uploaded?",
      "No. Cropping happens in your browser, and the photo never leaves your device.",
    ],
  ],
  "/image/convert": [
    [
      "How do I turn an iPhone HEIC photo into JPG?",
      "Open this page in Safari, drop the photo and pick JPEG. Other browsers often can't open HEIC.",
    ],
    [
      "What happens to a transparent background?",
      "PNG and WebP keep it. JPG can't be see-through, so clear parts turn white.",
    ],
  ],
  "/image/rotate": [
    [
      "How do I flip a selfie that is mirrored?",
      "Drop the photo and tap the button that mirrors it from left to right, then download it.",
    ],
    [
      "Can I turn many photos at once?",
      "Yes, up to 30. All of them get the same turn and come back in one ZIP.",
    ],
  ],
  "/image/adjust": [
    [
      "How do I make a photo black and white?",
      "Drop it and tap the black and white look, or move the saturation all the way down.",
    ],
    [
      "Does it change my original?",
      "No. You download a new picture, and your own file stays as it was.",
    ],
  ],
  "/image/palette": [
    [
      "How do I find the hex code of a colour in a picture?",
      "Drop the picture and tap the spot. Its hex code is ready to copy.",
    ],
    [
      "How many colours can I get?",
      "You choose how many. A few give the mood of a picture, more bring out its small accents.",
    ],
  ],
  "/image/favicon": [
    [
      "Which favicon sizes does a website need?",
      "Small ones for browser tabs, one for iPhone home screens and larger ones for Android. The ZIP has them all, with the HTML to paste.",
    ],
    [
      "Where do I put the files?",
      "In the top folder of your site. Then paste the HTML into the head of your page.",
    ],
  ],
  "/image/placeholder": [
    [
      "What is a blur placeholder?",
      "A tiny, blurred version of a picture, small enough to sit in the page's own code. It shows at once while the real picture loads.",
    ],
    [
      "Does it make a page faster?",
      "The picture doesn't load sooner, but nobody looks at an empty box, and the page doesn't jump.",
    ],
  ],
  "/image/base64": [
    [
      "When should I use Base64 for a picture?",
      "For small icons, up to about 32 KB. A larger picture is better as its own file, because the text is about a third longer.",
    ],
    [
      "Can I use it in CSS?",
      "Yes. Choose the CSS form and paste it as a background. There is a form for HTML too.",
    ],
  ],
  "/svg/optimize": [
    [
      "Does optimizing change how an SVG looks?",
      "It shouldn't. It removes notes, hidden parts and needless decimals. Compare both sides, and keep more decimals if a curve looks off.",
    ],
    [
      "Why are SVGs from design apps so large?",
      "Apps such as Illustrator, Figma and Inkscape leave their own notes and very exact numbers in the file. A browser needs neither.",
    ],
  ],
  "/svg/to-image": [
    [
      "How do I make a large PNG from an SVG?",
      "Type the exact width you need, up to 8,192 pixels. An SVG is drawn anew at each size, so it stays sharp.",
    ],
    [
      "Does the PNG keep a transparent background?",
      "Yes, unless you pick a colour for it. JPG always gets one.",
    ],
  ],
  "/svg/trace": [
    [
      "Can I turn a PNG logo into an SVG?",
      "Yes, that is what it does best. Start from “Logo” and use the largest, cleanest file you have.",
    ],
    [
      "Can I still edit the text in the logo?",
      "No. Letters become shapes. You can change their colour and size, but not type over them.",
    ],
  ],
  "/svg/to-code": [
    [
      "How do I use an SVG in React?",
      "Paste the SVG, choose React and copy the component. Attributes are already written the way React wants them.",
    ],
    [
      "What is a CSS mask good for?",
      "It gives an icon the colour of the text around it, so it changes with a theme or on hover.",
    ],
  ],
  "/svg/recolor": [
    [
      "How do I make an SVG icon white?",
      "Drop the icon, choose to make it one colour, and pick white. Then download it or copy its code.",
    ],
    [
      "Can I change one colour only?",
      "Yes. Every colour of the drawing is listed. Tap one and choose another, and the rest stay.",
    ],
  ],
  "/svg/shapes": [
    [
      "May I use the shapes in my own work?",
      "Yes, for anything, also for paid work. You don't have to mention this site.",
    ],
    [
      "How do I get the same shape again?",
      "Bookmark the page. Every setting is part of its address.",
    ],
  ],
  "/qr/create": [
    [
      "Do these QR codes expire?",
      "No. What you type is inside the picture itself and doesn't pass through us, so it works for as long as the page or account behind it does.",
    ],
    [
      "How do I make a UPI QR code?",
      "Choose UPI and type your UPI ID and name. An amount is optional. Any UPI app can scan it, such as Google Pay, PhonePe or Paytm.",
    ],
    [
      "Can I put my logo in the middle?",
      "Yes. The page tells you whether the code still scans. Try it with your own phone before you print it.",
    ],
  ],
  "/qr/scan": [
    [
      "How do I scan a QR code from a screenshot?",
      "Drop the screenshot on the page. You see what the code says before anything is opened.",
    ],
    [
      "Is it safe to open a QR code?",
      "A code can lead anywhere. Read the address first, and don't type a password or a UPI PIN on a page you didn't expect.",
    ],
  ],
  "/links/utm": [
    [
      "What are UTM tags?",
      "Small labels at the end of a link that tell your statistics where a visitor came from, such as a newsletter or an Instagram post.",
    ],
    [
      "Do UTM tags change the page people see?",
      "No. They lead to the same page. Only your statistics read them.",
    ],
  ],
  "/links/clean": [
    [
      "What is fbclid in a link?",
      "A tag Facebook adds to follow who clicked. The page works without it, so you can take it out before you share the link.",
    ],
    [
      "Can cleaning break a link?",
      "Rarely. Only known trackers are removed, but open the clean link once before you send it.",
    ],
  ],
  "/draw": [
    [
      "Can several people draw at the same time?",
      "Yes. Press Share and send the “Draw together” link. Everyone sees the others' pointers and changes live, without an account.",
    ],
    [
      "Does the whiteboard work offline?",
      "Yes, once you have opened it. Drawings stay in your browser, and changes to a shared one are sent when you are back online.",
    ],
    [
      "Can I save a drawing as a picture or PDF?",
      "Yes, as PNG, SVG or PDF, from the menu.",
    ],
  ],
};
