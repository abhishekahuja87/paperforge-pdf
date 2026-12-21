import type { Guide } from './guides';

/**
 * Guides for the document, photo, shop and group tools added in November 2026. They sit in their own file so
 * src/content/guides.ts stays small; GUIDES in that file includes them. Every claim about a MyDailyUtils tool
 * must match what the tool really does, so read the tool before editing a guide.
 */
export const TOOL_GUIDES: Guide[] = [
  {
    slug: "how-to-sign-a-pdf-on-your-phone",
    title: "How to sign a PDF on your phone without printing it",
    description: "Draw or type your signature, place it on the right page of a PDF and download the signed file, all in your browser.",
    tools: ["sign-pdf", "signature-maker", "unlock-pdf"],
    sections: [
      { heading: "When this helps", paragraphs: [
        "Rent agreements, school forms, work letters and bank forms often arrive as a PDF with a line for your signature. Printing, signing and scanning takes time. Placing a picture of your signature on the PDF takes a minute.",
        "A picture of your signature is not a certified digital signature. Use it where the person or office asking accepts a plain signed copy, and check with them if you are not sure.",
      ] },
      { heading: "Steps", paragraphs: [
        "Open Sign PDF and choose the file. Draw your signature with a finger or mouse, or type your name for a script-style signature. Tap the page where it should go, use the size slider, and choose whether it goes on this page, the last page or every page. Then download the signed PDF.",
        "You can also upload a photo of a signature you wrote on paper. Turn on the see-through option so the white paper does not show as a white box on the page.",
      ] },
      { heading: "Making a signature you can reuse", paragraphs: [
        "The Signature Maker saves your signature as a PNG with a see-through background, which you can use in documents and forms. Draw it slowly with a steady hand, and use Undo until it looks right. The picture is trimmed to the ink, so it sits neatly on a line.",
      ] },
      { heading: "If the file will not open", paragraphs: [
        "A PDF with a password cannot be signed until it is unlocked. Use Unlock PDF first, with the password you were given, then sign the unlocked copy. There is no size limit set by the tool, but a very large file may be slow on a phone, so use Compress PDF first if it struggles.",
      ] },
      { heading: "Privacy", paragraphs: [
        "The PDF and your signature stay in your browser. Nothing is uploaded to MyDailyUtils. Check the downloaded file on every page before you send it.",
      ] },
    ],
  },
  {
    slug: "how-to-fill-a-pdf-form-without-printing",
    title: "How to fill in a PDF form without printing it",
    description: "Type text, dates, ticks and crosses onto any PDF, scanned forms included, then download the filled copy.",
    tools: ["fill-pdf", "sign-pdf", "compress-pdf"],
    sections: [
      { heading: "Why typing on the page works", paragraphs: [
        "Some forms have fillable boxes inside the file, and many are plain PDFs or scans of paper. Fill PDF fills the form's own boxes when there are some, and also puts your text straight on the page wherever you tap, so it works for any PDF, including a photo of a form turned into a PDF.",
      ] },
      { heading: "Steps", paragraphs: [
        "Open Fill PDF and choose the file. If it has fillable fields they are listed first: type into them, tick boxes and choose from lists, and keep Lock the filled fields on so every viewer shows your answers. Then, for anything else, pick Text, Tick or Cross. For text, type it and set the size and colour, then tap the page where it should go. Tap Today's date to fill in the date quickly. Drag anything you placed to move it, or remove it from the list. Download the filled PDF.",
      ] },
      { heading: "Getting the placing right", paragraphs: [
        "Take your time with the first item. Zoom your screen so the lines are easy to see, and keep the size close to the printed text on the form, usually 10 to 12 points. Check each page of the downloaded file in your phone's viewer, because the preview on screen is only a guide.",
      ] },
      { heading: "What it does not do", paragraphs: [
        "Only letters, digits and standard keyboard symbols are supported, in the form fields and on the page, so write Rs. instead of the rupee sign, and Hindi or other scripts cannot be added yet. It is not a signature. To add one, run the filled file through Sign PDF.",
      ] },
      { heading: "Privacy", paragraphs: [
        "Your PDF stays in your browser and is never uploaded to MyDailyUtils.",
      ] },
    ],
  },
  {
    slug: "how-to-scan-documents-to-pdf-with-your-phone",
    title: "How to scan documents to a clean PDF with your phone",
    description: "Photograph pages, clean up shadows, trim and reorder them, and save one PDF without installing a scanner app.",
    tools: ["document-scanner", "compress-pdf", "merge-pdf"],
    sections: [
      { heading: "Take better photos first", paragraphs: [
        "Put the page flat on a plain, darker surface in good light, and hold the phone straight above it so the edges are square. Avoid your own shadow on the page. A clear photo gives a clean scan, and no tool can fully rescue a blurry one.",
      ] },
      { heading: "Steps", paragraphs: [
        "Open the Document Scanner. On a phone, tap Take a photo for each page, or choose pictures you already have. Pick Clean colour, Clean gray or Black and white, trim the edges, turn pages that are sideways, use Earlier and Later to put pages in the right order, and remove any you do not want. Then save the PDF.",
        "Choose A4 pages for documents you may print, or Same size as the picture if you want the pages to keep the shape of the photos.",
      ] },
      { heading: "Which clean-up to choose", paragraphs: [
        "Black and white usually gives the smallest file and the clearest text for printed pages. Clean gray keeps more shading, and Clean colour suits IDs and anything where colour matters. Try each on one page and compare.",
      ] },
      { heading: "Making the file small enough", paragraphs: [
        "Many portals limit uploads to a few megabytes. If your scan is larger, run it through Compress PDF. To join separate scans into one file, use Merge PDF.",
      ] },
      { heading: "Privacy", paragraphs: [
        "The photos stay on your phone. The scan is made in your browser and nothing is uploaded to MyDailyUtils.",
      ] },
    ],
  },
  {
    slug: "how-to-make-passport-size-photos-at-home",
    title: "How to make passport size photos at home and print them",
    description: "Crop a photo to passport size, lay several copies on a 4x6, 5x7 or A4 sheet and print them yourself.",
    tools: ["passport-photo-sheet-maker", "image-resizer", "photo-name-date-strip"],
    sections: [
      { heading: "Start with the right photo", paragraphs: [
        "Use a plain light background, even light on the face and a straight-on pose with the head centred. Ask someone to take the photo from about arm's length or more so the face is not stretched. The tool crops and lays out the photo; it does not change the background, so the photo must already be plain.",
      ] },
      { heading: "Steps", paragraphs: [
        "Open the Passport Photo Sheet Maker, choose the photo or take one, and set the size: 35 by 45 mm, 2 by 2 inch, or a custom size. Use the zoom and move controls to place the face as your form asks. Choose a sheet of 4 by 6 inch, 5 by 7 inch or A4, and download the PDF.",
      ] },
      { heading: "Printing at the right size", paragraphs: [
        "Print the PDF at 100 percent, also called actual size, with no fit-to-page option. After printing, measure one photo with a ruler to confirm the size, then cut along the lines.",
      ] },
      { heading: "For online forms instead", paragraphs: [
        "If the form wants a digital photo, use the Image Resizer with the size and KB limit written on the form. If it also wants a name and date under the photo, the Photo Name and Date Strip adds that and keeps the file under your limit.",
        "Photo rules differ between passports, visas and exams and change over time. Check your own requirement before you print many copies.",
      ] },
    ],
  },
  {
    slug: "how-to-add-a-name-and-date-to-a-photo-for-forms",
    title: "How to add a name and date strip to a photo for exam and application forms",
    description: "Put your name and the date under a photo and save a JPG under the size limit, without an editing app.",
    tools: ["photo-name-date-strip", "image-resizer", "image-compressor"],
    sections: [
      { heading: "Why some forms ask for it", paragraphs: [
        "Some exams and applications ask for a photo with your name and the date written below it, so the picture can be matched to you. Writing a board by hand and photographing it is slow and often unclear.",
      ] },
      { heading: "Steps", paragraphs: [
        "Open the Photo Name and Date Strip and choose your photo, or tap Take a photo on a phone. Type your name and the date in the format your form shows. Pick a white, yellow or black strip, place it below or above the photo, and set its height.",
        "Set the width in pixels and, if the form has a limit, the size in KB. The tool saves the photo at a high quality first and lowers the quality, then the size, until the file fits. Check the preview and download the JPG.",
      ] },
      { heading: "Check before you upload", paragraphs: [
        "The strip is added outside the photo, so the face is not covered or cropped. Confirm the text is readable at the size you chose, and that the file is under the limit. Forms differ in strip size, colour, wording and date format, so follow the instructions on yours.",
      ] },
      { heading: "If you only need a smaller photo", paragraphs: [
        "Use the Image Resizer to reach an exact pixel size and KB limit, or the Image Compressor to just make a picture smaller.",
      ] },
    ],
  },
  {
    slug: "how-to-make-a-whatsapp-link-and-qr-code",
    title: "How to make a WhatsApp chat link and QR code for your business",
    description: "Turn your number and a ready-typed message into a wa.me link and a QR code customers can scan.",
    tools: ["whatsapp-link-generator", "qr-code-generator"],
    sections: [
      { heading: "What a chat link does", paragraphs: [
        "A link that starts with wa.me followed by a phone number opens a WhatsApp chat with that number. You can add a first message, so the customer only has to press send. It saves them from saving your number and typing the first line.",
      ] },
      { heading: "Steps", paragraphs: [
        "Open the WhatsApp Link Generator, choose the country code, and type the number without the code. Optionally type the first message, such as Hi, I would like to order. Copy the link, use Test the link to confirm it opens the chat, and download the QR code as a PNG.",
        "The tool removes spaces, dashes and a leading zero, and tells you if the number is too short or too long.",
      ] },
      { heading: "Where to use it", paragraphs: [
        "Put the link in an Instagram bio, a website button or a message. Print the QR code on a visiting card, a menu, a shop board or a bill so people can scan it from a short distance.",
      ] },
      { heading: "Keep in mind", paragraphs: [
        "Anyone with the link or QR code can start a chat with that number, so share it only where you want to be contacted, and consider using a business number. Test the QR code with your own phone before you print it.",
      ] },
    ],
  },
  {
    slug: "how-to-make-barcode-labels-for-your-shop",
    title: "How to make barcode labels for shelves, stock and files",
    description: "Make a Code 128 or EAN-13 barcode, download it, and print a sheet of labels on plain A4 paper.",
    tools: ["barcode-generator", "price-tag-maker", "stock-count-sheet-printable"],
    sections: [
      { heading: "Which type to use", paragraphs: [
        "Use Code 128 for your own stock codes, file numbers and any text that has letters. Use EAN-13 only for 13-digit retail numbers. Numbers for products sold in shops and online marketplaces are issued through GS1, so use EAN-style numbers of your own only for internal use.",
      ] },
      { heading: "Steps", paragraphs: [
        "Open the Barcode Generator, choose the type, and type the code. For EAN-13 you can enter 12 digits and the tool adds the check digit, or enter all 13 and it checks the last one. Set the bar height, choose whether the number is shown, and download the PNG.",
        "For many labels at once, type an item name or price, choose 12, 21 or 24 labels per A4 sheet and download the label sheet as a PDF.",
      ] },
      { heading: "Printing so it scans", paragraphs: [
        "Print at 100 percent size with black bars on a white background and keep blank space on both sides of the bars. Do not shrink the barcode to squeeze in more labels. Test one printed label with a scanner or a phone scanner app before you label everything.",
      ] },
      { heading: "Using the labels", paragraphs: [
        "Stick labels on shelves, boxes and files, and keep a list of what each code means. The Stock Count Sheet and Price Tag Maker help you record quantities and print price tags to go with them.",
      ] },
    ],
  },
  {
    slug: "how-to-make-a-upi-scan-and-pay-stand-for-your-shop",
    title: "How to make a printable UPI scan-and-pay stand for your shop counter",
    description: "Put your UPI QR code, shop name and logo on a printable stand, then check it with a real UPI app before you display it.",
    tools: ["upi-payment-qr-stand-printable", "qr-code-generator", "wifi-password-sign-printable"],
    sections: [
      { heading: "What you need", paragraphs: [
        "Your UPI ID, which looks like name@bank, and the name you want customers to see. You can also set a fixed amount, change the line under the code and choose a colour theme and font so the stand matches your shop.",
      ] },
      { heading: "Steps", paragraphs: [
        "Open the UPI Payment QR Stand and type your UPI ID and shop name. Add an amount only if every customer pays the same, and choose whether the UPI ID prints under the code. The tool tells you if the ID does not look right. Download the PDF, print it at 100 percent on A4, then fold or frame it.",
      ] },
      { heading: "Test before you display it", paragraphs: [
        "Scan the printed stand with a real UPI app and check that the name and the receiving ID shown are yours before any customer pays. Do this after printing, not only on screen, so you know the print is sharp enough.",
      ] },
      { heading: "Keep it safe", paragraphs: [
        "Display the stand where you can see it and check it often, so nobody places another QR code over yours. Use the QR code generator for other codes, and the Wi-Fi Password Sign for a matching guest Wi-Fi board. The stand is a printable template for your own use.",
      ] },
    ],
  },
  {
    slug: "how-to-run-a-secret-santa-draw-on-one-phone",
    title: "How to run a Secret Santa draw on one phone",
    description: "Draw names fairly, avoid pairs that should not match, and pass the phone around so each person sees only their own match.",
    tools: ["secret-santa-generator", "random-name-picker", "random-team-generator"],
    sections: [
      { heading: "How it works", paragraphs: [
        "Add everyone's name, one per line. The draw makes sure nobody gets themselves, and you can list pairs who should not draw each other, such as a couple who would exchange gifts anyway. If the rules leave no possible draw, the tool tells you.",
      ] },
      { heading: "Steps", paragraphs: [
        "Open the Secret Santa Generator, type the names, add any banned pairs, and optionally an event name and a gift budget. Start the draw, then pass the phone around. Each person taps their own name, reads who they are buying for, and hides the screen before passing it on.",
      ] },
      { heading: "Keeping it a secret", paragraphs: [
        "Each name opens once, so a person cannot peek twice by accident. The result is not saved or sent, so nobody, including you, can look it up later unless you choose to view it as the organiser.",
      ] },
      { heading: "Other draws", paragraphs: [
        "For a simple lucky draw, use the Random Name Picker. To split a group into fair teams or shuffle a speaking order, use the Random Team Generator.",
      ] },
    ],
  },
  {
    slug: "how-to-make-fair-random-teams-and-draws",
    title: "How to make fair random teams, pick a winner and shuffle an order",
    description: "Split a class or group into teams, pick one or several winners without repeats, or shuffle names into a numbered order.",
    tools: ["random-team-generator", "random-name-picker", "secret-santa-generator"],
    sections: [
      { heading: "Why random helps", paragraphs: [
        "Picking by hand invites arguments about who was favoured. A visible random pick is quick and easy for everyone to accept. These tools use your browser's secure random numbers, so every name has the same chance.",
      ] },
      { heading: "Making teams", paragraphs: [
        "Open the Random Team Generator, paste the names and choose either the number of teams or the number of people per team. Press Make teams. Team sizes never differ by more than one, so seven people in three teams give 3, 2 and 2. Press the button again for a new split, and copy the result to share it.",
      ] },
      { heading: "Shuffling an order", paragraphs: [
        "Choose A shuffled order to get a numbered list for presentation turns, queue order or seats.",
      ] },
      { heading: "Picking winners", paragraphs: [
        "In the Random Name Picker, paste the names, set how many to pick, and press Pick now. Keep Do not pick the same name twice on if everyone should get one turn. Press Start over to use the full list again. For a public draw, show the screen while you pick.",
      ] },
    ],
  },
  {
    slug: "how-to-print-certificates-name-tags-and-id-cards",
    title: "How to print certificates, name tags and ID cards on plain A4 paper",
    description: "Choose a colour theme and font, add your logo, and print certificates, name tag sheets and ID cards at home or in a nearby shop.",
    tools: ["certificate-of-achievement-printable", "name-tag-sticker-sheet-printable", "id-card-maker-printable"],
    sections: [
      { heading: "Pick the sheet", paragraphs: [
        "There are separate pages for achievement, participation, appreciation, course completion, sports and attendance certificates, for name tag and sticker sheets, and for ID cards with a box for a passport photo. Pick the one that matches what you need, and the wording and layout are ready.",
      ] },
      { heading: "Make it yours", paragraphs: [
        "Type the name and details, then choose a colour theme and a font. Add your school, club or shop logo in the logo box; tick Remember if you want your name and logo to come back next time on the same device. Name tag sheets accept a pasted list, so a whole class fits on a few pages.",
      ] },
      { heading: "Printing well", paragraphs: [
        "Download the PDF and print at 100 percent, also called actual size. Use thicker paper or card for certificates. For ID cards, stick a passport photo in the photo box, cut along the lines and laminate if you can. Certificates and ID cards made here are templates, not official documents. Do a test print of one page first to check the colours and the margins.",
      ] },
      { heading: "Privacy", paragraphs: [
        "Names and logos are used only in your browser to draw the PDF. They are not uploaded to MyDailyUtils.",
      ] },
    ],
  },
  {
    slug: "how-to-hide-details-in-a-pdf-before-sharing",
    title: "How to hide names and numbers in a PDF before you share it",
    description: "Black out account numbers, ID numbers, names and addresses in a PDF so the covered text is really removed, not just hidden behind a box.",
    tools: ["redact-pdf", "compress-pdf", "sanitize-pdf"],
    sections: [
      { heading: "Why a black box is not always enough", paragraphs: [
        "Bank statements, rent agreements, ID copies and bills often have details you do not want to send on: an account number, an ID number, a phone number or a full address. A black rectangle drawn in an ordinary PDF editor is only a shape on top of the page, and the text underneath can still be selected, copied and searched.",
        "Redact PDF rebuilds every page that has a black box as a picture with the box painted in, so the covered words are no longer in the file.",
      ] },
      { heading: "Steps", paragraphs: [
        "Open Redact PDF and choose your file. Type a word or number in the find box and tap Find and cover to black it out on every page, or draw boxes with your finger. Choose Scroll when you want to move the page instead of drawing.",
        "Go through every page. A name or address that runs over two lines needs a box drawn by hand, and a scanned page has no text to search, so draw those boxes too. Remove any box you do not want, then download.",
      ] },
      { heading: "Check before you send", paragraphs: [
        "Open the downloaded file and try to select the text under a box. If nothing can be selected, it is gone. Keep your original for yourself and send only the redacted copy.",
        "Pages without a box stay as normal text by default. The redacted file can be larger, so use Compress PDF if you need a smaller one. Sanitize PDF removes hidden file details such as the author name from other documents.",
      ] },
      { heading: "Privacy", paragraphs: [
        "The PDF is read and rebuilt in your browser. Nothing is uploaded to MyDailyUtils. Rules for official filings differ, so check what the office you are sending it to asks for.",
      ] },
    ],
  },
  {
    slug: "how-to-compare-two-versions-of-a-document",
    title: "How to see what changed between two versions of a document",
    description: "Paste two texts or open two PDFs and see what was added and removed, by line or by word, so a changed clause or number does not slip past you.",
    tools: ["compare-pdf-and-text", "extract-text", "digitize-documents"],
    sections: [
      { heading: "When this helps", paragraphs: [
        "A landlord sends a new agreement, a shop sends a revised quote, or a colleague sends back your draft with changes. Reading two long versions one after the other makes it easy to miss a changed date, amount or clause.",
        "Compare PDF and Text marks the removed parts in red with a line through them and the new parts in green, so you can look only at what moved.",
      ] },
      { heading: "Steps", paragraphs: [
        "Open the tool and choose Pasted text or Two PDF files. Add the old version first and the new version second. Pick Whole lines for agreements and lists, or Word by word to find one changed number inside a paragraph.",
        "Turn on Show only the changed lines to hide everything that stayed the same.",
      ] },
      { heading: "What it cannot see", paragraphs: [
        "It compares the words, not the layout, fonts or pictures. A scanned PDF is a picture, so turn it into text first with Scan to Searchable PDF (OCR), or use Extract Text if the PDF already has text. Very long, very different documents may be too large to compare on a phone, so compare a few pages at a time.",
      ] },
      { heading: "Privacy", paragraphs: [
        "Your text and files stay in your browser. Nothing is uploaded to MyDailyUtils.",
      ] },
    ],
  },
  {
    slug: "how-to-remove-location-from-a-photo",
    title: "How to see and remove the location hidden in your photos",
    description: "Check what a photo reveals, such as the place, the phone and the time, and save a clean copy before you send or post it.",
    tools: ["remove-photo-location", "image-resizer", "screenshot-redactor"],
    sections: [
      { heading: "What a photo can give away", paragraphs: [
        "Photos from phones often carry hidden details inside the file: where you took the picture, the phone model, the date and time, and sometimes the app that edited it. If you send the original file, a stranger can read them. A photo taken at home or outside your child's school can show where that is.",
        "Many apps remove these details when you post, but not all of them do, and not always when you send a file as a document or by email.",
      ] },
      { heading: "Steps", paragraphs: [
        "Open Remove Location and EXIF Data from Photos and choose one or more photos, or take one with your camera. Each photo lists what it carries. If a place is stored you can open it on a map to see how exact it is.",
        "Tap Download clean copy, or Clean all when you picked several, and share the clean file. Your original stays on your phone.",
      ] },
      { heading: "Good to know", paragraphs: [
        "The tool lists the details stored in JPG photos, which is what phones save. PNG and WebP pictures can still be cleaned. If the photo also shows a name, a car number or a letter in the picture itself, use the Screenshot Redactor to blur it, and the Image Resizer if a form needs a smaller file.",
      ] },
      { heading: "Privacy", paragraphs: [
        "Your photos are read and cleaned in your browser. Nothing is uploaded to MyDailyUtils. The map link opens Google Maps only if you tap it.",
      ] },
    ],
  },
  {
    slug: "how-to-scan-a-qr-code-safely",
    title: "How to scan a QR code safely and see what is inside first",
    description: "Read a QR code from a photo, screenshot or camera, check the website, UPI payee or Wi-Fi details, and only then decide to open or pay.",
    tools: ["qr-code-scanner", "qr-code-generator", "wifi-qr-code-generator"],
    sections: [
      { heading: "Why look before you act", paragraphs: [
        "A QR code is just a picture of some text, so a safe-looking code and a harmful one look the same. Many phone cameras open a link straight away. The QR Code Scanner shows what is inside first, in plain words, and does nothing until you choose.",
      ] },
      { heading: "Steps", paragraphs: [
        "Open the QR Code Scanner. For a code sent to you, save the picture or take a screenshot and tap Choose a photo or screenshot. For a code in front of you, tap Take photo, or Scan with live camera and allow camera access. Fill the frame with the code and hold steady.",
        "The result shows the kind of code and its details: for a web link the website name, for a UPI code the payee name and UPI ID, for a Wi-Fi code the network name and password.",
      ] },
      { heading: "What to check", paragraphs: [
        "For a link, read the website name and open it only if it is what you expect. For a payment code, make sure the name and UPI ID match the person or shop. A UPI PIN is only needed to send money, so if someone asks you to scan a code or enter your PIN to receive money, treat it as a warning sign. The tool never makes a payment.",
      ] },
      { heading: "If it will not read", paragraphs: [
        "Use a clearer or larger picture, remove glare, and fill the frame with the code. It reads one code at a time. If the live camera does not start, allow camera access in your browser settings or use a photo instead. To make your own codes, use the QR Code Generator or the Wi-Fi QR Code Generator.",
      ] },
      { heading: "Privacy", paragraphs: [
        "The picture and camera feed stay in your browser. Nothing is uploaded to MyDailyUtils. The page still loads advertising and other resources from the network.",
      ] },
    ],
  },
  {
    slug: "how-to-make-a-pdf-fillable-for-free",
    title: "How to make any PDF fillable for free, with no sign-up",
    description: "Add text boxes, tick boxes and drop-down lists to a PDF or a scanned form, then fill it in and save it, free and with no limit.",
    tools: ["make-pdf-fillable", "fill-pdf", "sign-pdf"],
    sections: [
      { heading: "Why make a PDF fillable", paragraphs: [
        "Many forms arrive as a flat PDF or a scan with blank lines and no way to type into them. Making the PDF fillable adds real form fields, so you or anyone you send it to can type, tick and choose on screen instead of printing and writing by hand.",
      ] },
      { heading: "Steps", paragraphs: [
        "Open Make PDF Fillable and choose the PDF. Pick Text box, Tick box or Drop-down list, then drag on the page where the field should go. For a tick box, tap the spot. Give each field its own name. For a drop-down, type the choices separated by commas. Turn on several lines for long answers. Download the fillable PDF.",
      ] },
      { heading: "Check it", paragraphs: [
        "Open the downloaded file in your PDF viewer or in the Fill PDF tool and type into every field. Different viewers draw fields slightly differently, and rotated pages are the most likely to need a second look, so test the file before you send it to others.",
      ] },
      { heading: "Limits", paragraphs: [
        "There is no limit set by the tool on pages or file size and no fee. If a PDF already has fields, Fill PDF lists them for you to fill in. A password-protected PDF must be unlocked first.",
      ] },
      { heading: "Privacy", paragraphs: [
        "Your files are handled in your browser. Nothing is uploaded to MyDailyUtils, and there is no sign-up, daily limit or watermark. Very large files are limited only by your device's memory. The page still loads advertising and other resources from the network.",
      ] },
    ],
  },
  {
    slug: "how-to-split-a-large-pdf-into-smaller-files",
    title: "How to split a large PDF into smaller files, by pages, blanks, bookmarks or size",
    description: "Cut one big PDF into parts every few pages, at blank separator pages, at bookmarks or under a file size, then download all parts in one ZIP.",
    tools: ["smart-split-pdf", "split-pdf", "compress-pdf"],
    sections: [
      { heading: "When this helps", paragraphs: [
        "A scanned batch of many documents, a long report with chapters, or a file too large for an email or a form upload are all easier to handle in parts.",
      ] },
      { heading: "Steps", paragraphs: [
        "Open Smart Split PDF and choose the file. Pick how to split: every N pages, at blank separator pages, at bookmarks, or by a largest file size. Press Show the parts and read the list of parts and their page ranges. When it looks right, download all parts together as one ZIP.",
      ] },
      { heading: "Which way to choose", paragraphs: [
        "Use blank pages when you scanned several documents with a blank sheet between them. Use bookmarks when the PDF has a table of contents. Use file size when a site or email limits attachments, such as 5 MB. A single page larger than your limit stays as its own part.",
      ] },
      { heading: "If the result is not right", paragraphs: [
        "Blank-page detection can miss a nearly blank page with a stamp or shadow, so check the list before downloading. For a few chosen pages only, the Split PDF tool is quicker. To make a part smaller, use Compress PDF.",
      ] },
      { heading: "Privacy", paragraphs: [
        "Your files are handled in your browser. Nothing is uploaded to MyDailyUtils, and there is no sign-up, daily limit or watermark. Very large files are limited only by your device's memory. The page still loads advertising and other resources from the network.",
      ] },
    ],
  },
  {
    slug: "how-to-resize-and-convert-many-photos-at-once",
    title: "How to resize, convert and watermark many photos at once",
    description: "Resize, convert and compress a whole batch of photos in one go, add a text watermark and download everything as one ZIP, free.",
    tools: ["bulk-image-tools", "image-resizer", "image-compressor"],
    sections: [
      { heading: "When this helps", paragraphs: [
        "Resizing photos one by one for a form, a shop listing or an album takes a long time. The Bulk Image Tools do the same change to every photo together.",
      ] },
      { heading: "Steps", paragraphs: [
        "Open Bulk Image Tools and choose as many photos as you like. Pick a format, a largest width or height, a quality, and optionally a text watermark and a name prefix. Press the button and wait while each photo is done. Download all results as one ZIP. The tool shows the total size before and after.",
      ] },
      { heading: "Choosing settings", paragraphs: [
        "JPG at a quality around 80 gives small files for most photos. PNG keeps sharp edges but is larger. WebP is small and works in current browsers. If you need one exact file size for a form, use the Image Compressor on a single photo.",
      ] },
      { heading: "Very large batches", paragraphs: [
        "There is no limit on the number of photos, but each is held in your device's memory while it is processed. If your phone slows down, do a few hundred at a time.",
      ] },
      { heading: "Privacy", paragraphs: [
        "Your files are handled in your browser. Nothing is uploaded to MyDailyUtils, and there is no sign-up, daily limit or watermark. Very large files are limited only by your device's memory. The page still loads advertising and other resources from the network.",
      ] },
    ],
  },
  {
    slug: "how-to-add-bates-numbers-and-page-stamps-to-pdfs",
    title: "How to add Bates numbers, headers and footers to many PDFs",
    description: "Stamp running numbers, file names and dates on every page of several PDFs, keeping one unbroken count from file to file, free.",
    tools: ["pdf-bates-numbering", "add-page-numbers", "merge-pdf"],
    sections: [
      { heading: "What Bates numbering is", paragraphs: [
        "Bates numbering gives every page in a set of documents its own running identifier, such as CASE-000123, so pages can be referred to exactly. It is also useful for exhibits, audit files and any bundle of PDFs that must be cited page by page.",
      ] },
      { heading: "Steps", paragraphs: [
        "Open Bates Numbering and add the PDFs in the order the numbers should run. Choose a prefix, a start number, how many digits and where the number goes. Turn on keep counting from one file to the next for one unbroken series. Optionally type header or footer text. {page}, {pages}, {file} and {date} are filled in for each page. Press the button. One file downloads as a PDF, several as a ZIP.",
      ] },
      { heading: "Check before you share", paragraphs: [
        "Open the result and look at the first and last page of each file. If the stamp overlaps text, move it to another corner. Keep your original files in case you need to redo the numbering.",
      ] },
      { heading: "Simple page numbers", paragraphs: [
        "For plain page numbers on one PDF, the Add Page Numbers tool is simpler.",
      ] },
      { heading: "Privacy", paragraphs: [
        "Your files are handled in your browser. Nothing is uploaded to MyDailyUtils, and there is no sign-up, daily limit or watermark. Very large files are limited only by your device's memory. The page still loads advertising and other resources from the network.",
      ] },
    ],
  },
  {
    slug: "how-to-resize-one-image-for-instagram-whatsapp-and-youtube",
    title: "How to resize one picture for Instagram, YouTube and other social sizes",
    description: "Turn one picture into square, portrait, story, banner, cover and thumbnail sizes together and download them as a ZIP, free.",
    tools: ["social-image-resizer", "image-resizer", "photo-grid-splitter"],
    sections: [
      { heading: "When this helps", paragraphs: [
        "Each place wants a different shape: a square post, a tall story, a wide thumbnail, a banner. Cropping by hand for each is slow.",
      ] },
      { heading: "Steps", paragraphs: [
        "Open Social Image Sizes and choose a picture. Tick the sizes you need, or type your own width and height. Choose Fill to crop the edges and cover the whole size, or Fit to keep the whole picture on a colour you choose. Move the crop sliders until the important part is in view. Download all sizes together as a ZIP.",
      ] },
      { heading: "Choosing Fill or Fit", paragraphs: [
        "Fill gives a full-bleed picture but cuts some of it off, so keep faces and text near the middle. Fit never cuts anything but adds bars of colour. Always check each preview before downloading.",
      ] },
      { heading: "Sizes change", paragraphs: [
        "Apps change their recommended sizes from time to time. The presets are common sizes, so check the size the app currently asks for and use a custom size when it differs.",
      ] },
      { heading: "Privacy", paragraphs: [
        "Your files are handled in your browser. Nothing is uploaded to MyDailyUtils, and there is no sign-up, daily limit or watermark. Very large files are limited only by your device's memory. The page still loads advertising and other resources from the network.",
      ] },
    ],
  },
  {
    slug: "how-to-make-a-gif-from-photos-with-no-watermark",
    title: "How to make an animated GIF from photos with no watermark",
    description: "Put pictures in order, set the timing and download an animated GIF with no watermark, no sign-up and no limit.",
    tools: ["gif-maker", "image-resizer", "image-compressor"],
    sections: [
      { heading: "When this helps", paragraphs: [
        "A short slideshow, a before and after, or a simple animation for a chat or a post is easy to share as a GIF.",
      ] },
      { heading: "Steps", paragraphs: [
        "Open GIF Maker and add the pictures. The first one sets the shape of the GIF. Use the arrows to reorder or remove pictures. Choose how long each stays on screen, the width, and whether it plays again and again. Press Make the GIF, watch the preview and download it.",
      ] },
      { heading: "Keeping the file small", paragraphs: [
        "GIFs get large quickly. Use a smaller width, fewer pictures or longer times per picture. GIF uses 256 colours, so photos can look slightly grainy; that is the format, not a fault.",
      ] },
      { heading: "Privacy", paragraphs: [
        "Your files are handled in your browser. Nothing is uploaded to MyDailyUtils, and there is no sign-up, daily limit or watermark. Very large files are limited only by your device's memory. The page still loads advertising and other resources from the network.",
      ] },
    ],
  },
  {
    slug: "how-to-extract-pages-from-a-pdf",
    title: "How to extract pages from a PDF, one page or a range",
    description: "Take one page, a few pages or a range out of a PDF and save them as a new file, in your browser.",
    tools: ["split-pdf", "delete-pdf-pages", "organize-pdf", "smart-split-pdf"],
    sections: [
      { heading: "When this helps", paragraphs: [
        "A form may want only page 3 of a certificate, a bank may want the last page of a statement, or you may want to send a few pages of a long report. Pulling those pages into their own file is quicker than sending the whole PDF.",
      ] },
      { heading: "Steps", paragraphs: [
        "Open Split PDF and choose the file. In Pages to Extract, type the pages you want. Use commas for single pages, such as 1, 4, 7, and a dash for a range, such as 2-5. You can mix them, for example 1-3, 5, 8. Press Extract Pages and save the new PDF.",
        "The original file is not changed. Check the new file before you send it.",
      ] },
      { heading: "Other ways to get the same result", paragraphs: [
        "If you only want to drop a few pages and keep the rest, Delete PDF Pages is quicker. To put pages in a new order or turn some of them, use Organize PDF. To cut a long file into many parts at once, such as every 10 pages, use Smart Split PDF, which gives all the parts in one ZIP.",
      ] },
      { heading: "If the result is not right", paragraphs: [
        "If the tool says the range is not valid, check that every page number is between 1 and the number of pages in your file. If the new file is still too big for a form, make it smaller with Compress PDF.",
      ] },
      { heading: "Privacy", paragraphs: [
        "Your file is handled in your browser. Nothing is uploaded to MyDailyUtils, and there is no sign-up or watermark.",
      ] },
    ],
  },
  {
    slug: "how-to-make-a-quotation-for-a-customer",
    title: "How to make a quotation for a customer and save it as a PDF",
    description: "Write a clean quotation with your details, the client, items, discount and tax, and save it as a PDF to send.",
    tools: ["quotation-generator", "gst-invoice-generator", "sign-pdf"],
    sections: [
      { heading: "What a quotation is", paragraphs: [
        "A quotation is an offer of a price for work or goods, usually sent before the customer agrees. It shows what you will do or supply, what it costs, how long the price stays open, and any terms. When the customer agrees, you send a bill or invoice.",
      ] },
      { heading: "Steps", paragraphs: [
        "Open the Quotation Generator. Fill in Your name or business and contact details, then the client name and details. Give the quotation a title, a number and a date, and set how many days it is valid for. Press Add an item for each line, with a description, quantity and price. Add a discount or a tax rate if you need them. The preview updates as you type.",
        "Add Notes and terms, such as what is included and what is not. You can ask for a deposit as a percentage, or split the price into payments. Then press Print or save as PDF.",
      ] },
      { heading: "What to put in the notes", paragraphs: [
        "Say what the price covers, how long it is valid, when you can start, and how you want to be paid. Short and clear terms avoid arguments later. Add anything the customer must provide, such as access or files.",
      ] },
      { heading: "After the customer says yes", paragraphs: [
        "For a bill with GST, use the GST Invoice Generator. If the customer wants a signed copy of the quotation, add your signature with Sign PDF.",
      ] },
      { heading: "Privacy", paragraphs: [
        "What you type stays in your browser. Nothing is uploaded to MyDailyUtils.",
      ] },
    ],
  },
  {
    slug: "how-to-make-a-visiting-card-and-print-it",
    title: "How to make a visiting card online and print it at home or a shop",
    description: "Pick a design, add your details and a QR code, then download a PNG, a PDF or an A4 sheet of ten cards.",
    tools: ["visiting-card-maker", "vcard-qr-code-generator", "qr-code-generator"],
    sections: [
      { heading: "When this helps", paragraphs: [
        "A simple card is useful for a shop, a freelance service, a school project or a first job search. You can make one in a few minutes and print it yourself or take the file to a print shop.",
      ] },
      { heading: "Steps", paragraphs: [
        "Open the Visiting Card Maker and pick a layout from the 17 styles. Type your name, role and contact details; a shop can add a line under the shop name, a second phone and a GSTIN. Then change the font, paper, colour and the size of each part. You can add a QR code that opens your website or saves your contact details to a phone. Check the preview, then choose a download: a PNG picture, a PDF with one card, or an A4 sheet with ten cards to print and cut.",
      ] },
      { heading: "Printing", paragraphs: [
        "For home printing, use the A4 sheet of ten cards, print at actual size and cut along the edges. For a print shop, take the PDF or the PNG and ask them for the paper and finish you like. Do a test print on plain paper first to check that the text is easy to read.",
      ] },
      { heading: "Choosing the QR code", paragraphs: [
        "A QR code that opens your website is good for a business. A code that saves your contact details is good for a networking event. Test the code with your own phone before you print many copies.",
      ] },
      { heading: "Privacy", paragraphs: [
        "Your details stay in your browser. Nothing is uploaded to MyDailyUtils.",
      ] },
    ],
  },
  {
    slug: "how-to-print-a-pdf-as-a-booklet",
    title: "How to print a PDF as a booklet: A5 from A4 paper, folded and stapled",
    description: "Put a PDF in booklet order, print it double-sided on A4 or Letter, then fold and staple it into a booklet. Free, with no sign-up.",
    tools: ["pdf-booklet-maker", "resize-pdf-page-size", "organize-pdf"],
    sections: [
      { heading: "Why a normal print does not work", paragraphs: [
        "A booklet is a stack of sheets folded in half, so the pages cannot be printed in their reading order. The first and last pages share a sheet, then the second and the second-to-last, and so on. Printing pages 1 and 2 side by side would give a booklet that reads in the wrong order once it is folded.",
      ] },
      { heading: "Steps", paragraphs: [
        "Open the Booklet Maker and choose your PDF. Pick the paper you will print on, such as A4 or Letter. Each sheet is printed landscape with two pages on a side, and folding it in half gives pages half that size, so A4 sheets make an A5 booklet and Letter sheets make a half-letter booklet.",
        "Look at the page list before you print. It shows which pages fall on the front and the back of every sheet, so a 16-page booklet starts with 16 and 1 on the first front and 2 and 15 on its back. Then tap Make booklet and Save PDF.",
      ] },
      { heading: "Printing it right", paragraphs: [
        "Choose double-sided printing and flip on the short edge. Print at 100% or Actual size, not Fit to page, so the pages are not shrunk a second time. Fold the whole stack in half and staple along the fold.",
        "If your printer prints one side only, choose One side only. The file puts all the fronts first and all the backs after them, and the tool gives the page ranges to print in two runs. Print one test sheet first; if the back comes out upside down, use the switches that appear and make the booklet again.",
      ] },
      { heading: "Page counts, thick booklets and a back cover", paragraphs: [
        "Each sheet holds four pages, so the count is rounded up to a multiple of 4 and blank pages are added at the end. The tool tells you how many pages to add or remove so that none is left blank. If your last page is a back cover, turn on Keep the last page as the back cover and the blanks go just before it.",
        "More than about 8 to 10 sheets folded together will not lie flat. For a thick booklet, choose Fold as sets of 4 to 8 sheets. Each set is folded on its own and the sets are stacked in order, which is how printed books are bound.",
      ] },
      { heading: "Privacy", paragraphs: [
        "The PDF is read and arranged in your browser and is never uploaded. There is no page limit or file size limit.",
      ] },
    ],
  },
  {
    slug: "how-to-fill-out-a-pdf-form-on-your-computer",
    title: "How to fill out a PDF form on your computer, even a scanned one",
    description: "Type into a PDF form, tick boxes, add today's date, or place text on a flat PDF or scan, then save the filled file. Free, with no sign-up.",
    tools: ["fill-pdf", "sign-pdf", "make-pdf-fillable"],
    sections: [
      { heading: "Two kinds of PDF form", paragraphs: [
        "A fillable PDF has boxes built into the file, so most PDF viewers let you type into them. A flat PDF or a scan has no boxes: the lines are only printed on the page, and most viewers cannot type on those at all. Fill PDF handles both.",
      ] },
      { heading: "Steps", paragraphs: [
        "Open Fill PDF and choose the form from your computer or phone. It opens in the page and is not uploaded. If the form has fields, they are listed: type into each one, tick the boxes and pick from the lists. If it is a flat PDF or a scan, pick Text, Tick or Cross and tap the page where the answer goes.",
        "Use the Today's date button to avoid typing the date. Zoom in for small boxes, and drag anything you placed if it needs to move. Keep Lock the filled fields on so every viewer shows your answers.",
      ] },
      { heading: "Before you send it", paragraphs: [
        "Download the filled PDF and open it once to check every page. If the form also needs a signature, use Sign PDF on the filled file.",
      ] },
      { heading: "If you send the same form often", paragraphs: [
        "Make it fillable once with Make PDF Fillable, so the people who fill it in get real boxes to type in. That is the opposite job: it builds a form, while Fill PDF fills one in.",
      ] },
      { heading: "Privacy", paragraphs: [
        "The form stays in your browser and the new PDF is made on your device. Nothing is uploaded to MyDailyUtils.",
      ] },
    ],
  },
];
