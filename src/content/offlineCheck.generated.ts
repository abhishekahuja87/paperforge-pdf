/**
 * Written by scripts/check-offline.mjs. Do not edit by hand: run `node scripts/check-offline.mjs`.
 */
export const OFFLINE_CHECK = {
  "checkedOn": "2026-12-29",
  "filesScanned": 1060,
  "localOnly": [
    {
      "file": "public/sw.js",
      "what": "Keeps this site's own files on the device so pages open again without a connection."
    },
    {
      "file": "src/components/common/SaveResult.tsx",
      "what": "Turns the file the tool just made on your device into a shareable file. The address is created in your browser."
    },
    {
      "file": "src/components/tools/documentStudio/ExportPanel.tsx",
      "what": "Turns the file the tool just made on your device into a shareable file. The address is created in your browser."
    },
    {
      "file": "src/components/tools/PdfToImages.tsx",
      "what": "Reads the picture the tool just made on your device (a data address) into a file."
    },
    {
      "file": "src/lib/paper/outlineFont.ts",
      "what": "Loads a typeface file that is part of this site."
    },
    {
      "file": "src/lib/globe/morePlaces.ts",
      "what": "Loads the place lists that are part of this site."
    },
    {
      "file": "src/lib/images/samplePhoto.ts",
      "what": "Reads a sample photo that is bundled with the site, for the Try a sample photo button."
    },
    {
      "file": "src/lib/poster/images.ts",
      "what": "Reads the sample product photos that are bundled with the site."
    }
  ],
  "outside": [
    {
      "file": "index.html",
      "what": "Loads Google Tag Manager (visit counts) and Google AdSense (ads). Neither receives your files or what you type into a tool.",
      "offline": "Left out."
    },
    {
      "file": "src/pages/ContactPage.tsx",
      "what": "Sends the name, email and message you type into the contact form to a form service. Nothing else is sent.",
      "offline": "Left out."
    },
    {
      "file": "src/pages/OfflineVersionPage.tsx",
      "what": "Sends the name, email, organisation and choices you type into the offline version request form to a form service. Nothing else is sent.",
      "offline": "Left out."
    },
    {
      "file": "src/lib/globe/placePicture.ts",
      "what": "Only when you tap the button in the Globe video maker, asks Wikipedia and Wikimedia Commons for a picture of the place you named. Only the place name is sent, though like any website they can also see your internet address.",
      "offline": "Left out; you add your own pictures."
    }
  ]
} as const;
