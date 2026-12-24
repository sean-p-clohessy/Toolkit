# Toolkit

Toolkit is the front door for a growing collection of practical education tools. Each tool remains an independent application and repository; this site provides a shared identity, catalogue, and update feed.

## Local development

This is a dependency-free static site. Serve the repository root with any local web server, for example `python -m http.server 8080`, then open `http://localhost:8080`.

## Adding a tool

Add one object to `assets/js/config.js`. The card grid is generated from that central configuration. Each tool supports a title, category, description, URL, repository, accent colour, icon, explicit status tags, CTA text, and optional visual variant.

If the repository should appear in the update feed, also add its display name and repository name to the `tools` array in `scripts/fetch-updates.mjs`.

## Automatic updates

The catalogue contains seven practical tools and two training games: Evidence, Please and Riverside Service Desk. Wide desktop uses a row of three practical tools and a row of four, followed by full-width game cards. Smaller desktop uses rows of three, two and two. Tablet uses two columns with the seventh tool spanning the final row; mobile uses a single column. Opportunity Finder sits alongside the practical tools and is labelled as a private pilot. Assessment Record Builder offers Games Design, Media and Photography within one independent application. Exam Booker prepares a downloadable Word booking request. Riverside Service Desk lets learners investigate IT support tickets and practise working with computer components.

`.github/workflows/update-feed.yml` runs every six hours and can also be triggered manually. It uses the repository-scoped GitHub Actions token on the server, retrieves recent public commits for each configured tool, removes merge/dependency noise, and writes the ten newest meaningful entries to `data/updates.json`. It commits only when the generated file changes, then deploys the current site directly to GitHub Pages so automated feed updates become visible without a second workflow trigger. No GitHub credential is exposed to the browser.

The homepage reads this static JSON and displays a graceful empty state before the first successful aggregation.

## GitHub Pages deployment

`.github/workflows/pages.yml` deploys the static site on each push to `main`. In the repository settings, set **Pages → Build and deployment → Source** to **GitHub Actions** if it is not selected automatically.

[Riverside Service Desk](https://edutools.uk/itsupport/) is built from the [Riverside repository](https://github.com/sean-p-clohessy/riverside-service-desk) with Vite base `/itsupport/`. Both Toolkit Pages workflows include it in the deployed site. To publish a new Riverside version, update the verified revision in the shared Pages action.

## Privacy and release checks

There is no public visit badge. Cloudflare Web Analytics is restricted to the homepage and the seven public tool entry pages. The shared analytics loader records no form input, honours browser privacy signals, and checks the visible opt-out choice before loading Cloudflare. The privacy page itself never loads the beacon. /privacy/ explains hosting, browser storage and third-party links. /feedback/ offers a public GitHub form and a private contact route.

Both deployment workflows check the assembled site before publishing. Riverside Service Desk is pinned to the tested source revision in the shared Pages action. Advance the pin deliberately after testing a Riverside release.

## Public tool URLs

The catalogue uses /smarttargets/, /progresstracking/, /ehcp/, /cpd/, /assessment/, /exambooker/ and /evidence-please/. The original repositories and GitHub Pages links remain available; browser storage does not move between domains. Opportunity Finder remains on its existing separate site.

The shared Pages action uses scripts/stage-public-tools.mjs to fetch pinned public source revisions, test/build the apps, and publish only selected static output. Changes to a tool do not go live here until its pin is updated. CPD job data is separate from the tool code: choose the newest valid dataset from the upstream collector, the currently published mirror and the pinned snapshot. The Toolkit refresh workflow republishes it on its normal six-hour schedule.

## Custom domain

The site uses **edutools.uk** as its custom domain. Configure the apex domain with the DNS records recommended by GitHub Pages, then enable **Enforce HTTPS** after DNS has propagated. The committed `CNAME` file keeps the domain attached to the deployment.
