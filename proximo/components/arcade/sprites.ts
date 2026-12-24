/**
 * Original pixel-art sprites as data; none depicts a real person, team or league mark.
 * Rows are strings of palette keys ('.' is transparent) and share one width per sprite.
 * Render with spriteToSvg(sprite, 3..6, recolor?). The jersey keys are P primary,
 * S secondary, T trim, K outline, F neutral accent, so recolour per franchise palette.
 */

export type Sprite = { name: string; palette: Record<string, string>; rows: string[] };

const SAFE_COLOR = /^#[0-9a-fA-F]{3,8}$|^[a-zA-Z]+$|^(rgb|hsl)a?\([0-9a-zA-Z.,%\s/-]+\)$/;
const QUESTION_GLYPH: string[] = ['.QQQ.','Q...Q','....Q','...Q.','..Q..','.....','..Q..'];

export function spriteWidth(sprite: Sprite): number {
  return sprite.rows[0]?.length ?? 0;
}

function resolveColor(sprite: Sprite, key: string, recolor?: Record<string, string>): string | null {
  const color = recolor?.[key] ?? sprite.palette[key];
  return color !== undefined && SAFE_COLOR.test(color) ? color : null;
}

/** Collects merged horizontal runs of same-key pixels as SVG path data, grouped by colour. */
function collectPaths(sprite: Sprite, recolor?: Record<string, string>): Map<string, string> {
  const paths = new Map<string, string>();
  sprite.rows.forEach((row, rowIndex) => {
    let col = 0;
    while (col < row.length) {
      const key = row.charAt(col);
      let end = col + 1;
      while (end < row.length && row.charAt(end) === key) end += 1;
      const color = key === '.' ? null : resolveColor(sprite, key, recolor);
      if (color !== null) {
        const run = end - col;
        paths.set(color, `${paths.get(color) ?? ''}M${col} ${rowIndex}h${run}v1h-${run}z`);
      }
      col = end;
    }
  });
  return paths;
}

/** Returns an SVG string whose viewBox is in sprite pixels and whose size is pixels * scale. */
export function spriteToSvg(sprite: Sprite, scale: number, recolor?: Record<string, string>): string {
  const width = spriteWidth(sprite);
  const height = sprite.rows.length;
  const body = [...collectPaths(sprite, recolor)]
    .map(([color, data]) => `<path fill="${color}" d="${data}"/>`)
    .join('');
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" ` +
    `width="${width * scale}" height="${height * scale}" shape-rendering="crispEdges" ` +
    `aria-hidden="true" focusable="false">${body}</svg>`
  );
}

/** Derives a variant by stamping glyph rows over base. */
function stamp(base: Sprite, name: string, palette: Record<string, string>, glyph: string[], left: number, top: number): Sprite {
  const rows = base.rows.map((row, rowIndex) => {
    const line = glyph[rowIndex - top];
    if (line === undefined) return row;
    const chars = row.split('');
    [...line].forEach((key, offset) => {
      if (key !== '.') chars[left + offset] = key;
    });
    return chars.join('');
  });
  return { name, palette: { ...base.palette, ...palette }, rows };
}

export const silhouette: Sprite = {
  name: 'silhouette', palette: { D: '#14102E' },
  rows: [
    '.............DDDDD......',
    '............DD.D.DD.....',
    '............DDD.DDD.....',
    '............D.....D.....',
    '............DDD.DDD.....',
    '............DD.D.DD.....',
    '.............DDDDD......',
    '........................',
    '........DDDD..DD........',
    '........DDDD..DD........',
    '.......DDDDDDDDD........',
    '.......DDDDDDDDD........',
    '........DDDDDDDD........',
    '........DDDDDDDD........',
    '...DD...DDDDDDD.........',
    '...DDD.DDDDDDDD.........',
    '...DDDDDDDDDDD..........',
    '....DDDDDDDDDD..........',
    '.....DD.DDDDDD..........',
    '........DDDDDD..........',
    '........DDDDDD..........',
    '........DDDDDD..........',
    '.......DDDDDDDDD........',
    '.......DDDDDDDDD........',
    '.......DDDDDDDDDD.......',
    '.......DDDDDDDDDDDDD....',
    '.......DDDD.DDDDDDDD....',
    '......DDDDD....DDDDD....',
    '......DDDD........DD....',
    '....DDDDD.........DD....',
    '..DDDDD..........DDDD...',
    '..DDDD...........DDDD...',
  ],
};
export const silhouetteQuestion: Sprite = stamp(silhouette, 'silhouetteQuestion', { Q: '#FFD62E' }, QUESTION_GLYPH, 1, 2);

export const jerseyTemplate: Sprite = {
  name: 'jersey-template', palette: { P: '#E8452C', S: '#FFD62E', T: '#F7F1DF', K: '#14102E', F: '#C9A27E' },
  rows: [
    '...KKK........KKK...',
    '...KPTKFFFFFFKTPK...',
    '...KPTKFFFFFFKTPK...',
    '...KPPTKFFFFKTPPK...',
    '..KTPPPTKFFKTPPPTK..',
    '..KTPPPPTKKTPPPPTK..',
    '.KSSPPPPPPPPPPPPSSK.',
    '.KSSPPPPPPPPPPPPSSK.',
    '.KSSPSSPPPPPPSSPSSK.',
    '.KSSPPSSPPPPSSPPSSK.',
    '.KSSPPPSSPPSSPPPSSK.',
    '.KSSPPPPSSSSPPPPSSK.',
    '.KSSPPPPPSSPPPPPSSK.',
    '.KSSPPPPPPPPPPPPSSK.',
    '.KSSPTTPPPPPPTTPSSK.',
    '.KSSPPTTPPPPTTPPSSK.',
    '.KSSPPPTTPPTTPPPSSK.',
    '.KSSPPPPTTTTPPPPSSK.',
    '.KSSPPPPPTTPPPPPSSK.',
    '.KSSPPPPPPPPPPPPSSK.',
    '.KTTTTTTTTTTTTTTTTK.',
    '.KKKKKKKKKKKKKKKKKK.',
  ],
};
export const basketball: Sprite = {
  name: 'basketball', palette: { K: '#14102E', O: '#FF8A2B', L: '#FFB866', D: '#C2530A' },
  rows: [
    '....KKKK....', '..KKOKKOKK..', '.KLLOKKOLLK.',
    '.KLOKOOKOLK.', 'KOOKOOOOKOOK', 'KKKKKKKKKKKK',
    'KDDKDDDDKDDK', 'KDDKDDDDKDDK', '.KDDKDDKDDK.',
    '.KDDDKKDDDK.', '..KKDKKDKK..', '....KKKK....',
  ],
};
export const hoop: Sprite = {
  name: 'hoop', palette: { K: '#14102E', W: '#F7F1DF', R: '#E8452C', O: '#FF8A2B', N: '#D9D6F0', G: '#8F8BD6' },
  rows: [
    'KKKKKKKKKKKKKKKKKKKKKKKK',
    'KWWWWWWWWWWWWWWWWWWWWWWK',
    'KWWWWWWWWWWWWWWWWWWWWWWK',
    'KWWWKKKKKKKKKKKKKKKKWWWK',
    'KWWWKRRRRRRRRRRRRRRKWWWK',
    'KWWWKRRRRRRRRRRRRRRKWWWK',
    'KWWWKRRRRRRRRRRRRRRKWWWK',
    'KWWWKRRRRRRRRRRRRRRKWWWK',
    'KWWWKKKKKKKKKKKKKKKKWWWK',
    'KWWWWWWWWWWWWWWWWWWWWWWK',
    'KKKKKKKKKKKKKKKKKKKKKKKK',
    '....KOOOOOOOOOOOOOOK....',
    '....KOOOOOOOOOOOOOOK....',
    '....KKKKKKKKKKKKKKKK....',
    '....KNKNKNKNNKNKNKNK....',
    '....KNNKNKNKKNKNKNNK....',
    '....KNKNNKNKKNKNNKNK....',
    '......KNKNKNNKNKNK......',
    '......KNNKNKKNKNNK......',
    '........KKKKKKKK........',
  ],
};
export const trophy: Sprite = {
  name: 'trophy', palette: { K: '#14102E', Y: '#FFD62E', L: '#FFF3A6', D: '#C98A00', W: '#F7F1DF' },
  rows: [
    '..KKKKKKKKKKKK..',
    '..KLYYYYYYYYLK..',
    'KKKLYYYYYYYYLKKK',
    'KYKLYYYWWYYYLKYK',
    'KYKLYYWWWWYYLKYK',
    'KYKYYYYWWYYYYKYK',
    'KKKYYYYYYYYYYKKK',
    '..KDYYYYYYYYDK..',
    '...KDYYYYYYDK...',
    '....KDDDDDDK....',
    '......KYYK......',
    '......KDDK......',
    '....KKKDDKKK....',
    '...KYYYYYYYYK...',
    '...KYYYYYYYYK...',
    '..KKDDDDDDDDKK..',
    '..KDDDDDDDDDDK..',
    '..KKKKKKKKKKKK..',
  ],
};
export const star: Sprite = {
  name: 'star', palette: { K: '#14102E', Y: '#FFD62E', L: '#FFF3A6', D: '#C98A00' },
  rows: [
    '....KKKK....', '....KYYK....', '...KYLLYK...',
    '...KYYYYK...', 'KKKKYYYYKKKK', 'KYYYYYYYYYYK',
    '.KYYYYYYYYK.', '..KYYYYYYK..', '..KYDYYDYK..',
    '..KDYKKYDK..', '..KYK..KYK..', '..KK....KK..',
  ],
};
export const flame1: Sprite = {
  name: 'flame-1', palette: { R: '#D1301A', O: '#FF8A2B', Y: '#FFD62E', W: '#FFF8D6' },
  rows: [
    '......R.....', '......RR....', '.....RRR....',
    '.....RORR...', '....RROORR..', '..R.ROOORR..',
    '..RRROOYORR.', '.RRROOYYOORR', '.RROOYYYYORR',
    'RRROYYYWYOOR', 'RROYYYWWYYOR', 'RROYYWWWWYOR',
    'RROOYWWWWYOR', '.RROYYWWYYRR', '..RROOYYOORR',
    '...RRRRRRR..',
  ],
};
export const flame2: Sprite = {
  name: 'flame-2', palette: { R: '#D1301A', O: '#FF8A2B', Y: '#FFD62E', W: '#FFF8D6' },
  rows: [
    '.......R....', '.......RR...', '......RRR...',
    '....R.RORR..', '....RRROORR.', '...RRROOORR.',
    '..RRROOYOORR', '.RRROOYYYORR', '.RROOYYYYORR',
    'RRROYYYWYOOR', 'RROYYYWWYYOR', 'RROYYWWWWYOR',
    'RROOYWWWWYOR', '.RROYYWWYYRR', '..RROOYYOORR',
    '...RRRRRRR..',
  ],
};
export const crown: Sprite = {
  name: 'crown', palette: { K: '#14102E', Y: '#FFD62E', D: '#C98A00', L: '#FFF3A6', R: '#E8452C', C: '#2EE6F0' },
  rows: [
    '.KK...KKKK...KK.',
    'KYYK.KYYYYK.KYYK',
    'KYYYKYYYYYYKYYYK',
    'KYLYYYYYYYYYYLYK',
    'KYCYYYYRRYYYYCYK',
    'KYYYYYYYYYYYYYYK',
    'KYYYYYYYYYYYYYYK',
    'KDDDDDDDDDDDDDDK',
    'KDDDDDDDDDDDDDDK',
    'KKKKKKKKKKKKKKKK',
  ],
};
export const lock: Sprite = {
  name: 'lock', palette: { K: '#14102E', G: '#B4B2D6', Y: '#FFD62E', D: '#C98A00' },
  rows: [
    '...KKKK...', '..KGGGGK..', '..KG..GK..',
    '..KG..GK..', '..KG..GK..', '.KKKKKKKK.',
    '.KYYYYYYK.', '.KYYKKYYK.', '.KYYKKYYK.',
    '.KYYYKYYK.', '.KDDDDDDK.', '.KKKKKKKK.',
  ],
};
export const check: Sprite = {
  name: 'check', palette: { K: '#14102E', G: '#4BE38A' },
  rows: [
    '.......KK.', '......KGGK', 'KK...KGGK.',
    'KGK.KGGK..', '.KGKGGK...', '..KGGK....',
    '...KK.....',
  ],
};
export const heart: Sprite = {
  name: 'heart', palette: { K: '#14102E', R: '#FF4D94', L: '#FFD0E4' },
  rows: [
    '.KKK..KKK.', 'KRLRRRRLRK', 'KRLRRRRLRK',
    'KRRRRRRRRK', 'KRRRRRRRRK', '.KRRRRRRK.',
    '..KRRRRK..', '...KRRK...', '....KK....',
  ],
};
export const coin: Sprite = {
  name: 'coin', palette: { K: '#14102E', Y: '#FFD62E', L: '#FFF3A6', D: '#C98A00' },
  rows: [
    '..KKKKKK..', '.KYYYYYYK.', 'KYLYYYYLYK',
    'KYLYDDYLYK', 'KYYYDDYYYK', 'KYYYDDYYYK',
    'KYYYDDYYYK', 'KYYDDDDYYK', '.KDDDDDDK.',
    '..KKKKKK..',
  ],
};
export const speaker: Sprite = {
  name: 'speaker', palette: { W: '#F7F1DF' },
  rows: [
    '..........', '....W...W.', '...WW....W',
    'WWWWW.W..W', 'WWWWW.W..W', 'WWWWW.W..W',
    'WWWWW.W..W', '...WW....W', '....W...W.',
    '..........',
  ],
};
export const speakerOff: Sprite = stamp(speaker, 'speaker-off', { R: '#FF5A52' }, ['..........', '..........', '......R..R', '.......RR.', '.......RR.', '......R..R'], 0, 2);

export const SPRITES: Record<string, Sprite> = {
  silhouette, silhouetteQuestion, jerseyTemplate, basketball, hoop, trophy, star, flame1, flame2,
  crown, lock, check, heart, coin, speaker, speakerOff,
};

/** A small pixel lightbulb for the hint button. */
export const bulb: Sprite = {
  name: 'bulb', palette: { W: '#ffffff', L: '#dbe6ff', D: '#7fa8ff', K: '#0a1646' },
  rows: [
    '..WWWWW..',
    '.WLLLLLW.',
    'WLLWWWLLW',
    'WLLWLLLLW',
    'WLLLWLLLW',
    '.WLLLLLW.',
    '..WLLLW..',
    '..KDDDK..',
    '..KDDDK..',
    '...KKK...',
  ],
};
