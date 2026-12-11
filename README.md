# starchart-md

[![CI](https://github.com/isatimur/starchart-md/actions/workflows/ci.yml/badge.svg)](https://github.com/isatimur/starchart-md/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/isatimur/starchart-md)](https://github.com/isatimur/starchart-md/releases)
[![Website](https://img.shields.io/badge/site-isatimur.github.io-17181b)](https://isatimur.github.io/starchart-md/)

Give your agent a date and a place, get a printable map of the night sky.

![A star map in the observatory theme: a navy disc of gold stars and constellation lines on cream paper, titled The night we met](site/shots/example-night-we-met.jpg)

starchart-md is an agent skill for Claude Code, Cursor, Codex and other coding agents, with a zero-dependency Node CLI. Website: https://isatimur.github.io/starchart-md/

## What it does

- Turns a date, a time and a place into the sky above that place at that minute.
- Draws it as a circular chart: stereographic projection, zenith at the centre, horizon as the rim, cardinal points, stars sized by magnitude, constellation lines and names, and the Milky Way.
- Computes the sky itself: local sidereal time, precession to the date, altitude and azimuth. Data: the Yale Bright Star Catalogue (public domain), 2,887 stars to magnitude 5.5.
- Prints on A4, A3, US Letter, 50 x 70 cm and a 30 cm square, always one page.
- Ships five themes, each with its own type and finish.
- Escapes all user text, and sets right-to-left pages for Arabic, Hebrew, Persian and Urdu.
- Runs on Node 20 or newer with no dependencies. Playwright is optional, for PDF export.

## Install

Claude Code:

```text
/plugin marketplace add isatimur/starchart-md
/plugin install starchart-md@starchart-md
```

Cursor, Codex and other agents ([skills.sh](https://skills.sh)):

```bash
npx skills add isatimur/starchart-md
```

Command line (Node 20 or newer):

```bash
npx github:isatimur/starchart-md render chart.json --out chart.html
```

## Ask your agent

> Make a star map of the night we met: 21 June 2019, half past ten, Vila Serena in Portugal. A4, something classic.

The skill will:

1. Ask for the details it does not have yet, and find the coordinates and time zone.
2. Write a small JSON file next to your notes.
3. Validate it and check which constellations are in view.
4. Show your sky in three themes, so you can pick one.
5. Render the page and open it for you to print.

The skill never invents dates or places. The chart shows stars and constellations; it leaves out the Moon and the planets.

## Themes

| | |
| --- | --- |
| ![Observatory theme: navy sky on cream with gold lines](site/shots/observatory.jpg) **observatory**: navy and gold on cream | ![Midnight theme: a full dark sheet with ice-blue lines](site/shots/midnight.jpg) **midnight**: a full dark sheet, thin type |
| ![Blueprint theme: white lines on blue graph paper](site/shots/blueprint.jpg) **blueprint**: white line on blue, a title block | ![Almanac theme: ink stars on parchment](site/shots/almanac.jpg) **almanac**: ink on parchment, old type |
| ![Gallery theme: a black disc on a white sheet](site/shots/gallery.jpg) **gallery**: a black disc, an italic title | |

More in [skills/starchart-md/references/themes.md](skills/starchart-md/references/themes.md).

## Use the CLI

From a clone, run `node cli/starchart-md.mjs <command>`. With npx, use `npx github:isatimur/starchart-md <command>`.

```text
starchart-md validate <chart.json>
starchart-md render   <chart.json> [--theme observatory|midnight|blueprint|almanac|gallery] [--paper a4|a3|letter|50x70|square] [--out chart.html]
starchart-md preview  <chart.json> [--themes a,b,c] [--out previews.html]
starchart-md info     <chart.json> [--json]            # what is above the horizon
starchart-md pdf      <chart.html> [--out chart.pdf]   # only when Playwright is installed
starchart-md themes
```

The input format is in [skills/starchart-md/references/schema.md](skills/starchart-md/references/schema.md) and [schema/starchart-md.schema.json](schema/starchart-md.schema.json). The examples in [examples/](examples/) are fictional.

## Develop

Run `npm install` once. It fetches [skill-kit](https://github.com/isatimur/skill-kit), which runs the checks below.

```bash
npm test             # engine, astronomy, XSS, CLI and repo tests (node --test)
npm run check        # manifests, versions, layout, site links, npm pack contents
npm run print-check  # every example x theme x paper prints on one page (needs Playwright)
npm run site         # rebuild site/examples, site/shots and the sitemap (needs Playwright)
npm run og           # rebuild og.png, the favicons and the plugin icon (needs Playwright)
npm run shots        # screenshot the site at 1440, 768 and 390 px (needs Playwright)
```

Set `PLAYWRIGHT_PATH` if Playwright is installed where Node cannot find it. `scripts/build-stars.mjs` rebuilds the star data from the Yale catalogue. See [CONTRIBUTING.md](CONTRIBUTING.md).

## More agent skills

[presentation-md](https://github.com/isatimur/presentation-md) (slide decks), [menu-md](https://github.com/isatimur/menu-md) (menus), [invoice-md](https://github.com/isatimur/invoice-md) (invoices) and [certificate-md](https://github.com/isatimur/certificate-md) (certificates).

## License

MIT. See [LICENSE](LICENSE). Report security problems in private, as [SECURITY.md](SECURITY.md) explains.
