# December Post

Unzip the entire project into a writable folder. Open a terminal in the folder containing main.py and run:

    python3 main.py

The calendar opens in your default browser. Python 3.8+ is sufficient. Everything runs on your computer and works offline. Keep the terminal open while using the calendar. If the browser does not open, click or copy the local address printed in the terminal. Ctrl+C stops the app.

## Make it yours

* **Notes:** Edit letters/01.txt through letters/24.txt in any text editor. The included notes are examples you can keep or replace. Blank lines separate paragraphs.
* **Photos:** Put JPG, PNG or WebP files inside photos/. In calendar.json, change a day's photo from an empty string to "photos/your-file.jpg". A photo appears above that day's letter. Set cover_photo the same way for the front postcard.
* **Names and sign-off:** Edit title, dedication and signature in calendar.json. Each day's title is editable too.
* **Stickers in letters:** Put your images in stickers/. Inside a day, set "stickers": ["stickers/heart.png", "stickers/star.png"]. Transparent PNGs work especially well.
* **Stickers on the cover or doors:** Use the top-level stickers list for the cover. For an individual door, add a door_stickers list to its entry. Each item sets the image, center position (x/y percentages from the top left), and width (percentage of its container). Keep stickers away from door numbers and buttons.
* **Colors and design:** The main colors live at the top of ui/style.css. Door colors and the six illustrated motifs are in ui/app.js. Refresh the page after editing.

Example replacement for the "01" entry inside "days" (keep the comma between adjacent entries):

    "01": {
      "title": "That night we met",
      "photo": "photos/our-first-date.jpg",
      "stickers": ["stickers/heart.png"],
      "door_stickers": [
        {"image": "stickers/star.png", "x": 78, "y": 74, "width": 18}
      ]
    }

## Try it before giving it to her

    python3 main.py --preview 1

This rehearses December 1. Click **Unlock**, wait for the latch, then click **Open letter**. Close the letter with × or Escape. Use a number from 1 to 24 for a different day. Practice progress disappears when the preview process stops.

The normal launch uses the computer's local date. Only the matching door on December 1–24 can be newly unlocked. A missed door stays sealed until another matching December date. Unlocked doors remain readable on any date, even after a restart. Progress is stored in progress.sqlite3 beside main.py. Keep it with your copy to preserve progress. For a fresh gift, share the project folder without that file.
