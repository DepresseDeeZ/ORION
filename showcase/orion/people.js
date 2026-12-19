// Character looks for the sidekick: Sarah, Adrian, Rita X, Ultren and GlayOS. Each is a hologram
// in the LED palette that fades out at the bottom like the ORION globe's projector, with a face that blinks,
// follows the cursor, talks with the real voice level and acts out moods. Hair moves with the body: Sarah's long
// hair sways, Adrian's quiff bounces, Rita's swept waves swing.
// 10-dither.js calls in here when the look is one of these, as it does orion.js. Pure drawing: it composes a
// small grid of levels, then writes it through the kit's put.
//
// The bodies are pixel art, one per size (default, small, cursor). Rows are the left half up to and including
// the centre column and are mirrored; a row as wide as the whole sprite is used as written (for what isn't
// symmetrical, like a side parting). Letters are levels of the LED palette, 0 darkest to 4 brightest:
//   h hair (1)  H hair shine (2)  s skin (3)  z skin shade (2)  c cloth (2)  C cloth shade (1)  k cloth light (3)
//   w white (4)  t/T hair that swings (1/2)  0-4 that level.  The face (eyes, brows, mouth) is drawn over it.
// over is drawn over the face (Rita's glasses): [row, column, levels, mirrored too]. mouths replaces the shared
// mouths for that size.
(() => {
  const R = window.Orion;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const LV = { h: 1, H: 2, s: 3, S: 4, z: 2, c: 2, C: 1, k: 3, w: 4, t: 1, T: 2, 0: 0, 1: 1, 2: 2, 3: 3, 4: 4 };
  const SWING = new Set(['t', 'T']);

  // eye: the viewer's-right eye's inner column (from the centre) and top row; mouth: its row; cy: the row of the
  // body point; fade: rows at the bottom that fade out.
  const ART = {
    sarah: {
      L: {
        w: 29, cy: 14, fade: 5, eye: [2, 12], mouth: 18, blush: [6, 16], earring: [9, 15], tail: [11, 27],
        // A side parting on her left: the fringe sweeps across and down over the other side.
        patch: [[7, 16, 'sss'], [8, 9, 'hhhhhh'], [8, 15, 'ssss'], [9, 8, 'hhhhh'], [10, 8, 'hhh'], [26, 14, '4']],
        rows: [
          '..........hhhhh', '........hhHHHHH', '......hhHHHhhhh', '.....hhHhhhhhhh', '....hhhhhhhhhhh', '....hhhhhhhhhhh',
          '...hhhhhhhhhhhh', '...hhhhhhhhhhhh', '...hhhhhhhhhsss', '...hhhhhhhsssss', '...hhhhhsssssss', '..thhhhssssssss',
          '..thhhsssssssss', '..thhhsssssssss', '..thhhsssssssss', '..thhhhssssssss', '..tthhhssssssss', '..tthhhhsssssss',
          '..tthhhh.ssssss', '..tthhhh...ssss', '..tthhhh.....ss', '..tthhhh.....zs', '..tthhhh.....zs', '..tthhhhcccccss',
          '..tthhhcccccccs', '.tthhhccccccccc', '.tthhcccccccccc', 'cthhccccccccccc', 'ccccccccccccccc', 'ccccccccccccccc',
        ],
      },
      S: {
        w: 17, cy: 8, fade: 3, eye: [2, 8], mouth: 11, tail: [7, 16],
        patch: [[5, 5, 'hhhh'], [6, 5, 'hh'], [5, 10, 'ss']],
        rows: ['.....hhhh', '...hhHHHH', '..hhHhhhh', '.hhhhhhhh', '.hhhhhhhh', '.hhhhhhss', '.hhhsssss', 'thhssssss', 'thhssssss', 'thhssssss', 'thhhsssss', 'thhh.ssss', 'thhh...ss', 'thhh...zs', 'thhhcccss', 'thccccccc', 'ccccccccc'],
      },
      X: {
        w: 11, cy: 4, fade: 1, eye: [1, 3], mouth: 5, tail: [3, 8],
        patch: [[2, 4, 'h'], [2, 6, 'ss']],
        rows: ['..hhhh', '.hhhhh', 'hhhhss', 'hhssss', 'hhssss', 'thssss', 'th.sss', 'th..zs', 'tccccs'],
      },
    },
    adrian: {
      L: {
        w: 29, cy: 14, fade: 5, eye: [2, 12], mouth: 19,
        // The quiff, swept up and over to his right; a moustache.
        patch: [[0, 9, 'hhhhhhhh'], [1, 8, 'hhHHH'], [2, 9, 'HH'], [18, 13, 'hhh']],
        rows: [
          '...............', '..........hhhhh', '........hhhHHHH', '.......hhhhhhhh', '......hhhhhhhhh', '......hhhhhhhhh',
          '......hhhhhhhhh', '......hhhhsssss', '......hhsssssss', '......hssssssss', '.....zsssssssss', '....zzsssssssss',
          '....zzsssssssss', '....zzsssssssss', '.....zsssssssss', '......sssssssss', '......hssssssss', '......hhsssssss',
          '......hhhssssss', '.......hhhsssss', '........hhhhhhh', '..........hhhhh', '............zss', '............zss',
          '......CCCCCCcck', '....CCCCCCCCCck', '...CCCCCCCCCCck', '..CCCCCCCCCCCck', '.CCCCCCCCCCCCck', 'CCCCCCCCCCCCCck',
        ],
      },
      S: {
        w: 17, cy: 8, fade: 3, eye: [2, 8], mouth: 11,
        patch: [[0, 5, 'hhhh'], [1, 4, 'hhH'], [10, 7, 'hhh']],
        rows: ['.........', '....hhhHH', '...hhhhhh', '..hhhhhhh', '..hhhhhhh', '..hhsssss', '..hssssss', '.zsssssss', '.zsssssss', '..sssssss', '..hssssss', '..hhsssss', '...hhhhhh', '.....hhhh', '.......zs', '..CCCCcck', 'CCCCCCcck'],
      },
      X: {
        w: 11, cy: 4, fade: 1, eye: [1, 3], mouth: 5,
        patch: [[0, 2, 'hh']],
        rows: ['...hhh', '..hhHH', '.hhhhh', '.hssss', 'zsssss', '.sssss', '.hhsss', '..hhhh', '..CCck'],
      },
    },
    // Rita X: long waves swept over her right shoulder, bright cat-eye glasses, a drop earring on the bare side, a
    // beauty mark, a narrow jaw and fuller lips; a blazer over an open blouse.
    rita: {
      L: {
        w: 29, cy: 14, fade: 5, eye: [2, 12], mouth: 18, blush: [6, 16], tail: [11, 29],
        patch: [[15, 5, 'w'], [16, 5, 'w'], [17, 20, '0']],
        over: [[11, 6, '4444444', true], [10, 5, '4', true], [12, 6, '4', true], [12, 13, '4', true], [12, 14, '4']],
        mouths: {
          closed: ['.1.1.', '00000', '.111.'], talk1: ['.111.', '.000.', '.111.'], talk2: ['.111.', '00000', '01110', '00000', '.111.'],
          shout: ['.111.', '00000', '01110', '01110', '00000'], o: ['.1.', '0.0', '.0.'], frown: ['.111.', '00000', '0...0'],
          grin: ['1.....1', '0000000', '0444440', '.00000.'], flat: ['.111.', '00000'],
        },
        rows: [
          '.............................', '...........hhhhhhh...........', '.........hhhHHHHHhhh.........', '.......hhhHhhhhhhhhhhh.......', '......hhhhhhhhhhhhhhhhhh.....', '.....hhhhhhhhhhhhhhhhhhhh....',
          '.....hhhhhhhhhhhhhhhhhhhhh...', '....hhhhhhhhhhhhhhhhhhhhhh...', '....hhhhhhhhhhhhhhhhhhhhhhh..', '....hhhhhhhhhhhhhhhhhhhhhhh..', '....hhhhssssssssshhhhhhhhhhh.', '....hhhsssssssssssshhhhhhhhht',
          '....hhssssssssssssssssshhhhtt', '....hsssssssssssssssssshhhhtt', '.....sssssssssssssssssshhhhtt', '......ssssssssssssssssshhhTtt', '......ssssssssssssssssshhhTtt', '.......sssssssssssssss.hhTtt.',
          '........sssssssssssss..hhTtt.', '.........sssssssssss..hhhTtt.', '..........sssssssss..hhhhTtt.', '............sssss...hhhhhTtt.', '.............zsz...hhhhhTtt..', '.............zsz..hhhhhTtt...',
          '......CCCCkwzssswkhhhhTtt....', '....CCCCCCkwsssswkhhhTtt.....', '..CCCCCCCCCkwssswkCChTttCC...', '.CCCCCCCCCCkwszswkCCCtttCCCC.', 'CCCCCCCCCCCkwwzwwkCCCCttCCCCC', 'CCCCCCCCCCCCkwwwkCCCCCCCCCCCC',
        ],
      },
      S: {
        w: 17, cy: 8, fade: 3, eye: [2, 8], mouth: 11, blush: [4, 10], tail: [7, 16],
        over: [[7, 4, '4444', true], [7, 8, '4'], [6, 3, '4', true], [8, 4, '4', true]],
        rows: ['.................', '......hhhhh......', '....hhhHHHhhh....', '...hhhhhhhhhhh...', '...hhhhhhhhhhhh..', '..hhhhhhhhhhhhhh.', '..hhhssssshhhhhh.', '..hssssssssssshht', '..hssssssssssshtt', '..sssssssssssshtt', '..w.ssssssssshTt.', '....sssssssss.hTt', '.....sssssss.hhTt', '.......zsz..hhTt.', '....CCkwswkhhTt..', '..CCCCCkwkCCTtCC.', 'CCCCCCCkwkCCCtCCC'],
      },
      X: {
        w: 11, cy: 4, fade: 1, eye: [1, 3], mouth: 5, tail: [3, 8],
        over: [[2, 3, '44', true], [2, 5, '4']],
        rows: ['...hhhhh...', '..hhhhhhhh.', '.hhhssshhhh', '.hssssssshT', '.sssssssshT', '..ssssssshT', '...ssssshTt', '....zszhTt.', '..CCkwkCtCC'],
      },
    },
    // Ultren: a chrome war machine, front on. A segmented skull with a crest down the middle, an angry brow
    // over deep sockets with glowing slit eyes, hooks sweeping down from the temples, a long narrow jaw, a cabled neck
    // and heavy armoured shoulders.
    ultren: {
      L: {
        w: 29, cy: 14, fade: 5, eye: [2, 9], mouth: 17,
        mouths: {
          closed: ['00000'], talk1: ['00000', '03330', '.000.'], talk2: ['00000', '03430', '03430', '.000.'],
          shout: ['0000000', '0344430', '0344430', '.00000.'], o: ['.000.', '03330', '.000.'], frown: ['.000.', '0...0'],
          grin: ['0.....0', '.00000.', '..333..'], flat: ['00000'],
        },
        rows: [
          '...........zssS', '.........zsshzS', '........zsshszS', '.......zsshsszS', '.......zshssszS', '.....h.zhsssszS',
          '....zh.zssssszS', '....zh.z00ssszS', '....zh.z00000zS', '....z..z00000zS', '....z..zs0000zs', '....z..zss000zs',
          '....z..zsSsszss', '....z...zhhzsss', '....z....zhzsss', '.....z...zhzsss', '.....z....zzsss', '......z...zssss',
          '.......z...zsss', '........z...zss', '.............zs', '............hsh', '.........CCchsh', '.....kkkCCcchsh',
          '...kccckCCcchsh', '..kcccckCCcchsh', '.kccccckCCccchk', 'kccccckCCcccchk', 'cccccckCCcccchk', 'cccccckCCcccchk',
        ],
      },
      S: {
        w: 17, cy: 8, fade: 3, eye: [2, 5], mouth: 11,
        mouths: { closed: ['000'], talk1: ['000', '030'], talk2: ['000', '343', '000'], shout: ['000', '343', '343', '000'], o: ['0'], frown: ['.0.', '0.0'], grin: ['0.0', '030'], flat: ['000'] },
        rows: ['......zsS', '....zshzS', '...zshszS', '...zhsszS', '.h.zssszS', '.z.z00szS', '.z.z000zs', '.z.zs00zs', '.z.zsszss', '..z.zhzss', '...z.zhss', '.....zsss', '.......zs', '......hsh', '..kkCchsh', 'kcckCCchk', 'kcckCCcck'],
      },
      X: {
        w: 11, cy: 4, fade: 1, eye: [2, 3], mouth: 6,
        mouths: { closed: ['000'], talk1: ['030'], talk2: ['333'], shout: ['333'], o: ['0'], frown: ['0'], grin: ['000'], flat: ['000'] },
        rows: ['...zsS', '.zshzS', '.zsszS', '.z00zS', '.zsszs', '..zsss', '...zss', '....hs', '.kCChs'],
      },
    },
    // GlayOS: her front view, a tall white pill of a head with a dark visor slot and one glowing eye, grey flaps at its
    // sides, hanging from a dark cabled neck. No mouth: the eye does the talking.
    glayos: {
      L: {
        w: 29, cy: 14, fade: 3, eye: [0, 12], mouth: null, oneEye: true,
        patch: [[18, 14, '3']],
        rows: [
          '............hHhHh..h.........', '............hHhHh..h.........', '............hHhHh.h..........', '............hHhHh.h..........', '...........zhhhhhz...........', '..........zsSSS',
          '........zssSSSS', '....zz.zsssssss', '....zz.zsssssss', '....zz.zsssss11', '....z..zssss100', '.......zssss100',
          '.......zssss100', '.......zssss100', '.......zssss100', '.......zssss100', '.......zssss100', '.......zssss100',
          '.......zssss100', '.......zssss100', '.......zssss100', '.......zssss100', '.......zssss100', '.......zssss100',
          '.......zsssss11', '.......zsssssss', '.......zsssssss', '........zssssss', '.........zzssss', '...........zzzz',
        ],
      },
      S: {
        w: 17, cy: 8, fade: 3, eye: [0, 6], mouth: null, oneEye: true,
        rows: ['......hhH', '......hhH', '......zhz', '.....zsSS', '.z.zsssss', 'zz.zsss11', 'z..zsss10', '...zsss10', '...zsss10', '...zsss10', '...zsss10', '...zsss10', '...zsss11', '...zsssss', '....zzsss', '......zzz', '.........'],
      },
      X: {
        w: 11, cy: 4, fade: 1, eye: [0, 4], mouth: null, oneEye: true,
        rows: ['....Hh', '...zzz', '..zsSS', '..zs11', '..zs10', '..zs10', '..zs11', '..zsss', '...zzz'],
      },
    },
    // Ken Kai, who made Roamies (not a look; no page shows him since the About page went): a textured dark fringe over faded sides,
    // and a hoodie with its drawstrings.
    ken: {
      L: {
        w: 29, cy: 14, fade: 5, eye: [2, 12], mouth: 18,
        patch: [[0, 10, 'hh.h'], [0, 16, 'h.hh'], [1, 9, 'hhhHhhh'], [7, 15, 'shh'], [8, 16, 'h']],
        rows: [
          '...............', '.........hhhhhh', '.......hhhhhhhh', '......hhhhHHhhh', '.....hhhhhhhhhh', '.....Hhhhhhhhhh',
          '.....HHhhhhhhhh', '.....HHhshhshhh', '.....HHssshssss', '.....Hsssssssss', '.....zsssssssss', '....zzsssssssss',
          '....zzsssssssss', '....zzsssssssss', '.....zsssssssss', '......sssssssss', '......sssssssss', '.......ssssssss',
          '.......ssssssss', '........sssssss', '..........sssss', '............sss', '............zss', '............zss',
          '........cccccCz', '.....CCCCCcccCc', '...CCCCCCCCCwCC', '..CCCCCCCCCCwCC', '.CCCCCCCCCCCwCC', 'CCCCCCCCCCCCkCC',
        ],
      },
      S: {
        w: 17, cy: 8, fade: 3, eye: [2, 8], mouth: 11,
        patch: [[0, 5, 'h.h'], [0, 10, 'h'], [4, 9, 'sh']],
        rows: ['.........', '....hhhhh', '...hhhHhh', '..Hhhhhhh', '..Hhhshhs', '..Hssssss', '..sssssss', '.zsssssss', '.zsssssss', '..sssssss', '..sssssss', '...ssssss', '....sssss', '......sss', '.......zs', '...CCcccz', 'CCCCCCCwC'],
      },
      X: {
        w: 11, cy: 4, fade: 1, eye: [1, 3], mouth: 5,
        patch: [[0, 3, 'h.hh']],
        rows: ['......', '.hhhhh', '.Hhshh', '.sssss', 'zsssss', '.sssss', '..ssss', '...zss', '..CCwC'],
      },
    },
  };
  // Mirror the half rows once. w is the whole width (odd, so there's a centre column).
  for (const who in ART) for (const sz in ART[who]) {
    const a = ART[who][sz], half = (a.w + 1) / 2;
    a.rows = a.rows.map((r) => (r.length === a.w ? r : r.length === half ? r + [...r.slice(0, -1)].reverse().join('') : (console.warn(`people.js: ${who} ${sz} row "${r}" is ${r.length} wide, not ${half} or ${a.w}`), r)));
    a.cx = half - 1;
    for (const [j, i, str] of a.patch ?? []) a.rows[j] = a.rows[j].slice(0, i) + str + a.rows[j].slice(i + str.length);
  }

  // Eyes, drawn for the viewer's-right eye and mirrored for the left. Each: open, wide, shut, happy, dizzy, sleepy.
  const EYES = {
    sarah: {
      L: { open: ['.000.', '04100', '.111.'], wide: ['.000.', '04100', '01100', '.000.'], shut: ['.....', '.....', '0000.'], happy: ['.....', '.000.', '0...0'], dizzy: ['0.0', '.0.', '0.0'], sleepy: ['.....', '.....', '.000.'] },
      S: { open: ['00', '40'], wide: ['00', '40', '00'], shut: ['..', '00'], happy: ['.0.', '0.0'], dizzy: ['0.0', '.0.'], sleepy: ['..', '00'] },
      X: { open: ['0', '0'], wide: ['0', '0'], shut: ['.', '0'], happy: ['0'], dizzy: ['0'], sleepy: ['.', '0'] },
    },
    rita: {
      L: { open: ['.22200', '00000.', '04110.', '01110.', '.222..'], wide: ['.22200', '00000.', '04110.', '01110.', '01110.', '.222..'], shut: ['......', '......', '....00', '00000.', '.0.0..'], happy: ['......', '......', '.000.0', '0...0.'], dizzy: ['0...0', '.0.0.', '..0..', '.0.0.', '0...0'], sleepy: ['......', '......', '......', '00000.', '....00'] },
      S: { open: ['00', '40'], wide: ['00', '40', '00'], shut: ['..', '00'], happy: ['.0.', '0.0'], dizzy: ['0.0', '.0.'], sleepy: ['..', '00'] },
      X: { open: ['0', '0'], wide: ['0', '0'], shut: ['.', '0'], happy: ['0'], dizzy: ['0'], sleepy: ['.', '0'] },
    },
    // Glowing slits in deep sockets, angled down to the middle.
    ultren: {
      L: { open: ['...44', '.4444', '4443.'], wide: ['..344', '44444', '44444', '.443.'], shut: ['...33', '333..'], happy: ['.....', '34444'], dizzy: ['3.3', '.4.', '3.3'], sleepy: ['.....', '33333'] },
      S: { open: ['.4', '44'], wide: ['44', '44'], shut: ['..', '33'], happy: ['..', '44'], dizzy: ['3.', '.3'], sleepy: ['..', '33'] },
      X: { open: ['4'], wide: ['4'], shut: ['3'], happy: ['4'], dizzy: ['4'], sleepy: ['3'] },
    },
    // One round eye, given as its right half from the centre column: a bright core in a glowing ring. It narrows
    // when angry and dims when sad, having no brows.
    glayos: {
      L: { open: ['44', '44', '44'], wide: ['43', '44', '44', '44', '43'], shut: ['..', '..', '33'], happy: ['..', '3.', '.3'], dizzy: ['3.', '.3', '3.'], sleepy: ['..', '..', '22'], angry: ['..', '44', '..'], sad: ['..', '..', '33', '22'] },
      S: { open: ['3', '4', '3'], wide: ['4', '4', '4', '4'], shut: ['.', '3'], happy: ['.', '4'], dizzy: ['3', '4'], sleepy: ['.', '.', '2'], angry: ['.', '4'], sad: ['.', '.', '3'] },
      X: { open: ['4'], wide: ['4'], shut: ['2'], happy: ['4'], dizzy: ['4'], sleepy: ['2'], angry: ['4'], sad: ['2'] },
    },
    ken: {
      L: { open: ['000', '040'], wide: ['000', '040', '000'], shut: ['...', '000'], happy: ['.0.', '0.0'], dizzy: ['0.0', '.0.', '0.0'], sleepy: ['...', '000'] },
      S: { open: ['0', '0'], wide: ['0', '0', '0'], shut: ['.', '0'], happy: ['0'], dizzy: ['0'], sleepy: ['.', '0'] },
      X: { open: ['0', '0'], wide: ['0', '0'], shut: ['.', '0'], happy: ['0'], dizzy: ['0'], sleepy: ['.', '0'] },
    },
    adrian: {
      L: { open: ['000', '040'], wide: ['000', '040', '000'], shut: ['...', '000'], happy: ['.0.', '0.0'], dizzy: ['0.0', '.0.', '0.0'], sleepy: ['...', '000'] },
      S: { open: ['0', '0'], wide: ['0', '0', '0'], shut: ['.', '0'], happy: ['0'], dizzy: ['0'], sleepy: ['.', '0'] },
      X: { open: ['0', '0'], wide: ['0', '0'], shut: ['.', '0'], happy: ['0'], dizzy: ['0'], sleepy: ['.', '0'] },
    },
  };
  // Mouths, centred: closed (a small smile), talk1, talk2 (open wider), shout, o, frown, grin, flat.
  const MOUTHS = {
    L: { closed: ['0..0', '.00.'], talk1: ['.00.', '.00.'], talk2: ['.00.', '0110', '0110', '.00.'], shout: ['.00.', '0110', '0110', '0110', '.00.'], o: ['.0.', '0.0', '.0.'], frown: ['.00.', '0..0'], grin: ['000000', '044440', '.0000.'], flat: ['000'] },
    S: { closed: ['0'], talk1: ['0', '0'], talk2: ['.0.', '000', '.0.'], shout: ['.0.', '000', '000', '.0.'], o: ['0'], frown: ['.0.', '0.0'], grin: ['0.0', '.0.'], flat: ['000'] },
    X: { closed: ['0'], talk1: ['0'], talk2: ['00'], shout: ['00'], o: ['0'], frown: ['0'], grin: ['00'], flat: ['0'] },
  };

  // A grid of levels around the figure. -1 is empty; fig marks the figure itself (outlined).
  const grid = (x0, y0, w, h) => ({ x0, y0, w, h, lv: new Int8Array(w * h).fill(-1), fig: new Uint8Array(w * h) });
  const at = (G, gx, gy) => { const x = gx - G.x0, y = gy - G.y0; return x < 0 || y < 0 || x >= G.w || y >= G.h ? -1 : y * G.w + x; };
  const set = (G, gx, gy, l, fig = 0) => { const i = at(G, gx, gy); if (i >= 0) { G.lv[i] = l; if (fig) G.fig[i] = 1; } };
  const get = (G, gx, gy) => { const i = at(G, gx, gy); return i < 0 ? -1 : G.lv[i]; };
  // Stamps rows of '0'-'4' ('.' leaves the cell) with their top-left at (gx, gy), or mirrored with their top-right there.
  const stamp = (G, rows, gx, gy, mirror = false) => rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) if (row[i] !== '.') set(G, mirror ? gx - i : gx + i, gy + j, +row[i]);
  });
  // Dark cells all round the figure: anything empty next to a figure cell (not along the faded bottom).
  function outline(G, ok) {
    const out = [];
    for (let y = 0; y < G.h; y++) for (let x = 0; x < G.w; x++) {
      const i = y * G.w + x;
      if (G.lv[i] >= 0) continue;
      const n = (dx, dy) => { const xx = x + dx, yy = y + dy; return xx >= 0 && yy >= 0 && xx < G.w && yy < G.h && G.fig[yy * G.w + xx]; };
      if ((n(1, 0) || n(-1, 0) || n(0, 1) || n(0, -1)) && ok(G.y0 + y)) out.push(i);
    }
    for (const i of out) G.lv[i] = 0;
  }
  const flush = (k, G) => { for (let y = 0; y < G.h; y++) for (let x = 0; x < G.w; x++) { const l = G.lv[y * G.w + x]; if (l >= 0) k.put(G.x0 + x, G.y0 + y, l); } };
  const spring = (st, want, k, c) => {
    const s = (st.swing ??= { x: 0, v: 0 }), dt = Math.min(0.05, st.dt ?? 0.016);
    s.v += ((want - s.x) * k - s.v * c) * dt; s.x += s.v * dt;
    return s.x;
  };

  const person = (who) => ({
    // Talking: the real voice when it's playing, else a made-up level while it talks.
    level(st) {
      if (st.mode === 'talk' && st.voice != null) return clamp(st.voice * 1.4, 0, 1);
      if (st.mode === 'talk') return clamp(0.5 + 0.5 * Math.sin(st.t * 13) * Math.abs(Math.sin(st.t * 3.1 + 1)), 0, 1);
      return 0;
    },
    // The body: cx, cy (cells) the body point, rad its radius in cells. k: { put, L, th }.
    body(k, cx, cy, rad, st) { flush(k, this.draw(k, Math.round(cx), Math.round(cy), st, rad >= 9 ? 'L' : 'S')); },
    // Pointer form: a pixel arrow tip at the hotspot (hx, hy), the head beside it.
    cursor(k, cx, cy, hx, hy, st) {
      const G = this.draw(k, cx + 2, cy + 2, st, 'X');
      const ARROW = ['4', '44', '444', '4444', '44', '.4'];
      ARROW.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] !== '.') set(G, hx + i, hy + j, 4, 1); });
      outline(G, () => true);
      flush(k, G);
    },

    draw(k, cx, cy, st, size) {
      const a = ART[who][size], t = st.t, lvl = this.level(st), A = st.act;
      // Body motion: a shake when upset, a droop asleep (the hop on hype is the kit's: by already has it, and a second
      // hop of our own at another rate made it stutter). Talking moves only the mouth, so the head and the speech
      // bubble beside it hold still while it speaks.
      const shake = A === 'upset' && st.actA % 0.9 < 0.32 ? Math.round(Math.sin(t * 48)) : 0;
      const droop = st.sleepy > 0.5 ? 1 : 0;
      const x0 = cx - a.cx + shake, y0 = cy - a.cy + droop;
      const G = grid(x0 - 3, y0 - 4, a.w + 6, a.rows.length + 8);
      // Swinging hair: against the way it moves, a little sway at rest, a toss on hype.
      const swing = spring(st, clamp(-(st.vx ?? 0) / 260, -2.5, 2.5) + Math.sin(t * 1.6) * 0.35 + (A === 'hype' ? Math.sin(st.actA * 6.5) * 1.2 : 0), 30, 6);
      const [tTop, tEnd] = a.tail ?? [0, 1];
      const fadeAt = a.rows.length - a.fade;
      a.rows.forEach((row, j) => {
        for (let i = 0; i < row.length; i++) {
          const ch = row[i];
          if (ch === '.' || ch === ' ') continue;
          // The bottom rows dissolve, more each row, like a projection fading out.
          if (j >= fadeAt && (j - fadeAt + 1) / (a.fade + 1) > (size === 'L' ? k.th(x0 + i, y0 + j) : ((i + j) & 1 ? 0.3 : 0.65))) continue;
          let dx = 0;
          if (SWING.has(ch)) { const u = clamp((j - tTop) / (tEnd - tTop), 0, 1); dx = Math.round(swing * u * u); }
          set(G, x0 + i + dx, y0 + j, LV[ch], 1);
        }
      });
      const c = { G, a, x: x0 + a.cx, y: y0, st, t, size, lvl };
      this.face(c);
      this.extra(c);
      outline(G, (gy) => gy < y0 + fadeAt);
      return G;
    },

    face(c) {
      const { G, a, x, y, st, size, lvl } = c;
      const lx = Math.round(clamp(st.look[0], -1, 1) * (size === 'L' ? 1.2 : 0.6)), ly = Math.round(clamp(st.look[1], -1, 1) * (size === 'L' ? 0.8 : 0.4));
      // With no mouth, the eye talks: it opens wide on the loud parts of the voice.
      const talks = a.mouth == null && st.mode === 'talk' && lvl > 0.45;
      const state = st.dizzy > 0.5 ? 'dizzy' : st.sleepy > 0.5 ? 'sleepy' : st.happy > 0.5 ? 'happy' : st.open < 0.35 && !talks ? 'shut' : st.wide > 0.5 || talks ? 'wide' : 'open';
      // With no brows (the one-eyed head), the eye itself narrows when angry and dims when sad.
      const E = (state === 'open' && a.oneEye && EYES[who][size][st.brow]) || EYES[who][size][state];
      const ex = a.eye[0], ey = y + a.eye[1] + ly - (state === 'wide' ? 1 : 0);
      stamp(G, E, x + ex + lx, ey);
      stamp(G, E, x - ex + lx, ey, true);
      // Brows (where no hair covers them), from the agent's pose or the act.
      const brow = st.brow;
      if (size !== 'X' && !a.oneEye && (brow || who === 'adrian' || who === 'ken')) {
        const by = ey - (size === 'L' ? 2 : 1) - (brow === 'raised' ? 1 : 0), bw = size === 'L' ? 4 : 2;
        for (const s of [1, -1]) for (let i = 0; i < bw; i++) {
          const bx = x + s * (ex + i) + lx;
          const yy = by + ((brow === 'angry' || brow === 'determined') && i === 0 ? 1 : brow === 'sad' && i === bw - 1 ? 1 : 0);
          if (get(G, bx, yy) < 2) continue;
          set(G, bx, yy, who === 'adrian' || who === 'ken' ? 1 : 2 - (brow ? 1 : 0));
        }
      }
      // Blush: when happy (Sarah).
      if (a.blush && st.happy > 0.5) for (const s of [1, -1]) {
        const bx = x + s * a.blush[0] + lx, by = y + a.blush[1] + ly;
        if (size === 'L') { set(G, bx, by, 2); set(G, bx - s, by, 2); } else set(G, bx, by, 2);
      }
      // No mouth (the one-eyed head): nothing more to draw; its eye opens wide on the loud parts instead (see eyeState).
      if (a.mouth == null) return;
      // Mouth: from the voice while it talks, else the pose or act.
      let mouth = st.mouth;
      // Between words, the voice's feeling shows (a frown when it's sad, an o when surprised…).
      if (st.mode === 'talk') mouth = lvl > 0.62 ? 'talk2' : lvl > 0.22 ? 'talk1' : st.rest && MOUTHS[size][st.rest] ? st.rest : 'closed';
      if (!mouth || !MOUTHS[size][mouth]) mouth = st.happy > 0.5 ? 'grin' : 'closed';
      if (st.sleepy > 0.5) mouth = size === 'L' ? 'o' : 'flat';
      const M = a.mouths?.[mouth] ?? MOUTHS[size][mouth];
      stamp(G, M, x + lx - Math.floor((M[0].length - 1) / 2), y + a.mouth + Math.max(0, ly));
    },

    extra(c) {
      const { G, a, x, y, st, t, size } = c;
      for (const [j, i, str, both] of a.over ?? []) for (let n = 0; n < str.length; n++) {
        set(G, x - a.cx + i + n, y + j, +str[n]);
        if (both) set(G, x + a.cx - i - n, y + j, +str[n]);
      }
      // Adrian's beard: a dark band round the jaw under the mouth, drawn after the mouth so the mouth stays clear.
      // Sarah's stud earring, on the side her hair's tucked.
      if (a.earring) { set(G, x + a.earring[0], y + a.earring[1], 4); }
      // Asleep: a small z rising beside the head.
      if (st.sleepy > 0.5 && size !== 'X') {
        const zx = x + (size === 'L' ? 12 : 7), zy = y + (size === 'L' ? 2 : 0) - (Math.floor(t * 1.5) % 2);
        stamp(G, size === 'L' ? ['444', '..4', '.4.', '4..', '444'] : ['44', '.4', '44'], zx, zy);
      }
    },
  });

  // ---------- Lightweight pseudo-3D expressive characters (Canvas2D, zero heavy meshes) ----------
  const TAU = Math.PI * 2;
  const vClamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const voiceLevel = (st) => {
    const t = st.t || 0;
    if (st.mode === 'talk' && st.voice != null) return vClamp(st.voice * 1.4, 0, 1);
    if (st.mode === 'talk') return vClamp(0.45 + 0.45 * Math.abs(Math.sin(t * 11)) * (0.55 + 0.45 * Math.abs(Math.sin(t * 3.1 + 1))), 0, 1);
    if (st.mode === 'listen') return vClamp(st.heard ?? (0.28 + 0.22 * Math.abs(Math.sin(t * 3.6))), 0, 1);
    if (st.mode === 'think') return 0.4;
    return 0;
  };
  const moodOf = (st) => {
    if (st.dizzy > 0.5) return 'dizzy';
    if (st.sleepy > 0.5) return 'sleepy';
    if (st.act === 'upset' || st.feel === 'angry' || st.feel === 'shout') return 'angry';
    if (st.act === 'hype' || st.happy > 0.5) return 'happy';
    if (st.wide > 0.5) return 'surprised';
    if (st.mode === 'think') return 'think';
    if (st.mode === 'listen') return 'listen';
    if (st.mode === 'talk') return 'talk';
    return 'idle';
  };
  const applyMx = (ctx, bx, by, env) => {
    if (!env.mx) return;
    ctx.translate(bx, by - env.mx.lift);
    ctx.rotate(env.mx.rot);
    ctx.scale(Math.max(env.mx.sx, 0.0001), Math.max(env.mx.sy, 0.0001));
    ctx.translate(-bx, -by);
  };
  const rrect = (ctx, x, y, w, h, rad) => {
    const rr = Math.min(rad, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  };
  const pointerTick = (ctx, bx, by, env, tipColor, baseColor) => {
    if (env.hx == null || env.hy == null) return;
    const dx = env.hx - bx, dy = env.hy - by, d = Math.hypot(dx, dy) || 1;
    const ux = dx / d, uy = dy / d, px = -uy, py = ux;
    const tipX = env.hx, tipY = env.hy;
    const baseX = tipX - ux * 8.5, baseY = tipY - uy * 8.5;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(baseX + px * 2.8, baseY + py * 2.8);
    ctx.lineTo(baseX - px * 2.8, baseY - py * 2.8);
    ctx.closePath();
    const tg = ctx.createLinearGradient(tipX, tipY, baseX, baseY);
    tg.addColorStop(0, tipColor); tg.addColorStop(1, baseColor);
    ctx.fillStyle = tg; ctx.fill();
  };
  const drawSleepZ = (ctx, x, y, r, t, color, isCursor, reduced) => {
    if (isCursor || reduced) return;
    ctx.save();
    ctx.font = `600 ${Math.max(9, Math.round(r * 0.36))}px "Geist Sans", sans-serif`;
    ctx.fillStyle = color;
    ctx.fillText('z', x, y - ((t * 14) % 10));
    ctx.restore();
  };
  const drawAura = (ctx, x, y, rad, rgbStr, alpha) => {
    const g = ctx.createRadialGradient(x, y, rad * 0.15, x, y, rad);
    g.addColorStop(0, `rgba(${rgbStr},${alpha})`);
    g.addColorStop(0.58, `rgba(${rgbStr},${alpha * 0.35})`);
    g.addColorStop(1, `rgba(${rgbStr},0)`);
    ctx.beginPath(); ctx.arc(x, y, rad, 0, TAU); ctx.fillStyle = g; ctx.fill();
  };
  const drawMouth = (ctx, x, y, s, mood, v, ink, fill) => {
    ctx.save();
    ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(1.3, s * 0.055);
    if (mood === 'talk') {
      const mh = Math.max(s * 0.045, s * (0.055 + v * 0.115));
      ctx.beginPath(); ctx.ellipse(x, y, s * 0.12, mh, 0, 0, TAU); ctx.fill();
      if (fill) { ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(x, y + mh * 0.25, s * 0.068, mh * 0.42, 0, 0, TAU); ctx.fill(); }
    } else if (mood === 'happy') {
      ctx.beginPath(); ctx.arc(x, y - s * 0.04, s * 0.12, Math.PI * 0.14, Math.PI * 0.86); ctx.stroke();
    } else if (mood === 'angry') {
      ctx.beginPath(); ctx.arc(x, y + s * 0.12, s * 0.11, Math.PI * 1.18, Math.PI * 1.82); ctx.stroke();
    } else if (mood === 'surprised') {
      ctx.beginPath(); ctx.ellipse(x, y, s * 0.06, s * 0.08, 0, 0, TAU); ctx.stroke();
    } else if (mood === 'think') {
      ctx.beginPath(); ctx.moveTo(x - s * 0.08, y + s * 0.01); ctx.lineTo(x + s * 0.085, y - s * 0.025); ctx.stroke();
    } else if (mood === 'sleepy') {
      ctx.beginPath(); ctx.arc(x, y, s * 0.04, 0, TAU); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(x - s * 0.09, y - s * 0.005);
      ctx.quadraticCurveTo(x, y + s * 0.075, x + s * 0.09, y - s * 0.01); ctx.stroke();
    }
    ctx.restore();
  };

  // 1. NOVA — sleek visor robot head w/ floating antenna & expressive LED face
  const drawNova = (ctx, bx, by, rad, st, env = {}) => {
    const t = st.t || 0, reduced = !!env.reduced, isCursor = env.form === 'cursor';
    const mood = moodOf(st), lvl = voiceLevel(st), angry = mood === 'angry', sleepy = mood === 'sleepy';
    const lx = vClamp(st.look?.[0] ?? 0, -1, 1), ly = vClamp(st.look?.[1] ?? 0, -1, 1);
    const r = isCursor ? Math.max(9.5, rad * 0.9) : rad * 1.1;
    const floatY = reduced ? 0 : Math.sin(t * 2.2) * r * 0.055;
    const cx = bx + (!reduced && angry ? Math.sin(t * 36) * r * 0.03 : 0), cy = by + floatY;
    const tilt = reduced ? 0 : lx * 0.1 + (mood === 'think' ? -0.09 : mood === 'listen' ? 0.07 : 0);
    const w = r * 2.02, h = r * 1.48;
    const eyeCol = angry ? '#FF5A52' : mood === 'happy' ? '#FFE27A' : '#FFD49A';

    ctx.save(); applyMx(ctx, bx, by, env);
    drawAura(ctx, cx, cy, r * 1.42, angry ? '255,90,82' : '255,212,154', sleepy ? 0.14 : 0.28);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(tilt);

    if (!isCursor) {
      const ay = -h * 0.5 - r * 0.24 - (reduced ? 0 : Math.sin(t * 3.5) * r * 0.035);
      ctx.strokeStyle = 'rgba(220,226,238,0.85)'; ctx.lineWidth = Math.max(1.4, r * 0.065); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -h * 0.48); ctx.lineTo(lx * r * 0.1, ay + r * 0.08); ctx.stroke();
      ctx.beginPath(); ctx.arc(lx * r * 0.1, ay, r * 0.11, 0, TAU);
      ctx.fillStyle = angry ? '#FF4D4D' : mood === 'talk' ? '#FFF1C9' : eyeCol; ctx.fill();
    }

    ctx.fillStyle = '#B8C2D4';
    rrect(ctx, -w * 0.58, -h * 0.19, r * 0.18, h * 0.38, r * 0.08); ctx.fill();
    rrect(ctx, w * 0.40, -h * 0.19, r * 0.18, h * 0.38, r * 0.08); ctx.fill();

    rrect(ctx, -w / 2, -h / 2, w, h, r * 0.46);
    const shell = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
    shell.addColorStop(0, '#FAFBFE'); shell.addColorStop(0.55, '#DCE2EC'); shell.addColorStop(1, '#8D98AC');
    ctx.fillStyle = shell; ctx.fill();
    ctx.lineWidth = Math.max(1.1, r * 0.04); ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.stroke();

    const vw = w * 0.80, vh = h * 0.62;
    rrect(ctx, -vw / 2 + lx * r * 0.04, -vh / 2 + ly * r * 0.03, vw, vh, r * 0.30);
    const vis = ctx.createLinearGradient(0, -vh / 2, 0, vh / 2);
    vis.addColorStop(0, '#1D2230'); vis.addColorStop(1, '#090B10');
    ctx.fillStyle = vis; ctx.fill();

    ctx.save(); rrect(ctx, -vw / 2 + lx * r * 0.04, -vh / 2 + ly * r * 0.03, vw, vh, r * 0.30); ctx.clip();
    ctx.beginPath(); ctx.ellipse(-vw * 0.22, -vh * 0.34, vw * 0.38, vh * 0.2, -0.35, 0, TAU);
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fill();
    ctx.restore();

    const ex = vw * 0.22, fx = lx * r * 0.14, fy = ly * r * 0.09 - r * 0.04;
    const open = st.open != null ? vClamp(st.open, 0, 1) : 1;
    ctx.fillStyle = eyeCol; ctx.strokeStyle = eyeCol; ctx.lineCap = 'round';
    [-1, 1].forEach((side) => {
      const x = fx + side * ex;
      if (mood === 'dizzy') {
        const d = r * 0.10; ctx.lineWidth = Math.max(1.5, r * 0.065);
        ctx.beginPath(); ctx.moveTo(x - d, fy - d); ctx.lineTo(x + d, fy + d); ctx.moveTo(x + d, fy - d); ctx.lineTo(x - d, fy + d); ctx.stroke();
      } else if (mood === 'happy') {
        ctx.lineWidth = Math.max(1.8, r * 0.08);
        ctx.beginPath(); ctx.arc(x, fy + r * 0.08, r * 0.13, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
      } else if (sleepy || open < 0.25) {
        ctx.lineWidth = Math.max(1.5, r * 0.065);
        ctx.beginPath(); ctx.moveTo(x - r * 0.12, fy + r * 0.02); ctx.lineTo(x + r * 0.12, fy + r * 0.02); ctx.stroke();
      } else if (mood === 'angry') {
        ctx.save(); ctx.translate(x, fy); ctx.rotate(side * -0.32);
        rrect(ctx, -r * 0.15, -r * 0.08, r * 0.30, r * 0.15, r * 0.06); ctx.fill();
        ctx.restore();
      } else if (mood === 'think') {
        rrect(ctx, x - r * 0.13, fy - (side < 0 ? r * 0.04 : r * 0.10), r * 0.26, side < 0 ? r * 0.09 : r * 0.20, r * 0.06); ctx.fill();
      } else {
        const eh = r * (mood === 'surprised' ? 0.28 : 0.23) * Math.max(0.25, open);
        rrect(ctx, x - r * 0.10, fy - eh / 2, r * 0.20, eh, r * 0.09); ctx.fill();
      }
    });

    const my = fy + r * 0.25;
    if (mood === 'talk') {
      for (let i = -2; i <= 2; i++) {
        const bh = Math.max(2, r * (0.045 + lvl * 0.14 * (1 - Math.abs(i) * 0.22)) * (0.7 + 0.3 * Math.abs(Math.sin(t * 14 + i))));
        rrect(ctx, fx + i * r * 0.12 - r * 0.032, my - bh / 2, r * 0.064, bh, r * 0.03); ctx.fill();
      }
    } else {
      drawMouth(ctx, fx, my, r * 0.85, mood, lvl, eyeCol, null);
    }
    if (sleepy) drawSleepZ(ctx, w * 0.56, -h * 0.35, r, t, '#FFE2A8', isCursor, reduced);
    ctx.restore();
    if (isCursor) pointerTick(ctx, cx, cy, env, '#FFF6DA', '#FFAE42');
    ctx.restore();
  };

  // 2. VEX — angular hexagonal stealth armor mask w/ glowing crimson slit eyes
  const drawVex = (ctx, bx, by, rad, st, env = {}) => {
    const t = st.t || 0, reduced = !!env.reduced, isCursor = env.form === 'cursor';
    const mood = moodOf(st), lvl = voiceLevel(st), angry = mood === 'angry', sleepy = mood === 'sleepy';
    const lx = vClamp(st.look?.[0] ?? 0, -1, 1), ly = vClamp(st.look?.[1] ?? 0, -1, 1);
    const r = isCursor ? Math.max(9.5, rad * 0.92) : rad * 1.12;
    const cx = bx + (!reduced && angry ? Math.sin(t * 42) * r * 0.035 : 0);
    const cy = by + (reduced ? 0 : Math.sin(t * 2.1) * r * 0.045);
    const tilt = reduced ? 0 : lx * 0.12 + (mood === 'think' ? 0.08 : 0);
    const red = angry ? '#FF2A3E' : mood === 'happy' ? '#FF9F43' : '#FF4757';

    const maskPath = (s) => {
      ctx.beginPath();
      ctx.moveTo(0, -s * 1.06); ctx.lineTo(s * 0.88, -s * 0.52); ctx.lineTo(s * 0.96, s * 0.10);
      ctx.lineTo(s * 0.58, s * 0.78); ctx.lineTo(0, s * 1.02); ctx.lineTo(-s * 0.58, s * 0.78);
      ctx.lineTo(-s * 0.96, s * 0.10); ctx.lineTo(-s * 0.88, -s * 0.52); ctx.closePath();
    };

    ctx.save(); applyMx(ctx, bx, by, env);
    drawAura(ctx, cx, cy, r * (1.48 + lvl * 0.22), '255,59,78', sleepy ? 0.16 : angry ? 0.48 : 0.30);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(tilt);

    if (!isCursor) {
      const fOff = r * (0.04 + lvl * 0.08);
      ctx.strokeStyle = `rgba(255,71,87,${0.48 + lvl * 0.4})`; ctx.lineWidth = Math.max(1.4, r * 0.055);
      [-1, 1].forEach((side) => {
        ctx.beginPath(); ctx.moveTo(side * (r * 0.98 + fOff), -r * 0.38); ctx.lineTo(side * (r * 1.18 + fOff), -r * 0.05); ctx.lineTo(side * (r * 0.98 + fOff), r * 0.32); ctx.stroke();
      });
    }

    maskPath(r);
    const body = ctx.createLinearGradient(-r * 0.7, -r, r * 0.7, r);
    body.addColorStop(0, '#414756'); body.addColorStop(0.42, '#1A1D26'); body.addColorStop(1, '#090A0E');
    ctx.fillStyle = body; ctx.fill();
    ctx.lineWidth = Math.max(1.3, r * 0.05); ctx.strokeStyle = angry ? '#FF5A67' : 'rgba(255,71,87,0.72)'; ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, -r * 1.02); ctx.lineTo(0, -r * 0.25);
    ctx.moveTo(-r * 0.75, -r * 0.42); ctx.lineTo(0, -r * 0.14); ctx.lineTo(r * 0.75, -r * 0.42); ctx.stroke();

    const fx = lx * r * 0.12, fy = ly * r * 0.08 - r * 0.06;
    const open = st.open != null ? vClamp(st.open, 0, 1) : 1;
    ctx.fillStyle = red; ctx.strokeStyle = red; ctx.lineCap = 'round';
    ctx.shadowColor = red; ctx.shadowBlur = angry ? 10 : 6;
    [-1, 1].forEach((side) => {
      const ex = fx + side * r * 0.36;
      if (mood === 'dizzy') {
        const d = r * 0.10; ctx.lineWidth = Math.max(1.5, r * 0.06);
        ctx.beginPath(); ctx.moveTo(ex - d, fy - d); ctx.lineTo(ex + d, fy + d); ctx.moveTo(ex + d, fy - d); ctx.lineTo(ex - d, fy + d); ctx.stroke();
      } else if (mood === 'happy') {
        ctx.lineWidth = Math.max(1.8, r * 0.08);
        ctx.beginPath(); ctx.arc(ex, fy + r * 0.08, r * 0.14, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
      } else if (sleepy || open < 0.25) {
        ctx.lineWidth = Math.max(1.5, r * 0.06);
        ctx.beginPath(); ctx.moveTo(ex - r * 0.16, fy); ctx.lineTo(ex + r * 0.16, fy); ctx.stroke();
      } else {
        const slant = angry ? 0.18 : mood === 'think' ? (side > 0 ? 0.14 : 0.02) : mood === 'surprised' ? -0.02 : 0.10;
        const eh = r * (mood === 'surprised' ? 0.19 : angry ? 0.10 : 0.13);
        ctx.beginPath();
        ctx.moveTo(ex - side * r * 0.20, fy + eh * 0.5 - r * slant);
        ctx.lineTo(ex + side * r * 0.20, fy - eh * 0.4 + r * slant);
        ctx.lineTo(ex + side * r * 0.16, fy + eh * 0.75 + r * slant);
        ctx.lineTo(ex - side * r * 0.18, fy + eh * 1.1 - r * slant);
        ctx.closePath(); ctx.fill();
      }
    });
    ctx.shadowBlur = 0;

    const my = fy + r * 0.46;
    if (mood === 'talk') {
      const mh = Math.max(2, r * (0.05 + lvl * 0.18));
      ctx.beginPath();
      ctx.moveTo(fx - r * 0.28, my - mh * 0.3); ctx.lineTo(fx, my - mh); ctx.lineTo(fx + r * 0.28, my - mh * 0.3);
      ctx.lineTo(fx + r * 0.18, my + mh * 0.65); ctx.lineTo(fx, my + mh); ctx.lineTo(fx - r * 0.18, my + mh * 0.65);
      ctx.closePath(); ctx.fillStyle = red; ctx.fill();
    } else if (mood === 'angry') {
      ctx.strokeStyle = red; ctx.lineWidth = Math.max(1.5, r * 0.065);
      ctx.beginPath(); ctx.moveTo(fx - r * 0.26, my + r * 0.08); ctx.lineTo(fx, my - r * 0.08); ctx.lineTo(fx + r * 0.26, my + r * 0.08); ctx.stroke();
    } else if (mood === 'happy') {
      ctx.strokeStyle = red; ctx.lineWidth = Math.max(1.5, r * 0.065);
      ctx.beginPath(); ctx.moveTo(fx - r * 0.24, my - r * 0.06); ctx.quadraticCurveTo(fx, my + r * 0.14, fx + r * 0.24, my - r * 0.06); ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(255,90,103,0.7)'; ctx.lineWidth = Math.max(1.3, r * 0.05);
      ctx.beginPath(); ctx.moveTo(fx - r * 0.20, my); ctx.lineTo(fx + r * 0.20, my); ctx.stroke();
    }
    if (sleepy) drawSleepZ(ctx, r * 0.72, -r * 0.68, r, t, '#FF8A96', isCursor, reduced);
    ctx.restore();
    if (isCursor) pointerTick(ctx, cx, cy, env, '#FFB4BA', '#FF3B4E');
    ctx.restore();
  };

  // 3. LUMA — Siri/cloud-inspired rose-peach glass petal pillow w/ cute big eyes & blush
  const drawLuma = (ctx, bx, by, rad, st, env = {}) => {
    const t = st.t || 0, reduced = !!env.reduced, isCursor = env.form === 'cursor';
    const mood = moodOf(st), lvl = voiceLevel(st), angry = mood === 'angry', sleepy = mood === 'sleepy';
    const lx = vClamp(st.look?.[0] ?? 0, -1, 1), ly = vClamp(st.look?.[1] ?? 0, -1, 1);
    const r = isCursor ? Math.max(9.5, rad * 0.92) : rad * 1.1;
    const bounce = mood === 'happy' && !reduced ? Math.abs(Math.sin(t * 5.6)) * r * 0.1 : 0;
    const cx = bx + (!reduced && angry ? Math.sin(t * 32) * r * 0.03 : 0);
    const cy = by + (reduced ? 0 : Math.sin(t * 2.4) * r * 0.05) - bounce;

    const cloudPath = (s) => {
      const m = reduced ? 0 : Math.sin(t * 2.8) * s * 0.04;
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.88 - m);
      ctx.bezierCurveTo(s * 0.72, -s * 1.02, s * 1.12, -s * 0.42, s * 1.02 + m, s * 0.08);
      ctx.bezierCurveTo(s * 1.08, s * 0.72, s * 0.62, s * 0.98, 0, s * 0.92 + m * 0.5);
      ctx.bezierCurveTo(-s * 0.62, s * 0.98, -s * 1.08, s * 0.72, -s * 1.02 - m, s * 0.08);
      ctx.bezierCurveTo(-s * 1.12, -s * 0.42, -s * 0.72, -s * 1.02, 0, -s * 0.88 - m);
      ctx.closePath();
    };

    ctx.save(); applyMx(ctx, bx, by, env);
    drawAura(ctx, cx, cy, r * (1.48 + lvl * 0.2), angry ? '255,95,120' : '255,148,194', sleepy ? 0.18 : 0.34);
    ctx.save(); ctx.translate(cx, cy);
    if (!reduced) ctx.rotate(lx * 0.10 + (mood === 'happy' ? Math.sin(t * 5.6) * 0.07 : 0));

    cloudPath(r * (1 + lvl * 0.05));
    const body = ctx.createRadialGradient(-r * 0.28, -r * 0.36, r * 0.1, 0, 0, r * 1.18);
    if (angry) {
      body.addColorStop(0, '#FFF0F2'); body.addColorStop(0.45, '#FF6F91'); body.addColorStop(1, '#B3264D');
    } else {
      body.addColorStop(0, '#FFF8FB'); body.addColorStop(0.42, '#FFB3D1'); body.addColorStop(0.82, '#FF8F9E'); body.addColorStop(1, '#D86399');
    }
    ctx.fillStyle = body; ctx.fill();
    ctx.lineWidth = Math.max(1.2, r * 0.045); ctx.strokeStyle = 'rgba(255,240,248,0.88)'; ctx.stroke();

    ctx.beginPath(); ctx.ellipse(-r * 0.32, -r * 0.46, r * 0.34, r * 0.14, -0.42, 0, TAU);
    ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.fill();

    const fx = lx * r * 0.15, fy = ly * r * 0.10;
    ctx.fillStyle = angry ? 'rgba(255,60,90,0.45)' : 'rgba(255,95,145,0.34)';
    ctx.beginPath(); ctx.ellipse(fx - r * 0.44, fy + r * 0.14, r * 0.15, r * 0.08, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(fx + r * 0.44, fy + r * 0.14, r * 0.15, r * 0.08, 0, 0, TAU); ctx.fill();

    const ink = '#2F1528';
    const open = st.open != null ? vClamp(st.open, 0, 1) : 1;
    ctx.fillStyle = ink; ctx.strokeStyle = ink; ctx.lineCap = 'round';
    [-1, 1].forEach((side) => {
      const ex = fx + side * r * 0.30, ey = fy - r * 0.06;
      if (mood === 'dizzy') {
        const d = r * 0.10; ctx.lineWidth = Math.max(1.5, r * 0.06);
        ctx.beginPath(); ctx.moveTo(ex - d, ey - d); ctx.lineTo(ex + d, ey + d); ctx.moveTo(ex + d, ey - d); ctx.lineTo(ex - d, ey + d); ctx.stroke();
      } else if (mood === 'happy') {
        ctx.lineWidth = Math.max(2, r * 0.082);
        ctx.beginPath(); ctx.arc(ex, ey + r * 0.06, r * 0.13, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
      } else if (sleepy || open < 0.25) {
        ctx.lineWidth = Math.max(1.6, r * 0.06);
        ctx.beginPath(); ctx.moveTo(ex - r * 0.12, ey + r * 0.02); ctx.quadraticCurveTo(ex, ey + r * 0.09, ex + r * 0.12, ey + r * 0.02); ctx.stroke();
      } else {
        const rx = r * 0.115, ry = r * (mood === 'surprised' ? 0.17 : 0.145) * Math.max(0.25, open);
        ctx.beginPath(); ctx.ellipse(ex, ey, rx, ry, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.arc(ex - rx * 0.32, ey - ry * 0.34, rx * 0.38, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.arc(ex + rx * 0.25, ey + ry * 0.30, rx * 0.18, 0, TAU); ctx.fill();
        ctx.fillStyle = ink;
        if (mood === 'angry') {
          ctx.lineWidth = Math.max(1.5, r * 0.055);
          ctx.beginPath(); ctx.moveTo(ex - side * r * 0.11, ey - r * 0.16); ctx.lineTo(ex + side * r * 0.12, ey - r * 0.26); ctx.stroke();
        }
      }
    });

    drawMouth(ctx, fx, fy + r * 0.22, r * 0.88, mood, lvl, ink, '#FF6F91');
    if (sleepy) drawSleepZ(ctx, r * 0.72, -r * 0.62, r, t, '#FFF0F6', isCursor, reduced);
    ctx.restore();
    if (isCursor) pointerTick(ctx, cx, cy, env, '#FFF0F6', '#FF7EB6');
    ctx.restore();
  };

  // 4. KAI — playful cosmic alien w/ teardrop head & two bobbing reactive antennae orbs
  const drawKai = (ctx, bx, by, rad, st, env = {}) => {
    const t = st.t || 0, reduced = !!env.reduced, isCursor = env.form === 'cursor';
    const mood = moodOf(st), lvl = voiceLevel(st), angry = mood === 'angry', sleepy = mood === 'sleepy';
    const lx = vClamp(st.look?.[0] ?? 0, -1, 1), ly = vClamp(st.look?.[1] ?? 0, -1, 1);
    const r = isCursor ? Math.max(9.5, rad * 0.92) : rad * 1.1;
    const cx = bx + (!reduced && angry ? Math.sin(t * 36) * r * 0.03 : 0);
    const cy = by + (reduced ? 0 : Math.sin(t * 2.5) * r * 0.05);

    const headPath = (s) => {
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.90);
      ctx.bezierCurveTo(s * 0.88, -s * 0.92, s * 1.05, -s * 0.12, s * 0.80, s * 0.36);
      ctx.bezierCurveTo(s * 0.56, s * 0.86, s * 0.28, s * 0.98, 0, s * 0.98);
      ctx.bezierCurveTo(-s * 0.28, s * 0.98, -s * 0.56, s * 0.86, -s * 0.80, s * 0.36);
      ctx.bezierCurveTo(-s * 1.05, -s * 0.12, -s * 0.88, -s * 0.92, 0, -s * 0.90);
      ctx.closePath();
    };

    ctx.save(); applyMx(ctx, bx, by, env);
    drawAura(ctx, cx, cy, r * (1.46 + lvl * 0.2), angry ? '255,95,120' : '124,92,255', sleepy ? 0.16 : 0.34);
    ctx.save(); ctx.translate(cx, cy);
    if (!reduced) ctx.rotate(lx * 0.12 + (mood === 'think' ? -0.10 : 0));

    if (!isCursor) {
      const droop = sleepy ? 0.38 : angry ? 0.25 : mood === 'happy' ? -0.18 : 0;
      const wig = reduced ? 0 : Math.sin(t * (mood === 'happy' ? 7 : 3)) * r * 0.07;
      ctx.strokeStyle = angry ? '#FF879C' : '#A78BFA'; ctx.lineWidth = Math.max(1.6, r * 0.07); ctx.lineCap = 'round';
      [-1, 1].forEach((side) => {
        const ax = side * (r * 0.56 + (angry ? r * 0.12 : 0)) + wig * side;
        const ay = -r * 1.24 + droop * r * 0.75;
        ctx.beginPath(); ctx.moveTo(side * r * 0.30, -r * 0.74);
        ctx.quadraticCurveTo(side * r * 0.48, -r * 1.02 + droop * r * 0.4, ax, ay); ctx.stroke();
        ctx.beginPath(); ctx.arc(ax, ay, r * (0.14 + (mood === 'talk' ? lvl * 0.04 : 0)), 0, TAU);
        ctx.fillStyle = angry ? '#FF5E7E' : '#C4B5FD'; ctx.fill();
        ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(ax - r * 0.04, ay - r * 0.04, r * 0.045, 0, TAU); ctx.fill();
      });
    }

    headPath(r);
    const body = ctx.createRadialGradient(-r * 0.28, -r * 0.38, r * 0.08, 0, 0, r * 1.15);
    if (angry) {
      body.addColorStop(0, '#FFE4EE'); body.addColorStop(0.45, '#B83280'); body.addColorStop(1, '#2D1038');
    } else {
      body.addColorStop(0, '#EAE4FF'); body.addColorStop(0.40, '#8B6EFF'); body.addColorStop(0.84, '#4338CA'); body.addColorStop(1, '#1E1B4B');
    }
    ctx.fillStyle = body; ctx.fill();
    ctx.lineWidth = Math.max(1.2, r * 0.045); ctx.strokeStyle = 'rgba(221,214,254,0.82)'; ctx.stroke();

    const fx = lx * r * 0.14, fy = ly * r * 0.08;
    const open = st.open != null ? vClamp(st.open, 0, 1) : 1;
    [-1, 1].forEach((side) => {
      const ex = fx + side * r * 0.34, ey = fy - r * 0.06;
      if (mood === 'dizzy') {
        ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = Math.max(1.6, r * 0.06);
        const d = r * 0.11; ctx.beginPath(); ctx.moveTo(ex - d, ey - d); ctx.lineTo(ex + d, ey + d); ctx.moveTo(ex + d, ey - d); ctx.lineTo(ex - d, ey + d); ctx.stroke();
      } else if (mood === 'happy') {
        ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = Math.max(2, r * 0.082); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(ex, ey + r * 0.06, r * 0.14, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
      } else if (sleepy || open < 0.25) {
        ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = Math.max(1.6, r * 0.06); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(ex - r * 0.14, ey + r * 0.02); ctx.lineTo(ex + r * 0.14, ey + r * 0.02); ctx.stroke();
      } else {
        ctx.save(); ctx.translate(ex, ey); ctx.rotate(side * (angry ? 0.42 : 0.26));
        ctx.fillStyle = '#0F0D24';
        ctx.beginPath(); ctx.ellipse(0, 0, r * 0.20, r * (angry ? 0.12 : 0.155) * Math.max(0.25, open), 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(-r * 0.055, -r * 0.045, r * 0.06, 0, TAU); ctx.fill();
        ctx.restore();
      }
    });

    drawMouth(ctx, fx, fy + r * 0.36, r * 0.85, mood, lvl, '#FFFFFF', '#A78BFA');
    if (sleepy) drawSleepZ(ctx, r * 0.72, -r * 0.56, r, t, '#EAE4FF', isCursor, reduced);
    ctx.restore();
    if (isCursor) pointerTick(ctx, cx, cy, env, '#EAE4FF', '#7C5CFF');
    ctx.restore();
  };

  // 5. MIRA — Google Mini / Claude-agent inspired frosted pebble pill w/ orbiting voice dots
  const drawMira = (ctx, bx, by, rad, st, env = {}) => {
    const t = st.t || 0, reduced = !!env.reduced, isCursor = env.form === 'cursor';
    const mood = moodOf(st), lvl = voiceLevel(st), angry = mood === 'angry', sleepy = mood === 'sleepy';
    const lx = vClamp(st.look?.[0] ?? 0, -1, 1), ly = vClamp(st.look?.[1] ?? 0, -1, 1);
    const r = isCursor ? Math.max(9.5, rad * 0.9) : rad * 1.1;
    const cx = bx + (!reduced && angry ? Math.sin(t * 34) * r * 0.025 : 0);
    const cy = by + (reduced ? 0 : Math.sin(t * 2.0) * r * 0.04);
    const w = r * 2.12, h = r * 1.24;

    ctx.save(); applyMx(ctx, bx, by, env);
    drawAura(ctx, cx, cy, r * (1.42 + lvl * 0.18), angry ? '255,107,107' : '52,211,153', sleepy ? 0.14 : 0.28);
    ctx.save(); ctx.translate(cx, cy);
    if (!reduced) ctx.rotate(lx * 0.08 + (mood === 'think' ? 0.06 : 0));

    if (!isCursor) {
      [-1, 0, 1].forEach((i) => {
        const dx = i * r * 0.36;
        const dy = -h * 0.5 - r * 0.26 + (reduced ? 0 : mood === 'talk' ? -lvl * r * 0.2 * (0.5 + 0.5 * Math.abs(Math.sin(t * 14 + i * 1.2))) : Math.sin(t * 3 + i * 1.1) * r * 0.06);
        ctx.beginPath(); ctx.arc(dx, dy, Math.max(2, r * (mood === 'talk' ? 0.085 + lvl * 0.03 : 0.075)), 0, TAU);
        ctx.fillStyle = angry ? '#FF8787' : i === 0 ? '#E6FCF5' : '#34D399'; ctx.fill();
      });
    }

    rrect(ctx, -w / 2, -h / 2, w, h, h * 0.5);
    const body = ctx.createLinearGradient(-w * 0.3, -h * 0.6, w * 0.3, h * 0.7);
    if (angry) {
      body.addColorStop(0, '#FFF1F1'); body.addColorStop(0.45, '#FF8787'); body.addColorStop(1, '#7A1C1C');
    } else {
      body.addColorStop(0, '#F0FDF9'); body.addColorStop(0.38, '#5CE1B2'); body.addColorStop(0.84, '#0D6E52'); body.addColorStop(1, '#062C22');
    }
    ctx.fillStyle = body; ctx.fill();
    ctx.lineWidth = Math.max(1.2, r * 0.045); ctx.strokeStyle = 'rgba(230,252,245,0.88)'; ctx.stroke();

    ctx.beginPath(); ctx.ellipse(-w * 0.16, -h * 0.28, w * 0.28, h * 0.12, -0.1, 0, TAU);
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fill();

    const ink = '#062B20';
    const fx = lx * r * 0.15, fy = ly * r * 0.08;
    const open = st.open != null ? vClamp(st.open, 0, 1) : 1;
    ctx.fillStyle = ink; ctx.strokeStyle = ink; ctx.lineCap = 'round';
    [-1, 1].forEach((side) => {
      const ex = fx + side * r * 0.36, ey = fy - r * 0.06;
      if (mood === 'dizzy') {
        const d = r * 0.09; ctx.lineWidth = Math.max(1.5, r * 0.06);
        ctx.beginPath(); ctx.moveTo(ex - d, ey - d); ctx.lineTo(ex + d, ey + d); ctx.moveTo(ex + d, ey - d); ctx.lineTo(ex - d, ey + d); ctx.stroke();
      } else if (mood === 'happy') {
        ctx.lineWidth = Math.max(1.8, r * 0.075);
        ctx.beginPath(); ctx.arc(ex, ey + r * 0.05, r * 0.12, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
      } else if (sleepy || open < 0.25) {
        ctx.lineWidth = Math.max(1.5, r * 0.058);
        ctx.beginPath(); ctx.moveTo(ex - r * 0.12, ey); ctx.lineTo(ex + r * 0.12, ey); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.arc(ex, ey, r * (mood === 'surprised' ? 0.135 : 0.105), 0, TAU); ctx.fill();
        ctx.fillStyle = '#E6FCF5'; ctx.beginPath(); ctx.arc(ex - r * 0.032, ey - r * 0.035, r * 0.036, 0, TAU); ctx.fill();
        ctx.fillStyle = ink;
      }
      ctx.lineWidth = Math.max(1.3, r * 0.048);
      if (mood === 'angry') {
        ctx.beginPath(); ctx.moveTo(ex - side * r * 0.11, ey - r * 0.17); ctx.lineTo(ex + side * r * 0.11, ey - r * 0.25); ctx.stroke();
      } else if (mood === 'think' && side > 0) {
        ctx.beginPath(); ctx.moveTo(ex - r * 0.10, ey - r * 0.24); ctx.lineTo(ex + r * 0.10, ey - r * 0.20); ctx.stroke();
      }
    });

    drawMouth(ctx, fx, fy + r * 0.24, r * 0.85, mood, lvl, ink, '#34D399');
    if (sleepy) drawSleepZ(ctx, w * 0.50, -h * 0.45, r, t, '#E6FCF5', isCursor, reduced);
    ctx.restore();
    if (isCursor) pointerTick(ctx, cx, cy, env, '#E6FCF5', '#34D399');
    ctx.restore();
  };

  // 6. JARVIS — transparent MCU Avengers holographic neural matrix (circuit filaments, core vortex, tilted tracks)
  // Precomputed once at load so 60fps rendering uses near-zero CPU/RAM.
  const J_SEED = (() => { let s = 13379; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; })();
  const makeShellPaths = (count, rMin, rMax, steps, jagged) => {
    const out = [];
    for (let i = 0; i < count; i++) {
      const a0 = J_SEED() * TAU;
      const pts = [];
      let r = rMin + J_SEED() * (rMax - rMin);
      let a = a0;
      for (let k = 0; k < steps; k++) {
        pts.push([Math.cos(a) * r, Math.sin(a) * r]);
        a += (J_SEED() - 0.35) * jagged;
        r = vClamp(r + (J_SEED() - 0.5) * 0.14, rMin * 0.85, rMax * 1.08);
      }
      out.push({ pts, w: 0.45 + J_SEED() * 0.75, alpha: 0.32 + J_SEED() * 0.62, spark: J_SEED() > 0.45 });
    }
    return out;
  };
  const J_INNER = makeShellPaths(34, 0.16, 0.56, 7, 0.62);
  const J_OUTER = makeShellPaths(38, 0.62, 1.06, 6, 0.48);
  const J_SPOKES = Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * TAU + (J_SEED() - 0.5) * 0.18;
    const r0 = 0.56 + J_SEED() * 0.24;
    const r1 = r0 + 0.18 + J_SEED() * 0.36;
    return { a, r0, r1, jog: (J_SEED() - 0.5) * 0.24, alpha: 0.28 + J_SEED() * 0.58, dot: J_SEED() > 0.35 };
  });
  const J_NODES = Array.from({ length: 42 }, () => {
    const a = J_SEED() * TAU;
    const d = 0.12 + Math.pow(J_SEED(), 0.7) * 0.98;
    return { a, d, r: 0.6 + J_SEED() * 1.35, ph: J_SEED() * TAU, spd: 1.5 + J_SEED() * 3.2 };
  });

  const drawJarvis = (ctx, bx, by, rad, st, env = {}) => {
    const t = st.t || 0, reduced = !!env.reduced, isCursor = env.form === 'cursor';
    const mood = moodOf(st), lvl = voiceLevel(st), angry = mood === 'angry', sleepy = mood === 'sleepy';
    const lx = vClamp(st.look?.[0] ?? 0, -1, 1), ly = vClamp(st.look?.[1] ?? 0, -1, 1);
    const r = isCursor ? Math.max(10, rad * 0.95) : rad * 1.12;
    const pulse = reduced ? 1 : 1 + Math.sin(t * (mood === 'talk' ? 8.5 : 2.6)) * 0.028 + lvl * 0.075;
    const sr = r * pulse;
    const cx = bx + (!reduced && angry ? Math.sin(t * 42) * r * 0.03 : 0);
    const cy = by + (reduced ? 0 : Math.sin(t * 2.0) * r * 0.035);
    const rot = reduced ? 0.35 : t * (mood === 'think' ? 0.72 : mood === 'talk' ? 0.42 : sleepy ? 0.08 : 0.18);
    const dim = sleepy ? 0.55 : 1;

    const cCore = angry ? '255,140,90' : '255,232,165';
    const cMid = angry ? '255,70,40' : '255,148,28';
    const cDeep = angry ? '195,28,18' : '212,92,8';

    ctx.save();
    applyMx(ctx, bx, by, env);
    ctx.translate(cx, cy);

    // Subtle dark-warm inner atmospheric veil (NOT opaque — stays hollow & holographic)
    const veil = ctx.createRadialGradient(0, 0, sr * 0.05, 0, 0, sr * 1.48);
    veil.addColorStop(0, `rgba(${cCore},${(0.46 + lvl * 0.22) * dim})`);
    veil.addColorStop(0.24, `rgba(${cMid},${(0.28 + lvl * 0.18) * dim})`);
    veil.addColorStop(0.62, `rgba(${cDeep},${0.14 * dim})`);
    veil.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.beginPath(); ctx.arc(0, 0, sr * 1.48, 0, TAU); ctx.fillStyle = veil; ctx.fill();

    // Pure additive holographic light compositing
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';

    const drawPaths = (paths, angle, scale, lwBase, col) => {
      ctx.save(); ctx.rotate(angle);
      for (let i = 0; i < paths.length; i++) {
        const p = paths[i];
        ctx.beginPath();
        for (let k = 0; k < p.pts.length; k++) {
          const x = p.pts[k][0] * scale, y = p.pts[k][1] * scale;
          if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = `rgba(${col},${p.alpha * dim})`;
        ctx.lineWidth = Math.max(0.55, lwBase * p.w);
        ctx.stroke();
        if (p.spark && !isCursor) {
          const tip = p.pts[p.pts.length - 1];
          ctx.fillStyle = `rgba(255,244,205,${p.alpha * 0.9 * dim})`;
          ctx.beginPath(); ctx.arc(tip[0] * scale, tip[1] * scale, Math.max(0.75, sr * 0.028), 0, TAU); ctx.fill();
        }
      }
      ctx.restore();
    };

    // Layer 1: Outer radial circuit spikes & blueprint telemetry arcs (counter-rotating)
    if (!isCursor) {
      ctx.save(); ctx.rotate(-rot * 0.65);
      for (let i = 0; i < J_SPOKES.length; i++) {
        const sp = J_SPOKES[i];
        const x0 = Math.cos(sp.a) * sp.r0 * sr, y0 = Math.sin(sp.a) * sp.r0 * sr;
        const rm = (sp.r0 + sp.r1) * 0.5 * sr;
        const xm = Math.cos(sp.a + sp.jog * 0.35) * rm, ym = Math.sin(sp.a + sp.jog * 0.35) * rm;
        const x1 = Math.cos(sp.a + sp.jog * 0.6) * sp.r1 * sr, y1 = Math.sin(sp.a + sp.jog * 0.6) * sp.r1 * sr;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(xm, ym); ctx.lineTo(x1, y1);
        ctx.strokeStyle = `rgba(${cMid},${sp.alpha * (0.72 + lvl * 0.35) * dim})`;
        ctx.lineWidth = Math.max(0.55, sr * 0.022);
        ctx.stroke();
        if (sp.dot) {
          ctx.fillStyle = `rgba(255,238,185,${sp.alpha * dim})`;
          ctx.beginPath(); ctx.arc(x1, y1, Math.max(0.7, sr * 0.026), 0, TAU); ctx.fill();
        }
      }
      // Broken outer concentric arc brackets
      [
        [sr * 0.94, 0.2, 1.45, 0.62], [sr * 0.94, 2.0, 3.3, 0.5], [sr * 0.94, 4.1, 5.7, 0.68],
        [sr * 1.12, 0.85, 2.35, 0.38], [sr * 1.12, 3.6, 5.2, 0.42],
      ].forEach(([ar, s0, s1, aa]) => {
        ctx.beginPath(); ctx.arc(0, 0, ar, s0, s1);
        ctx.strokeStyle = `rgba(${cMid},${aa * dim})`;
        ctx.lineWidth = Math.max(0.7, sr * 0.028);
        ctx.stroke();
      });
      ctx.restore();
    }

    // Layer 2: Outer tangled neural/circuit filament web
    drawPaths(J_OUTER, rot * 0.85, sr, sr * 0.028, cMid);
    // Layer 3: Inner dense golden filament shell
    drawPaths(J_INNER, -rot * 1.35, sr, sr * 0.030, cCore);

    // Layer 4: Signature MCU tilted equator & diagonal energy ring tracks
    ctx.save();
    ctx.rotate(0.18 * Math.sin(rot * 0.7) + lx * 0.14);
    ctx.beginPath(); ctx.ellipse(0, 0, sr * 1.16, sr * 0.22, -0.06, 0, TAU);
    ctx.strokeStyle = `rgba(${cCore},${(0.58 + lvl * 0.3) * dim})`;
    ctx.lineWidth = Math.max(0.85, sr * 0.034);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.rotate(-0.92 + rot * 0.32 + ly * 0.12);
    ctx.beginPath(); ctx.moveTo(-sr * 0.78, 0); ctx.lineTo(sr * 0.78, 0);
    ctx.strokeStyle = `rgba(255,248,215,${(0.68 + lvl * 0.28) * dim})`;
    ctx.lineWidth = Math.max(0.95, sr * 0.036);
    ctx.stroke();
    ctx.restore();

    // Inner bright circular reticle rings around the central vortex
    ctx.save(); ctx.rotate(rot * 1.9);
    ctx.beginPath(); ctx.arc(lx * sr * 0.08, ly * sr * 0.08, sr * (0.34 + lvl * 0.07), 0.3, 4.9);
    ctx.strokeStyle = `rgba(255,235,170,${0.78 * dim})`; ctx.lineWidth = Math.max(0.9, sr * 0.035); ctx.stroke();
    ctx.beginPath(); ctx.arc(lx * sr * 0.08, ly * sr * 0.08, sr * (0.24 + lvl * 0.05), 1.8, 5.9);
    ctx.strokeStyle = `rgba(255,250,224,${0.86 * dim})`; ctx.lineWidth = Math.max(0.8, sr * 0.028); ctx.stroke();
    ctx.restore();

    // Incandescent blazing center singularity core (reacts to voice & mood)
    const vx = lx * sr * 0.08, vy = ly * sr * 0.08;
    const coreG = ctx.createRadialGradient(vx, vy, 0, vx, vy, sr * (0.28 + lvl * 0.16));
    coreG.addColorStop(0, `rgba(255,255,242,${dim})`);
    coreG.addColorStop(0.28, `rgba(${cCore},${0.92 * dim})`);
    coreG.addColorStop(0.62, `rgba(${cMid},${0.42 * dim})`);
    coreG.addColorStop(1, 'rgba(255,120,10,0)');
    ctx.beginPath(); ctx.arc(vx, vy, sr * (0.28 + lvl * 0.16), 0, TAU); ctx.fillStyle = coreG; ctx.fill();

    // Twinkling data spark nodes scattered across the hologram
    for (let i = 0; i < (isCursor ? 12 : J_NODES.length); i++) {
      const n = J_NODES[i];
      const ang = n.a + (i % 2 ? rot * 0.9 : -rot * 0.6);
      const nx = Math.cos(ang) * n.d * sr, ny = Math.sin(ang) * n.d * sr;
      const tw = reduced ? 0.75 : 0.35 + 0.65 * Math.abs(Math.sin(t * n.spd + n.ph));
      ctx.fillStyle = `rgba(255,246,214,${tw * dim})`;
      ctx.beginPath(); ctx.arc(nx, ny, Math.max(0.55, n.r * (sr / 28)), 0, TAU); ctx.fill();
    }

    ctx.restore();
    if (sleepy) drawSleepZ(ctx, sr * 0.78, -sr * 0.62, r, t, '#FFE8A8', isCursor, reduced);
    if (isCursor) pointerTick(ctx, 0, 0, { ...env, hx: env.hx - cx, hy: env.hy - cy }, '#FFF6DA', '#FF9F2E');
    ctx.restore();
  };

  const withVector = (spriteWho, drawFn) => ({ ...person(spriteWho), drawVector: drawFn });
  R.people = {
    nova: withVector('glayos', drawNova),
    vex: withVector('ultren', drawVex),
    luma: withVector('sarah', drawLuma),
    kai: withVector('adrian', drawKai),
    mira: withVector('rita', drawMira),
    jarvis: withVector('glayos', drawJarvis),
    // Back-compat aliases for saved settings & legacy sprite checks
    glayos: withVector('glayos', drawNova),
    ultren: withVector('ultren', drawVex),
    sarah: withVector('sarah', drawLuma),
    adrian: withVector('adrian', drawKai),
    rita: withVector('rita', drawMira),
    ken: withVector('ken', drawMira),
  };
})();
