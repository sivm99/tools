import type { HelpTexts } from "../types";
import { tool, topic } from "../write";

export default {
  tools: {
    "/draw": tool(
      "Draw",
      "A page without edges for shapes, handwriting, notes and connected trees, such as an org chart or a mind map. Draw alone or with others.",
      [
        "Pick a tool from the bar and press or drag on the page. Or start from a ready tree and change the words.",
        "To grow a tree, select a block and press a + beside it. Drag a block onto another one to hang it there.",
        "Press Share for a link, or save a picture or PDF from the menu.",
      ],
      "A drawing can hold 1.5 MB, which is thousands of things. Clearing the browser's data removes drawings you have not shared.",
      "A drawing stays in this browser until you press Share. Then it is stored on our server, and removed when nobody has opened it for a year. A PDF is made from a picture of the drawing, which our server deletes as soon as the job ends.",
    ),
  },
  fields: {
    "/draw#page": topic(
      "Moving around",
      "The page has no edges, so there is always room for more.",
      "Drag an empty place to move around. Pinch, or hold Ctrl or ⌘ and scroll, to zoom. The last button here shows everything at once. Drag a block to move it with everything below it: on a phone, hold it first.",
      "Drop Ravi on the left part of Asha's block, and Ravi hangs on Asha's left with everyone below him.",
    ),
    "/draw#tools": topic(
      "Drawing tools",
      "Pen, marker, eraser, shapes, arrow, text, heading and sticky note.",
      "Press the page to write, drag on it to draw a shape. The eraser removes what you drag over, and a block goes with everything below it. To pick many things, hold Shift and drag around them, or on a phone hold an empty place and drag.",
      "Drag a box around three sticky notes, select the box and give it a light fill: the notes now read as one group.",
    ),
    "/draw#add": topic(
      "Adding blocks",
      "A block holds a name, a person also has a role, an email and a phone, and a note holds longer text.",
      "Drag one onto the page. Near another block a line reaches out to it: hold it to the left, to the right or below, and let go to join. Far from every block it stands on its own. Pressing instead of dragging adds it under the selected block.",
      "Drag Person to the lower left of Asha and let go when the line appears. The new person now hangs on her left.",
    ),
    "/draw#templates": topic(
      "Trees to start from",
      "An org chart, a decision tree, a family tree and a mind map, with example words in them.",
      "One press puts the tree in a free place on the page. It is made of ordinary blocks, so you can rename, move or remove each of them.",
      "Press Org chart, then double-click the top block and type the name of your team lead.",
    ),
    "/draw#title": topic(
      "Name of the drawing",
      "A title for the whole page.",
      "People see it when they open your link, you find the drawing by it in the menu, and saved files are called after it.",
      "“Office move” saves as Office move.png.",
    ),
    "/draw#mine": topic(
      "My drawings",
      "Every drawing you made in this browser. The one with the two people is drawn together with others.",
      "They are kept on this device only and also open without internet. Clearing the browser's data removes them, but links you shared keep working.",
      "Keep one drawing for each project, and switch between them here.",
    ),
    "/draw#export": topic(
      "Saving as a file",
      "PNG is a picture, SVG stays sharp at every size, PDF is for printing and sending.",
      "The whole drawing is saved, not only what is on the screen, always in its light colours. PNG and SVG work without internet, PDF needs it. A see-through background suits slides that have their own colour. A PDF is always white.",
      "A drawing 1,000 wide becomes a PNG 2,160 pixels wide: twice its size, with an edge of 40 on each side.",
    ),
    "/draw#share": topic(
      "Sharing a drawing",
      "Two links. “Draw together” lets people change the drawing with you, live. “Only to look at” shows it to them.",
      "Anyone with the first link can change the drawing, so send it only to people you trust. Someone who can only look can make a copy of their own. If you draw alone and change something later, press Update the link: the link stays the same and shows the new version.",
      "Prepare the event with a friend over the first link, then send the second one to all the guests.",
    ),
    "/draw#together": topic(
      "Drawing together",
      "Everyone on this drawing right now. You see each person's pointer, what they selected and what they are drawing.",
      "Changes reach everyone straight away and are saved by themselves. If two people change the same thing, the later change stays. Undo only takes back your own. Without internet you can go on: it is sent once you're back, even after a reload.",
      "Press Ravi's name to follow his screen, and move the page to stop.",
    ),
    "/draw#kind": topic(
      "What a block is",
      "A plain block, a person or a note.",
      "It changes how the block looks and what you can fill in. What you already wrote is kept if you change back.",
      "Change a block called Asha to Person, and it gets a round badge with an A and room for her role.",
    ),
    "/draw#name": topic(
      "Name",
      "The big words on the block.",
      "Up to 80 letters. A long name takes two lines on the block, and the rest shows here. You can also double-click the block and type on it.",
      "“Kitchen”, or “Ask for a second quote?”.",
    ),
    "/draw#role": topic(
      "Role",
      "What this person does.",
      "It stands under the name in smaller letters.",
      "“Designer”, or “Grandmother” in a family tree.",
    ),
    "/draw#contact": topic(
      "Email and phone",
      "How to reach this person.",
      "Both are written on the block. Everyone who has the link can read them, so add only what is needed.",
      "The phone number of whoever opens the office in the morning.",
    ),
    "/draw#note": topic(
      "Note",
      "Anything else about this block, up to 500 letters.",
      "The block shows the first lines. Selecting it shows the whole note.",
      "“Away in July, ask Ravi instead.”",
    ),
    "/draw#side": topic(
      "Side",
      "Where the block hangs from the one above it.",
      "Changing it moves the block with everything below it, and the others make room.",
      "Ravi hangs on Asha's left. Choose Right, and he moves across with his whole branch.",
    ),
    "/draw#lines": topic(
      "Lines of a tree",
      "How the lines between the blocks run: curved, with square corners, or straight.",
      "It changes the whole tree this block belongs to. Other trees on the page keep their own.",
      "Square for an org chart, curved for a mind map.",
    ),
    "/draw#flow": topic(
      "Where a tree grows",
      "Down puts each step below the one before. Sideways puts it beside.",
      "The whole tree is laid out again. Sideways, branches leave the first block to its left and right, which suits long lists.",
      "A block with 12 below it is very wide when it grows down. Sideways it becomes a list you can read on a phone.",
    ),
    "/draw#words": topic(
      "Words",
      "What a heading, a text or a shape says.",
      "Double-click a shape to type straight on it. Press Escape or somewhere else when you are done.",
      "“To do this week” on a box around your notes.",
    ),
    "/draw#color": topic(
      "Colour",
      "The colour of a line, a shape, its words, or a block.",
      "With something selected, it changes that. The next thing you draw gets it too. A block goes back to its usual colour with the first button.",
      "What is done in green and what is late in red.",
    ),
    "/draw#fill": topic(
      "Fill",
      "What is inside a shape: nothing, a light tint, or the full colour.",
      "Without a fill you can press what lies behind the shape. Words on a full colour change to stay readable.",
      "A light green box behind the blocks that are finished.",
    ),
    "/draw#line": topic(
      "Line",
      "A plain, a dashed or a dotted line.",
      "It changes only how the line or the edge of a shape looks.",
      "A dashed arrow for a step that may not happen.",
    ),
    "/draw#size": topic(
      "Size",
      "How big the words are and how thick the lines are.",
      "S and M suit text, L and XL suit headings. To make a shape itself bigger, drag one of its corners.",
      "XL for the title of the page, L above each group.",
    ),
    "/draw#font": topic(
      "Font",
      "How the letters look: plain, handwriting, book or code.",
      "With words selected, it changes those. What you write next gets it too. Languages these fonts don't have, such as Hindi, use your device's own letters.",
      "Handwriting for ideas on sticky notes, plain for the title above them.",
    ),
    "/draw#align": topic(
      "Alignment",
      "To the left, in the middle or to the right.",
      "In a shape it moves the words to that side. In a text of several lines it lines them up on that side.",
      "A list in a box on the left, the name of a circle in its middle.",
    ),
    "/draw#canvas": topic(
      "Canvas",
      "What is behind the drawing: dots, a grid, lines like in a notebook, or nothing.",
      "Canvas, page colour and theme are only for your own screen. Others keep theirs, and saved files don't have them.",
      "A grid to line up a floor plan, lines to write by hand.",
    ),
    "/draw#glow": topic(
      "Glow at the pointer",
      "The dots around your pointer light up and move aside.",
      "Off, the page stays still. It counts for the whole site, and you can also turn it off from the search.",
      "Turn it off when you present your screen to others.",
    ),
    "/draw#box": topic(
      "Width and height",
      "How big the shape is on the page, from 24 up.",
      "The same as dragging its corners, but exact. A block is 200 wide.",
      "A box 500 wide has room for two blocks side by side.",
    ),
  },
} satisfies HelpTexts;
