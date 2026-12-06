# Haquem Amaney portfolio

[Live portfolio](https://haquemamaney.vercel.app/)

Serve `dist/` to preview the site. The public résumé download is revision 1.12. The project guide runs in the browser and uses the public examples and repository links in `dist/project-chat.js`. It keeps question history only while the page is open.

The studio character uses an original illustrated portrait on a Three.js depth mesh, with a separate eyelid texture for blinking. The variable-font headings and rotating specialties start automatically. After editing `src/avatar.js`, run `npm ci` and `npm run build:avatar` to rebuild the committed browser bundle. The character turns with the pointer and moves while the introduction is visible. The pause button controls both the portrait and the typography. Browsers without WebGL animate the poster instead. Vercel serves the contents of `dist/`.
