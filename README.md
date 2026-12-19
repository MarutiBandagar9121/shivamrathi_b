# A Magical Birthday Surprise for Kiku

Plain HTML, CSS and JavaScript. No build step.

## Photos

The gallery shows the files listed under `photos` in `js/config.js`. To change one, put the new file in the `photos` folder and update its line. Resize large photos to about 1600px so they load quickly on mobile data. iPhone `.heic` photos must be converted to `.jpg` first.

## Add your own song (optional)

Put it at `music/song.mp3` and set `song: "music/song.mp3"` in `js/config.js`. Without it, a soft built-in melody plays.

## Publish on GitHub Pages

1. Create a new repository on GitHub.
2. Upload everything in this folder, keeping the folder structure.
3. Go to **Settings → Pages**, choose **Deploy from a branch**, then `main` and `/ (root)`, and save.
4. After a minute or two the site is at `https://USERNAME.github.io/REPOSITORY/`.

Anyone with the link can see the site, and files in a public repository (photos included) can be browsed by anyone. Only add what you're both happy to have online.

## Preview on your computer

Double-click `index.html`.

If animations look still, the device has "reduce motion" turned on (on Windows: Settings → Accessibility → Visual effects → Animation effects). The site respects that setting.
