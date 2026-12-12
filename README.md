# Haquem Amaney portfolio

[Live portfolio](https://haquemamaney.vercel.app/)

Serve `dist/` to preview the site. The public résumé download is revision 1.14. The project guide runs in the browser and uses the public examples and repository links in `dist/project-chat.js`. It keeps question history only while the page is open.

The studio character is a solid Three.js model. Its head pivots at the neck, while the eyes, lids, eyebrows and mouth animate independently. Mouse position controls the direction of the head turn. Idle expressions and gaze changes run on the same clock as the homepage titles and pause with the motion button.

The geometry and materials live in `src/character.js`, and the movement timing lives in `src/performance.js`. Run `npm ci` and `npm run build:avatar` after changing these files. Browsers without WebGL use a pre-rendered turntable of the same model with nine head angles and five expressions. Vercel serves `dist/`.
