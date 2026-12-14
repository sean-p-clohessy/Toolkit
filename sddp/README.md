# SDDP study hub

Published at https://edutools.uk/sddp/ using the existing Toolkit GitHub Pages workflow. Static HTML, CSS and JavaScript; no build or third-party runtime is required.

The hub uses Toolkit's system typography, navy hero, pink accent and tinted pink/cyan/violet cards. It follows the visitor's light/dark preference. The index provides weekly navigation, full-text topic search, practice and exam views, and a file library. Individual lessons have stable URLs, week navigation and printing. Review progress is stored only in this browser using `edutools-sddp-progress-v1`; it is a personal checklist, not a score or assessment result. Browser storage failure leaves the material usable.

## Content scope

The source is the user's December 2026 Canvas export, module "Unit 4: Software Development", whose introduction identifies Software Design and Development Project. The public hub contains 52 published pages in Weeks 1–15, 29 downloadable documents/data files, supporting images and links to external learning resources.

Excluded from this public folder:

- Sixteen unpublished code-example pages.
- Weeks 16–17 and their C# exercises, explicitly preparing for other semester-two units.
- Networking specification, Cisco network design guide, Wireshark guide and permissions-audit spreadsheet linked by the original module.
- An unrelated college survey and its tracked email link.
- Cross-unit footer material, generic wider-skills icons and duplicate supplemental files not linked by the selected pages.

Published past-paper mark schemes, examiner reports and the published athletics worked example are grouped under "Mark schemes, reports & worked reference". The source course material is preserved, with cleaned presentation and local links; it has not been rewritten as an updated syllabus. Confirm exam dates and software arrangements with the tutor. External websites/videos require internet and have not all been checked for availability. The original private extraction remains outside this repository.

## Validation

The 25 YouTube links across seven lessons become click-to-load video cards. Thumbnails load lazily; no player iframe is created until the learner selects a card. Players use YouTube's privacy-enhanced domain with autoplay disabled. Each card keeps the original YouTube link, and the original lesson links also work without JavaScript. Single-column Canvas video tables adapt to mobile widths. External video availability and embedding permissions remain controlled by their owners.

Checked the selected-content scope and all generated local links, plus search, no-result recovery, lesson navigation, saved review state across reload, exam files and desktop/mobile overflow in the browser. No page runtime errors were observed. JavaScript syntax was checked with Node.

To preview, serve the repository root and open `/sddp/`. To publish, commit the `sddp` folder to Toolkit's `main` branch; the existing Pages workflow includes it. No domain or workflow changes are needed.
