# Changelog

All notable changes to this project are listed here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-12-11

First release.

### Added

- Agent skill `starchart-md` for Claude Code, Cursor, Codex and other agents. The skill asks for the moment and the place, writes a JSON file, validates it, checks the sky, shows theme previews and renders the page.
- Zero-dependency Node CLI (Node 20 or newer) with the commands `validate`, `render`, `preview`, `info`, `pdf` and `themes`.
- A sky engine: local sidereal time, precession to the date, altitude and azimuth, a stereographic chart with the zenith at the centre. Stars from the Yale Bright Star Catalogue to magnitude 5.5, 54 hand-written constellation figures, the Milky Way, an altitude or RA/Dec grid and optional star names.
- Print-ready HTML for A4, A3, US Letter, 50 x 70 cm and a 30 cm square, one page each.
- Five themes: `observatory`, `midnight`, `blueprint`, `almanac` and `gallery`.
- Right-to-left pages for Arabic, Hebrew, Persian and Urdu. All user text is escaped.
- Website on GitHub Pages, built from real engine output.

[Unreleased]: https://github.com/isatimur/starchart-md/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/isatimur/starchart-md/releases/tag/v0.1.0
