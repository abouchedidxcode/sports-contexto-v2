# Player looks

Call `const looks = await loadLooks()` once at stage setup, then `looks.of(pick)` for guesses or revealed players. A missing file, unreadable row or unknown id gives a typical modern player for that position. Never ask for a mystery player.

From the app directory run `npx tsx collage/tools/looks/build.ts`. This first pass uses the profile measurements in the pack, otherwise the mean height for the position and uniform cut and the mean weight within one inch of that height. The cut follows the median season with the jersey franchise, rounded down. A current team without a recorded stint takes the last search season. Gear and style are art direction.

Rows are sorted by id. Columns are id, height, weight, source, season, style, then an optional 1 for a left shot. Profiles keep original inches and pounds. Other sizes use tenths of centimetres and kilograms. Source and style indices are defined in index.ts. No puzzle state or server request enters the lookup.
