// Theme registry. To add a theme: copy a theme file, give it a new id,
// import it here, and add the id to the "theme" enum in both schema files.

import observatory from './observatory.mjs';
import midnight from './midnight.mjs';
import blueprint from './blueprint.mjs';
import almanac from './almanac.mjs';
import gallery from './gallery.mjs';

export const THEMES = Object.fromEntries([observatory, midnight, blueprint, almanac, gallery].map((t) => [t.id, t]));
export const THEME_IDS = Object.keys(THEMES);
export const DEFAULT_THEME = 'observatory';
/** How many themes `preview` shows when the user names none. */
export const PREVIEW_COUNT = 3;
