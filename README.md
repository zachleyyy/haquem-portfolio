# Haquem Amaney portfolio

[Live portfolio](https://haquemamaney.vercel.app/)

Serve `dist/` to preview the site. The public résumé download is revision 1.12. The project guide runs in the browser and uses the public examples and repository links in `dist/project-chat.js`. It keeps question history only while the page is open.

The animated character is an original Three.js model. After editing `src/avatar.js`, run `npm ci` and `npm run build:avatar` to rebuild the committed browser bundle. The character moves and waves automatically while visible, with a pause button. Browsers without WebGL animate the poster instead. Vercel serves the contents of `dist/`.
