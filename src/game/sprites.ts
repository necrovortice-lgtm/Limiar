import type { BossId, RegionId } from './progressionTypes';
import { ALL_REGION_IDS, REGION_CATALOG } from './regions';
import type { EnemyKind } from './types';

function createOffscreenCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
  }
  return canvas;
}

function buildSprite(
  rows: string[],
  palette: Record<string, string>,
  pixelScale = 2
): HTMLCanvasElement {
  const h = rows.length;
  const w = rows[0]?.length ?? 0;
  const canvas = createOffscreenCanvas(w * pixelScale, h * pixelScale);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  for (let y = 0; y < h; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      const color = palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x * pixelScale, y * pixelScale, pixelScale, pixelScale);
    }
  }
  return canvas;
}

function createHitFlashVariant(source: HTMLCanvasElement): HTMLCanvasElement {
  const canvas = createOffscreenCanvas(source.width, source.height);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.drawImage(source, 0, 0);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.globalCompositeOperation = 'source-over';
  return canvas;
}

// ============================================================================
// PLAYER SPRITE: Sentinela do Limiar (16x17 @ 2x = 32x34px)
// ============================================================================
const PLAYER_PALETTE: Record<string, string> = {
  O: '#0a0f17',
  H: '#1e293b',
  M: '#334155',
  L: '#475569',
  C: '#0ea5e9',
  E: '#e0f2fe',
  G: '#d97706',
  Y: '#fbbf24',
  K: '#162032',
  B: '#0f172a',
};

const PLAYER_IDLE = [
  '.....OOOOOO.....',
  '....OHHHHHHO....',
  '...OHHMMMMHHO...',
  '...OHMCCCCMHO...',
  '...OHCEEEECMO...',
  '....OHOOOOHHO...',
  '...OGGMMMMGGO...',
  '..OYYKMMMMKYYO..',
  '..OMKKMCCMKMMO..',
  '..OMKKCEECKKMO..',
  '..OHKKMMMMKKHO..',
  '...OKKMMMMKKO...',
  '...OKKMMMMKKO...',
  '....OKKKKKKO....',
  '....OBB..BBO....',
  '....OBB..BBO....',
  '....OOO..OOO....',
];

const PLAYER_WALK_A = [
  '.....OOOOOO.....',
  '....OHHHHHHO....',
  '...OHHMMMMHHO...',
  '...OHMCCCCMHO...',
  '...OHCEEEECMO...',
  '....OHOOOOHHO...',
  '..OGGGMMMMGGGO..',
  '..OYYKMMMMKYYO..',
  '..OMKKMCCMKMMO..',
  '..OMKKCEECKKMO..',
  '...OKKMMMMKKHO..',
  '...OKKMMMMKKO...',
  '....OKKKKKKO....',
  '...OBBO..OKKO...',
  '...OBBO...OBBO..',
  '...OOO....OBBO..',
  '..........OOO...',
];

const PLAYER_WALK_B = [
  '.....OOOOOO.....',
  '....OHHHHHHO....',
  '...OHHMMMMHHO...',
  '...OHMCCCCMHO...',
  '...OHCEEEECMO...',
  '....OHOOOOHHO...',
  '..OGGGMMMMGGGO..',
  '..OYYKMMMMKYYO..',
  '..OMKKMCCMKMMO..',
  '..OMKKCEECKKMO..',
  '...OKKMMMMKKHO..',
  '...OKKMMMMKKO...',
  '....OKKKKKKO....',
  '...OKKO..OBBO...',
  '..OBBO...OBBO...',
  '..OBBO....OOO...',
  '...OOO..........',
];

// ============================================================================
// ORIGINAL 4 ENEMIES (Preserved)
// ============================================================================
const CRAWLER_PALETTE: Record<string, string> = {
  O: '#050608',
  K: '#14171c',
  D: '#272d36',
  S: '#475569',
  B: '#94a3b8',
  W: '#cbd5e1',
};

const CRAWLER_A = [
  '..OOOO....OOOO..',
  '.OBWWO..OOKKKKO.',
  '.OBKBO.OKDDDDDKO',
  '.OOBOOKKDKWKWKDO',
  '..OOKKDDDDKKKDKO',
  '.OKKKKKKKKKKKKDO',
  'OKKDKKKDKOOKDKKO',
  'OKK.OOKKO..OKKKO',
  '.O...OOO....OOO.',
];

const CRAWLER_B = [
  '..OOOO....OOOO..',
  '.OBWWO..OOKKKKO.',
  '.OBKBO.OKDDDDDKO',
  '.OOBOOKKDKWKWKDO',
  '..OOKKDDDDKKKDKO',
  '.OKKKKKKKKKKKKDO',
  'OKDKKKKDKOOKDKKO',
  '.OK.OKKKO...OKKO',
  '.....OOO.....OO.',
];

const DRONE_PALETTE: Record<string, string> = {
  O: '#090414',
  K: '#2e1065',
  P: '#7e22ce',
  M: '#d946ef',
  V: '#e879f9',
  C: '#67e8f9',
  W: '#ecfeff',
};

const DRONE_A = [
  '....OOOOOOOO....',
  '..OOPPMMMMPPOO..',
  '.OPMMCCWWCCMMPO.',
  '.OPMKKOOOOOKMPO.',
  'OOVPKOOOOOOKPVOO',
  'OMVPKKOOOOOKPVMO',
  '.OPMMVCCCCVMMPO.',
  '..OPPMMMMMMPPO..',
  '.O.OPO.OO.OPO.O.',
  'O..OO..OO..OO..O',
];

const DRONE_B = [
  '....OOOOOOOO....',
  '..OOMMVVVVMMOO..',
  '.OPMCCWWWWCCMPO.',
  '.OPMKKOOOOOKMPO.',
  'OOMPKOOOOOOKPMOO',
  'OPVPKKOOOOOKPVPO',
  '.OPMVCCCCCCVMPO.',
  '..OOPPMMMMPPOO..',
  '..O.OO.OO.OO.O..',
  '.......OO.......',
];

const AUTOMATON_PALETTE: Record<string, string> = {
  O: '#080510',
  D: '#1e1b2e',
  S: '#3b3355',
  P: '#7e22ce',
  M: '#d946ef',
  C: '#22d3ee',
  W: '#ecfeff',
};

const AUTOMATON_A = [
  '.....OOOOOOOO.....',
  '....ODDDDDDDDO....',
  '...ODSSMMMMSSDO...',
  '...ODPOOOOOOPDO...',
  '..OODSCWWWWCSDOO..',
  '.OMSSDMMMMMMDSSMO.',
  '.ODSSCCDDDDCCSSDO.',
  '.ODSSMPDDDDPMSSDO.',
  '.OODDDCCCCCCDDDOO.',
  '..O.ODDDDDDDDO.O..',
  '..O.OSSOOOOSSO.O..',
  '....OSS....SSO....',
  '...ODDO....ODDO...',
  '...OOOO....OOOO...',
];

const AUTOMATON_B = [
  '.....OOOOOOOO.....',
  '....ODDDDDDDDO....',
  '...ODSSCCCCSSDO...',
  '...ODPOOOOOOPDO...',
  '..OODSMWWWWMSDOO..',
  '.OCSSDCCCCCCDSSCO.',
  '.ODSSMMDDDDMMSSDO.',
  '.ODSSCPDDDDPCSSDO.',
  '.OODDDMMMMMMDDDOO.',
  '..O.ODDDDDDDDO.O..',
  '..O.OSSOOOOSSO.O..',
  '...OSSO....OSSO...',
  '...ODDO.....ODDO..',
  '...OOOO.....OOOO..',
];

const ABYSSAL_PALETTE: Record<string, string> = {
  O: '#07090e',
  H: '#991b1b',
  K: '#1f1629',
  P: '#3b244f',
  L: '#583375',
  R: '#f43f5e',
  W: '#ffe4e6',
  C: '#64748b',
};

const ABYSSAL_A = [
  '..OO..............OO..',
  '.OHHO...OOOOOO...OHHO.',
  '.OHHHOOPPPPPPPPOOOHHO.',
  '..OOHPPKKKKKKKKPPHOO..',
  '...OPPKKRWWWRKKPPO....',
  '..OOPPKKKKKKKKKPPOO...',
  '.OPPLPPPPPPPPPPPPLPO..',
  'OPPPKKKPRRRRRPKKKPPPO.',
  'OPPKKKPRRWWWRRPKKKPPO.',
  'OPPKKKKPRRRRRPKKKKPPO.',
  'OCCOKKKKKKKKKKKKOOCCO.',
  '.OO.OPPPKKKKKPPPO.OO..',
  '....OPPPKOOOKPPPO.....',
  '....OKKKO...OKKKO.....',
  '...OKKKO.....OKKKO....',
  '...OOOO.......OOOO....',
];

const ABYSSAL_B = [
  '..OO..............OO..',
  '.OHHO...OOOOOO...OHHO.',
  '.OHHHOOPPPPPPPPOOOHHO.',
  '..OOHPPKKKKKKKKPPHOO..',
  '...OPPKKRWWWRKKPPO....',
  '..OOPPKKKKKKKKKPPOO...',
  '.OPPLPPPPPPPPPPPPLPO..',
  'OPPPKKKPRRRRRPKKKPPPO.',
  'OPPKKKPRRWWWRRPKKKPPO.',
  'OPPKKKKPRRRRRPKKKKPPO.',
  'OCCOKKKKKKKKKKKKOOCCO.',
  '.OO.OPPPKKKKKPPPO.OO..',
  '....OPPPKOOOKPPPO.....',
  '...OKKKO.....OKKKO....',
  '...OKKKO......OKKKO...',
  '...OOOO.......OOOO....',
];

// ============================================================================
// 6 NEW DARK FANTASY CREATURES
// ============================================================================

// 1. PERSEGUIDOR (Stalker - Criatura Quadrúpede de Sangue)
const STALKER_PALETTE: Record<string, string> = {
  O: '#090203',
  K: '#3f080d',
  D: '#7f1d1d',
  R: '#b91c1c',
  B: '#ef4444',
  S: '#fca5a5',
  W: '#fef3c7',
};

const STALKER_A = [
  '..........OOOOOO..',
  '..OOO....ODRRRRRO.',
  '.ORBSRO.ORDOOOROO.',
  'ORSSRBRRRDROOORO..',
  'ODRRRRRRRRDRWWWO..',
  '.ODDKRRRRRRWWWWOO.',
  '..ODDKO...ODKKRO..',
  '..ODRO.....ODRO...',
  '.ORWO.......ORWO..',
  '.OOO.........OOO..',
];

const STALKER_B = [
  '..........OOOOOO..',
  '...OOO...ODRRRRRO.',
  '..ORBSROORDOOOROO.',
  '.ORSSRBRRRDROOORO.',
  '.ODRRRRRRRDRWWWO..',
  '..ODDKRRRRRWWWWOO.',
  '...ODDKO..ODKKRO..',
  '...ODRO....ODRO...',
  '..ORWO......ORWO..',
  '..OOO........OOO..',
];

// 2. CUSPIDOR (Spitter - Aberração Visceral de Sangue)
const SPITTER_PALETTE: Record<string, string> = {
  O: '#090203',
  D: '#450a0a',
  R: '#991b1b',
  B: '#dc2626',
  S: '#fca5a5',
  W: '#fef3c7',
};

const SPITTER_A = [
  '.....OOOOOO.....',
  '...OORSSSSROO...',
  '..ORBOOOOOOBRO..',
  '..OBOOBBBOOBBO..',
  '.ORBSWWWWWWBSRO.',
  '.ORWWWWWWWWWWRO.',
  '..ODRRRRRRRRDO..',
  '..ODRRSSSSRRDO..',
  '..ODRSBBBBBSDO..',
  '...ODRRRRRRDO...',
  '...ODDDDDDDDO...',
  '..ODDDO..ODDDO..',
  '..OOOO....OOOO..',
];

const SPITTER_B = [
  '.....OOOOOO.....',
  '...OORSSSSROO...',
  '..ORBOOOOOOBRO..',
  '..OBOOBBBOOBBO..',
  '.ORBSWWWWWWBSRO.',
  '.ORWWWWWWWWWWRO.',
  '..ODRRRRRRRRDO..',
  '.OODRRSSSSRRDOO.',
  '.OODRSBBBBBSDOO.',
  '...ODRRRRRRDO...',
  '...ODDDDDDDDO...',
  '...ODDO..ODDO...',
  '...OOO....OOO...',
];

// 3. BRUTAMONTES (Brute - Colosso Muscular de Sangue)
const BRUTE_PALETTE: Record<string, string> = {
  O: '#090203',
  K: '#3b070a',
  D: '#7f1d1d',
  R: '#b91c1c',
  B: '#ef4444',
  S: '#fecaca',
  W: '#fef3c7',
};

const BRUTE_A = [
  '......OOOOOOOOOO......',
  '....OORSSSSSSSSROO....',
  '...ORRRBBBBBBBBRRRO...',
  '..ORRROOORRRROOORRRO..',
  '..OBRROOORBBROOORRBO..',
  '.ORRSSWWWWWWWWWWSSRRO.',
  'ORBRRSWWOWWWOWWWSRRBRO',
  'ORDRRWWWWWWWWWWWWWRRDO',
  'ODDRRRBBBBSSBBBBRRRDDO',
  'ODDDRRRDDDDDDDDDRRRDDO',
  'OBB.ORRRRKKKKRRRRO.BBO',
  '.OO..ORRRDOODRRRO..OO.',
  '.....ODDDDOODDDDO.....',
  '....ODDDDDOODDDDDO....',
  '....OWWOOO..OOOWWO....',
];

const BRUTE_B = [
  '......OOOOOOOOOO......',
  '....OORSSSSSSSSROO....',
  '...ORRRBBBBBBBBRRRO...',
  '..ORRROOORRRROOORRRO..',
  '..OBRROOORBBROOORRBO..',
  '.ORRSSWWWWWWWWWWSSRRO.',
  'ORBRRSWWOWWWOWWWSRRBRO',
  'ORDRRWWWWWWWWWWWWWRRDO',
  'ODDRRRBBBBSSBBBBRRRDDO',
  'ODDDRRRDDDDDDDDDRRRDDO',
  'OBB.ORRRRKKKKRRRRO.BBO',
  '.OO..ORRRDOODRRRO..OO.',
  '....ODDDDDO.ODDDDDO...',
  '....ODDDDDO..ODDDDDO..',
  '....OWWOOO....OOOWWO..',
];

// 4. SALTADOR (Leaper - Predador Muscular de Sangue)
const LEAPER_PALETTE: Record<string, string> = {
  O: '#090203',
  D: '#5f0f14',
  R: '#991b1b',
  B: '#ef4444',
  S: '#fca5a5',
  W: '#fef3c7',
};

const LEAPER_A = [
  '.....OOOOOOOO.....',
  '...OORSSSSSSRRO...',
  '..ORBBOOORBOOBRO..',
  '.ORBBROOORBOORBBO.',
  '.ORSWWWWWWWWWWWSO.',
  'OORRRBBBBSSBBBBRRO',
  'OWWORRRRDDDRRROWWO',
  'O..O.ORDDDDRO.O..O',
  'O....ORROORRO....O',
  '....OWWO..OWWO....',
  '....OOO....OOO....',
];

const LEAPER_B = [
  '....OOOOOOOOOO....',
  '..OORSSSSSSSSROO..',
  '.ORBBOOORRBOOBRRO.',
  '.ORBBROOORBOORBBO.',
  '.ORSWWWWWWWWWWWSO.',
  'OORRRBBBBSSBBBBRRO',
  'O.OWORRRRRRRROW.OO',
  '..O.O.ORRRRO.O.O..',
  '....OWWO..OWWO....',
  '....OOO....OOO....',
  '..................',
];

// 5. ESPECTRO (Wraith - Vulto de Lodo e Ossos de Morte)
const WRAITH_PALETTE: Record<string, string> = {
  O: '#050608',
  D: '#14171c',
  S: '#334155',
  L: '#64748b',
  B: '#cbd5e1',
  W: '#e2e8f0',
};

const WRAITH_A = [
  '.....OOOOOO.....',
  '....OBWWWWBO....',
  '...OBLBBBBBLO...',
  '..OBBOOOOOOBBO..',
  '..OBBBOOOOBBBO..',
  '..ODWBBBBBBWDO..',
  '..ODSBWBBWBDSO..',
  '.ODSSBWBBWBSSDO.',
  '.ODDDDDDDDDDDDO.',
  '..ODSSSDDSSSDDO.',
  '..ODDDODDDDDDDO.',
  '..ODDO..ODDO.O..',
  '...OD....OD.....',
  '...O......O.....',
];

const WRAITH_B = [
  '.....OOOOOO.....',
  '....OBWWWWBO....',
  '...OBLBBBBBLO...',
  '..OBBOOOOOOBBO..',
  '..OBBBOOOOBBBO..',
  '..ODWBBBBBBWDO..',
  '..ODSBWBBWBDSO..',
  '.ODSSBWBBWBSSDO.',
  '.ODDDDDDDDDDDDO.',
  '..ODSSDDSSSDDDO.',
  '..O.ODDO.ODDO...',
  '....OD...OD.....',
  '.....O....O.....',
  '................',
];

// 6. INVOCADOR (Summoner) - Dark necromancer of Medo (18x19 @ 2x)
const SUMMONER_PALETTE: Record<string, string> = {
  O: '#07090e',
  K: '#0f172a',
  P: '#334155',
  V: '#cbd5e1',
  M: '#f8fafc',
  W: '#ffffff',
  B: '#64748b',
  G: '#e2e8f0',
};

const SUMMONER_A = [
  '..OO..........OO..',
  '..OMOO..OOOO..OO..',
  '.OMWMOOPPPPPO.....',
  '..OMOOOKKKKKKO....',
  '...OBOKKMMKKKKO...',
  '...OBOKKKKKKKKO...',
  '..OOBOPVVVVVVPO...',
  '..OBOOPKKKKKKPO...',
  '..OBOOKPGGGGPKO...',
  '..OBOOKKPPPPKKO...',
  '..OBOOKKKKKKKKO...',
  '..OBOOKKKKKKKKO...',
  '..OBOOKPPKKPPKO...',
  '..OOOOKKKKKKKKO...',
  '......OOOOOOOO....',
];

const SUMMONER_B = [
  '..OO..........OO..',
  '.OMWMO..OOOO..OO..',
  '.OMMMOOPPPPPO.....',
  '..OBOOOKKKKKKO....',
  '...OBOKKMMKKKKO...',
  '...OBOKKKKKKKKO...',
  '..OOBOPVVVVVVPO...',
  '..OBOOPKKKKKKPO...',
  '..OBOOKPGGGGPKO...',
  '..OBOOKKPPPPKKO...',
  '..OBOOKKKKKKKKO...',
  '..OBOOKKKKKKKKO...',
  '..OBOOKPPKKPPKO...',
  '..OOOOKKKKKKKKO...',
  '......OOOOOOOO....',
];

// 7. PARASITA (Parasite - Carrapato Carnudo de Sangue)
const PARASITE_PALETTE: Record<string, string> = {
  O: '#090203',
  D: '#450a0a',
  R: '#991b1b',
  B: '#ef4444',
  S: '#fca5a5',
  W: '#fef3c7',
};

const PARASITE_A = [
  '..OO......OO..',
  '.ORROOOOOORRO.',
  'OORRDDDDDDRROO',
  '.ODDOOOOOODDO.',
  'OOBBWWWWWWBBOO',
  'O.ODRSSSSRDO.O',
  'O..ODDDDDDO..O',
  '...OO....OO...',
  '..OO......OO..',
];

const PARASITE_B = [
  '...OO....OO...',
  '..ORROOOORRO..',
  '.ORRDDDDDDRRO.',
  '.ODDOOOOOODDO.',
  'OOBBWWWWWWBBOO',
  '.OODRSSSSRDOO.',
  '.O.ODDDDDDO.O.',
  'O..OO....OO..O',
  '...O......O...',
];

// 8. EXPLOSIVO (Bomber - Instabilidade Caótica de Energia)
const BOMBER_PALETTE: Record<string, string> = {
  O: '#090414',
  D: '#3b0764',
  P: '#7e22ce',
  M: '#d946ef',
  V: '#f0abfc',
  C: '#22d3ee',
  W: '#ecfeff',
};

const BOMBER_A = [
  '.....OOOOOO.....',
  '....OPMMMMPO....',
  '...OPDDDDDDPO...',
  '..ODDMCCCCMDDO..',
  '.ODDVCWWWWCVDDO.',
  '.ODPMCWWWWCMPDO.',
  '.ODPMCWWWWCMPDO.',
  '..ODDMCCCCMDDO..',
  '...ODDDDDDDDO...',
  '..OPPDO..ODPPO..',
  '..OOOO....OOOO..',
];

const BOMBER_B = [
  '.....OOOOOO.....',
  '....OCVVVVCO....',
  '...OPDDDDDDPO...',
  '..ODDCWWWWCDDO..',
  '.ODDCWWWWWWCDDO.',
  '.ODMCWWWWWWCMDO.',
  '.ODMCWWWWWWCMDO.',
  '..ODDCWWWWCDDO..',
  '...ODDDDDDDDO...',
  '...OPPO..OPPO...',
  '...OOO....OOO...',
];

// 9. CAÇADOR (Hunter - Vigia Alado de Conhecimento)
const HUNTER_PALETTE: Record<string, string> = {
  O: '#0b0905',
  K: '#292014',
  G: '#d97706',
  Y: '#fbbf24',
  S: '#94a3b8',
  V: '#e2e8f0',
  W: '#fef3c7',
};

const HUNTER_A = [
  'OO....OOOO....OO',
  'OVSO.OYYYYO.OSVO',
  'OVVVSOYWWYOSVVVO',
  '.OVSOGGGGGGOSSVO',
  '..OOYGYOWOYGYOO.',
  '..OOGGYWWWYGGGO.',
  '...OSGYGGGYGSO..',
  '...OKKYYYYKKO...',
  '...OKKO..OKKO...',
  '..OGGO....OGGO..',
  '..OOO......OOO..',
];

const HUNTER_B = [
  '.OO...OOOO...OO.',
  '.OVSOOYYYYOOSVO.',
  'OVVVSOYWWYOSVVVO',
  '..OOGGGGGGGGOO..',
  '..OOYGYOWOYGYOO.',
  '...OGGYWWWYGGO..',
  '...OSGYGGGYGSO..',
  '...OKKYYYYKKO...',
  '..OKKO....OKKO..',
  '..OGGO.....OGGO.',
  '..OOO.......OOO.',
];

// 10. DEVORADOR (Devourer - Mandíbula Carnuda de Sangue)
const DEVOURER_PALETTE: Record<string, string> = {
  O: '#090203',
  K: '#3b070a',
  D: '#7f1d1d',
  R: '#b91c1c',
  B: '#ef4444',
  S: '#fca5a5',
  W: '#fef3c7',
};

const DEVOURER_A = [
  '....OOOOOOOOOOOO....',
  '..OORSSSSSSSSSSRRO..',
  '.ORRBBDDDDDDDDBBRRO.',
  '.ORBOOODDDDDDOOOBRO.',
  'OORBOOOODDDDOOOOBROO',
  'ORBDWWWWWWWWWWWWDBRO',
  'ORBDWOKOWOWOWOKOWBRO',
  'ORBDWWWWWWWWWWWWDBRO',
  '.ORBBBBSSSSSSBBBBRRO',
  '.OORRRDDDDDDDDRRROO.',
  '..O.ORRRKOOKRRRO.O..',
  '....ODDDDOODDDDO....',
  '...ODDDDO..ODDDDO...',
  '...OWWOO....OOWWO...',
];

const DEVOURER_B = [
  '....OOOOOOOOOOOO....',
  '..OORSSSSSSSSSSRRO..',
  '.ORRBBDDDDDDDDBBRRO.',
  '.ORBOOODDDDDDOOOBRO.',
  'OORBOOOODDDDOOOOBROO',
  'ORBDWWWWWWWWWWWWDBRO',
  'ORBDWWOWOWOWOWWWDBRO',
  'ORBDWWWWWWWWWWWWDBRO',
  '.ORBBBBSSSSSSBBBBRRO',
  '.OORRRDDDDDDDDRRROO.',
  '..O.ORRRKOOKRRRO.O..',
  '...ODDDDO..ODDDDO...',
  '..ODDDDO....ODDDDO..',
  '..OWWOO......OOWWO..',
];

// 11. GUARDIÃO BASTILHA (Protector - Roda Ophan de Conhecimento)
const PROTECTOR_PALETTE: Record<string, string> = {
  O: '#0b0905',
  K: '#292014',
  G: '#d97706',
  Y: '#fbbf24',
  S: '#94a3b8',
  V: '#e2e8f0',
  W: '#fef3c7',
};

const PROTECTOR_A = [
  '....OOOOOOOOOO....',
  '..OOYYYYYYYYYYOO..',
  '.OYYGWWGGGGWWGYYO.',
  'OVOYGOWYYYYWOGYOVO',
  'OVSYGYWWWWWWYGYSVO',
  'OVVYGYWOKKOWYGYVVO',
  '.OVOGYWWWWWWYGOVO.',
  '..OOYGOWWWWOGYOO..',
  '...OYYGGGGGGYYO...',
  '..OOGGYOWWOYGGOO..',
  '..OVVYGGGGGGYVVO..',
  '...OOYYYYYYYYOO...',
  '....OGGO..OGGO....',
  '....OYYO..OYYO....',
  '....OOOO..OOOO....',
];

const PROTECTOR_B = [
  '....OOOOOOOOOO....',
  '..OOYYYYYYYYYYOO..',
  '.OYYGWWGGGGWWGYYO.',
  'OVOYGOWYYYYWOGYOVO',
  'OVSYGYWWWWWWYGYSVO',
  'OVVYGYWOYYOWYGYVVO',
  '.OVOGYWWWWWWYGOVO.',
  '..OOYGOWWWWOGYOO..',
  '...OYYGGGGGGYYO...',
  '..OOGGYOWWOYGGOO..',
  '.OVVVYGGGGGGYVVVO.',
  '...OOYYYYYYYYOO...',
  '...OGGO....OGGO...',
  '...OYYO....OYYO...',
  '...OOOO....OOOO...',
];

// ============================================================================
// REGION BOSSES (24x20 @ 3x = 72x60px)
// ============================================================================
const BOSS_HARBINGER_PALETTE: Record<string, string> = {
  O: '#06050a',
  K: '#171126',
  P: '#4c1d95',
  V: '#9333ea',
  M: '#e879f9',
  R: '#f43f5e',
  W: '#fdf4ff',
  G: '#fbbf24',
};

const BOSS_HARBINGER_A = [
  '..OO......OOOO......OO..',
  '.OMMO...OOGGGGOO...OMMO.',
  '.OMVMO.OOGWWWWGOO.OMVMO.',
  '..OPVVOOPVVVVVVPOOVVPO..',
  '...OOPPPKKKKKKKKPPPOO...',
  '..OOPPKKKKKKKKKKKKPPOO..',
  '.OPPKKKKRRWWWWWRKKKKPPO.',
  '.OPPKKKRRRRWWWRRRRKKPPO.',
  'OOPPKKKKKKKKKKKKKKKKPPOO',
  'OPVPKKKVVVMMMMVVVKKKPVPO',
  'OPVPKKVVMMWWWWMMVVKKPVPO',
  'OPPPKKKVVVMMMMVVVKKKPPPO',
  '.OPPKKKKKKKKKKKKKKKKPPO.',
  '..OOPPPKKPPKKPPKKPPPOO..',
  '...OPPPKOOPPPPOOKPPPO...',
  '..OPKKO..OPPPPO..OKKPO..',
  '..OOOO....OOOO....OOOO..',
];

const BOSS_HARBINGER_B = [
  '.OMOO.....OOOO.....OOMO.',
  '.OMVMO..OOGGGGOO..OMVMO.',
  '..OPVVOOGWWWWWWGOOVVPO..',
  '...OPVVOOPVVVVPOOVVPO...',
  '...OOPPPKKKKKKKKPPPOO...',
  '..OOPPKKKKKKKKKKKKPPOO..',
  '.OPPKKKKRRWWWWWRKKKKPPO.',
  '.OPPKKKRRRRWWWRRRRKKPPO.',
  'OOPPKKKKKKKKKKKKKKKKPPOO',
  'OPVPKKKVVVMMMMVVVKKKPVPO',
  'OPVPKKVVMMWWWWMMVVKKPVPO',
  'OPPPKKKVVVMMMMVVVKKKPPPO',
  '.OPPKKKKKKKKKKKKKKKKPPO.',
  '..OOPPPKKPPKKPPKKPPPOO..',
  '..OPPPKO.OPPPPO.OKPPPO..',
  '..OKKKO..OPPPPO..OKKKO..',
  '..OOOO....OOOO....OOOO..',
];

const BOSS_MATRIARCH_PALETTE: Record<string, string> = {
  O: '#060c08',
  D: '#14532d',
  G: '#15803d',
  L: '#65a30d',
  A: '#bef264',
  W: '#fefce8',
  P: '#a855f7',
};

const BOSS_MATRIARCH_A = [
  '....OOO..OOOOOO..OOO....',
  '..OOLLLOOAAAAAOOLLLOO...',
  '.OLGGGGGGAAAAAGGGGGGLO..',
  '.OGDDPGGGGAAAGGGGPDGGO..',
  'OOGDDPPDDDDDDDDDDPPDGOO.',
  'OGGDDDDAAWWWWWAADDDDDGO.',
  'OGGDDDAAAWWWWWAAADDDDGO.',
  'OGGGDDDDDAAAAADDDDDGGGO.',
  '.OGGGDDPPPPPPPPPPDDGGO..',
  '..OGGGDDDDDDDDDDDDGGO...',
  '..OGGDOOGGGDDGGGOODGGO..',
  '.OGGDO..OGGDDGGO..ODGGO.',
  '.OOOO....OOOOOO....OOOO.',
];

const BOSS_MATRIARCH_B = [
  '....OOO..OOOOOO..OOO....',
  '..OOAAAOOLGGGGLOOAAAOO..',
  '.OLGGGGGGAAAAAGGGGGGLO..',
  '.OGDDPGGGGAAAGGGGPDGGO..',
  'OOGDDPPDDDDDDDDDDPPDGOO.',
  'OGGDDDDAAWWWWWAADDDDDGO.',
  'OGGDDDAAAWWWWWAAADDDDGO.',
  'OGGGDDDDDAAAAADDDDDGGGO.',
  '.OGGGDDPPPPPPPPPPDDGGO..',
  '..OGGGDDDDDDDDDDDDGGO...',
  '.OGGDO.OGGGDDGGGO.ODGGO.',
  '.OOOO...OGGDDGGO...OOOO.',
  '........OOOOOOOO........',
];

const BOSS_OMEGA_PALETTE: Record<string, string> = {
  O: '#080b10',
  D: '#1e293b',
  S: '#475569',
  L: '#94a3b8',
  A: '#f59e0b',
  Y: '#fde68a',
  C: '#0ea5e9',
  W: '#e0f2fe',
};

const BOSS_OMEGA_A = [
  '..OOO....OOOOOO....OOO..',
  '.OSSSOOOLLLLLLLLOOOSSSO.',
  '.OSDDSLLSSSSSSSSLLSDDSO.',
  'OOSDDSSAAYYYYYYAASSDDSOO',
  'OSDDSSAYYWWWWWWYYASSDDSO',
  'OSDDSSAYYWCCCCWYYASSDDSO',
  'OSSDDSSAAYYYYYYAASSDDSSO',
  '.OSSDDDDSSSSSSSSDDDDSSO.',
  '.OALSSDDDDDDDDDDDDSSLAO.',
  '.OAAOSSSDDCCCCDDSSSOAAO.',
  '..OO..OSSDDDDDDSSO..OO..',
  '......OSSO....OSSO......',
  '.....OSSSO....OSSSO.....',
];

const BOSS_OMEGA_B = [
  '..OOO....OOOOOO....OOO..',
  '.OAAAOoollllllllOOAAAO..'.toUpperCase(),
  '.OSDDSLLSSSSSSSSLLSDDSO.',
  'OOSDDSSAAYYYYYYAASSDDSOO',
  'OSDDSSAYYWWWWWWYYASSDDSO',
  'OSDDSSAYYWCCCCWYYASSDDSO',
  'OSSDDSSAAYYYYYYAASSDDSSO',
  '.OSSDDDDSSSSSSSSDDDDSSO.',
  'OOALSSDDDDDDDDDDDDSSLAOO',
  'OAAAOSSSDDCCCCDDSSSOAAAO',
  '.OOO..OSSDDDDDDSSO..OOO.',
  '......OSSO....OSSO......',
  '.....OSSSO....OSSSO.....',
];

const BOSS_VOID_PALETTE: Record<string, string> = {
  O: '#050308',
  K: '#180c24',
  P: '#581c87',
  R: '#e11d48',
  M: '#f43f5e',
  W: '#fff1f2',
  C: '#22d3ee',
};

const BOSS_VOID_A = [
  '.OO...OO..OOOO..OO...OO.',
  '.ORROORROOWWWWROORROORRO',
  '..OPRRRRPPPPPPPPRRRRPO..',
  '...OKPPPPKKKKKKPPPPO....',
  '..OOKKKKRRRRRRRRKKKKOO..',
  '.OKKKKRMMWWWWWWMMRK KKKO'.replace(' ', ''),
  '.OKKKKRMCCCCCCCCMRKKKKKO',
  'OOKKKKRMMWWWWWWMMRKKKKOO',
  'OPKKKKKKRRRRRRRRKKKKKKPO',
  '.OPPKKKKKKKKKKKKKKKKPPO.',
  '..OOPPPPKKPPPPKKPPPPOO..',
  '...OPPKO..OPPPO..OKPPO..',
  '..OKKO....OPPPO....OKKO.',
];

const BOSS_VOID_B = [
  '.OO...OO..OOOO..OO...OO.',
  '.OCCOORROOWWWWROORROOCCO',
  '..OPRRRRPPPPPPPPRRRRPO..',
  '...OKPPPPKKKKKKPPPPO....',
  '..OOKKKKRRRRRRRRKKKKOO..',
  '.OKKKKRMMWWWWWWMMRKKKKKO',
  '.OKKKKRMCCCCCCCCMRKKKKKO',
  'OOKKKKRMMWWWWWWMMRKKKKOO',
  'OPKKKKKKRRRRRRRRKKKKKKPO',
  '.OPPKKKKKKKKKKKKKKKKPPO.',
  '..OOPPPPKKPPPPKKPPPPOO..',
  '..OPPKO...OPPPO...OKPPO.',
  '..OOOO....OOOOO....OOOO.',
];

const BOSS_PYRE_PALETTE: Record<string, string> = {
  O: '#0b0504',
  K: '#291712',
  B: '#572716',
  R: '#dc2626',
  A: '#f97316',
  Y: '#fde047',
  W: '#fffbeb',
};

const BOSS_PYRE_A = [
  '..OO...OOOOOOOOOO...OO..',
  '.OYYO.OBBBBBBBBBBO.OYYO.',
  '.OAAOOBBKKKKKKKKBBOOAAO.',
  '..OOBKKRRRRRRRRRRKKBOO..',
  '..OBKRRAAYYYYYYAARRKBO..',
  '.OBKRAYYWWWWWWWWYYARKBO.',
  '.OBKRRYWWWRRRRWWWYYRKBO.',
  'OOBKRRAAYYYYYYYYAARRKBOO',
  'OBBKKKKRRRRRRRRRRKKKKBBO',
  'OBBKKKBBAAAAAAAAABBKKBBO',
  '.OBBKKKBBKKKKKKBBKKKBBO.',
  '..OOBBKKOOBBBBOOOKBBOO..',
  '...OBBKO..OBBO..OKBBO...',
  '...OOOO...OOOO...OOOO...',
];

const BOSS_PYRE_B = [
  '.OYYO..OOOOOOOOOO..OYYO.',
  '.OAAO.OBBBBBBBBBBO.OAAO.',
  '..OO.OBBKKKKKKKKBBO.OO..',
  '..OOBKKRRRRRRRRRRKKBOO..',
  '..OBKRRAAYYYYYYAARRKBO..',
  '.OBKRAYYWWWWWWWWYYARKBO.',
  '.OBKRRYWWWAAAAWWWYYRKBO.',
  'OOBKRRAAYYYYYYYYAARRKBOO',
  'OBBKKKKRRRRRRRRRRKKKKBBO',
  'OBBKKKBBAYYYYYYABBKKKBBO',
  '.OBBKKKBBKKKKKKBBKKKBBO.',
  '..OOBBKKOOBBBBOOOKBBOO..',
  '..OBBKO...OBBO...OKBBO..',
  '..OOOO....OOOO....OOOO..',
];

const BOSS_RIFT_PALETTE: Record<string, string> = {
  O: '#06050d',
  D: '#1e1b4b',
  P: '#6d28d9',
  M: '#c084fc',
  C: '#22d3ee',
  W: '#f8fafc',
  R: '#f43f5e',
};

const BOSS_RIFT_A = [
  '....OO....OOOO....OO....',
  '..OOCOO..OMMMMO..OOCOO..',
  '.OCWWCOOOPPPPPPOOCWWCO..',
  '..OOCOPPPDDDDDDPPPOCCO..',
  '...OOPPDDCCCCCCDDPPOO...',
  '..OPPDDCWWWWWWWWCDDPPO..',
  '.OPPPDDCWWRRRRWWCDDPPPO.',
  '.OPPPDDCWWWWWWWWCDDPPPO.',
  '..OPPPDDDCCCCCCDDDPPPO..',
  '...OOPPDDDDDDDDDDPPOO...',
  '..OOMOOPPDDDDDDPPOOMOO..',
  '.OMCO..OOPPPPPPOO..OCMO.',
  '..OO.....OCCCCO.....OO..',
  '..........OOOO..........',
];

const BOSS_RIFT_B = [
  '...OO.....OOOO.....OO...',
  '.OOCOO...OMMMMO...OOCOO.',
  '.OCWWCOOOPPPPPPOOCWWCO..',
  '..OOCOPPPDDDDDDPPPOCCO..',
  '...OOPPDDCCCCCCDDPPOO...',
  '..OPPDDCWWWWWWWWCDDPPO..',
  '.OPPPDDCWWCCCCWWCDDPPPO.',
  '.OPPPDDCWWWWWWWWCDDPPPO.',
  '..OPPPDDDCCCCCCDDDPPPO..',
  '...OOPPDDDDDDDDDDPPOO...',
  '.OOMOO.OPPDDDDPPO.OOMOO.',
  '.OMCO...OOPPPPOO...OCMO.',
  '..OO.....OCCCCO.....OO..',
  '..........OOOO..........',
];

// ============================================================================
// SUPERNATURAL POWER & PROJECTILE SPRITES
// ============================================================================
const SHADOW_BLADE_SPRITE = buildSprite(
  [
    '....OOOO....',
    '..OOMMMMO...',
    '.OMVVVVVVO..',
    'OMVWWWWWVO..',
    'OMVO..OVVO..',
    '.OO....OOVO.',
    '........OOO.',
  ],
  { O: '#090714', M: '#581c87', V: '#a855f7', W: '#f3e8ff' },
  2
);

const SOUL_WISP_SPRITE = buildSprite(
  [
    '...OOOO...',
    '..OCCCCO..',
    '.OCWWWWCO.',
    '.OCWOOOWO.',
    '..OCCCCO..',
    '..OCCOCO..',
    '...O..O...',
  ],
  { O: '#082f49', C: '#22d3ee', W: '#ecfeff' },
  2
);

const ABYSS_SPIKES_SPRITE = buildSprite(
  [
    '.......OO.......',
    '......OVVO......',
    '..OO..OWWO..OO..',
    '.OVVO.OVVO.OVVO.',
    '.OWWOOVDDVOOWWO.',
    '.OVVDVDDDDVDVVO.',
    'OOVDDDDDDDDDDVOO',
    'ODDDDDDDDDDDDDDO',
    '.OOOOOOOOOOOOOO.',
  ],
  { O: '#07060d', D: '#2e1065', V: '#7c3aed', W: '#ddd6fe' },
  2
);

const DARK_SHACKLE_SPRITE = buildSprite(
  [
    '..OOOOOOOO..',
    '.OSSSSSSSSO.',
    '.OSOO..OOSO.',
    'OOSOPPPPOSOO',
    '.OSOO..OOSO.',
    '.OSSSSSSSSO.',
    '..OOOOOOOO..',
  ],
  { O: '#090d14', S: '#64748b', P: '#a855f7' },
  2
);

const ACID_ORB_SPRITE = buildSprite(
  [
    '..OOOO..',
    '.OAGGG0.',
    'OAYYYAAO',
    'OAYWWYAO',
    'OAAAAAAO',
    '.OAAAAO.',
    '..OOOO..',
  ].map((r) => r.replace('0', 'O')),
  { O: '#052e16', G: '#4d7c0f', A: '#84cc16', Y: '#ecfccb', W: '#ffffff' },
  2
);

const VOID_SCYTHE_SPRITE = buildSprite(
  [
    '...OOOOOO...',
    '.OOPPPPPPOO.',
    'OPWWWWWWWPO.',
    'OPWWOOOOPPO.',
    'OPPO.....OO.',
    '.OO.........',
  ],
  { O: '#090714', P: '#9333ea', W: '#e9d5ff' },
  2
);

const CRIMSON_SHARD_SPRITE = buildSprite(
  [
    '..OO..',
    '.ORRO.',
    'ORWWRO',
    'ORRRRO',
    '.ORRO.',
    '..OO..',
  ],
  { O: '#2b0710', R: '#f43f5e', W: '#ffe4e6' },
  2
);

const MORTAR_ORB_SPRITE = buildSprite(
  [
    '..OOOOOO..',
    '.OAAAAAOO.',
    'OAAYYYYAAO',
    'OAYWWWWYAO',
    'OAAYYYYAAO',
    '.OAAAAAAO.',
    '..OOOOOO..',
  ],
  { O: '#1c0f04', A: '#d97706', Y: '#fbbf24', W: '#fef3c7' },
  2
);

const ORBITAL_GLAIVE_SPRITE = buildSprite(
  [
    '...OOOO...',
    '.OOTTTTOO.',
    'OTWWWWWWTO',
    'OTWOOOWWTO',
    'OTWWWWWWTO',
    '.OOTTTTOO.',
    '...OOOO...',
  ],
  { O: '#042f2e', T: '#2dd4bf', W: '#ccfbf1' },
  2
);

const RICOCHET_DISK_SPRITE = buildSprite(
  [
    '..OOOOOO..',
    '.OYYYYYYO.',
    'OYWWAAWWYO',
    'OYAOOOOAYO',
    'OYWWAAWWYO',
    '.OYYYYYYO.',
    '..OOOOOO..',
  ],
  { O: '#271704', A: '#f59e0b', Y: '#fde047', W: '#ffffff' },
  2
);

const HOMING_DART_SPRITE = buildSprite(
  [
    '...OO....',
    '..OPWO...',
    'OOPWWPO..',
    'OPWWWWPPO',
    'OOPWWPO..',
    '..OPWO...',
    '...OO....',
  ],
  { O: '#1e1b4b', P: '#a78bfa', W: '#f5f3ff' },
  2
);

const RUIN_MARK_SPRITE = buildSprite(
  [
    '..OOOO..',
    '.ORWWRO.',
    'ORWOOwRO'.toUpperCase(),
    '.ORWWRO.',
    '..ORRO..',
    '...OO...',
  ],
  { O: '#1a050b', R: '#f43f5e', W: '#ffe4e6' },
  2
);

const PORTAL_GATE_SPRITE = buildSprite(
  [
    '....OOOOOOOO....',
    '..OOSCCCCCCSOO..',
    '.OSSCEEEEEECSSO.',
    'OSSCECCCCCCECSSO',
    'OSCECCWWWWCCECSO',
    'OSCECWCCCCWCECSO',
    'OSCECCWWWWCCECSO',
    'OSSCECCCCCCECSSO',
    '.OSSCCCCCCCCSSO.',
    '.ODSSCCCCCCSSDO.',
    'ODDDDDDDDDDDDDDO',
    '.OOOOOOOOOOOOOO.',
  ],
  {
    O: '#090d14',
    D: '#1e293b',
    S: '#475569',
    C: '#0284c7',
    E: '#38bdf8',
    W: '#e0f2fe',
  },
  4
);

// ============================================================================
// SANCTUARY NPCS & INTERACTIVE OBJECTS
// ============================================================================
const NPC_KAELEN_SPRITE = buildSprite(
  [
    '....OOOOOO....',
    '...ORRRRRRO...',
    '..ORAAAAAAAO..',
    '..OODDDDDDOO..',
    '..ODWWDDWWDO..',
    '...ODDDDDDO...',
    '..OOAAAAAAOO..',
    '.ODDYDDDDYDDO.',
    '.ODDDDDDDDDDO.',
    '..ODDDDDDDDO..',
    '...ODD..DDO...',
    '...OOO..OOO...',
  ],
  { O: '#09090b', R: '#7c2d12', A: '#f97316', D: '#334155', W: '#fef3c7', Y: '#fbbf24' },
  3
);

const NPC_LYRA_SPRITE = buildSprite(
  [
    '....OOOOOO....',
    '...OPPPPPPO...',
    '..OPCCCCCCPO..',
    '..OODDDDDDOO..',
    '..ODWWDDWWDO..',
    '...ODDDDDDO...',
    '..OOPCCCCPOO..',
    '.OPPPPPPPPPPO.',
    '.OPPPPCCPPPPO.',
    '..OPPPPPPPPO..',
    '...OPP..PPO...',
    '...OOO..OOO...',
  ],
  { O: '#09090b', P: '#5b21b6', C: '#a855f7', D: '#1e1b4b', W: '#e0f2fe' },
  3
);

const NPC_ORIN_SPRITE = buildSprite(
  [
    '....OOOOOO....',
    '...ODDDDDDO...',
    '..ODGGGGGGDO..',
    '..OOKKKKKKOO..',
    '..OKWWKKWWKO..',
    '...OKKKKKKO...',
    '..OOGGGGGGOO..',
    '.ODDDGGGGDDDO.',
    '.ODDDDDDDDDDO.',
    '..ODDDDDDDDO..',
    '...ODD..DDO...',
    '...OOO..OOO...',
  ],
  { O: '#09090b', D: '#1e293b', G: '#fbbf24', K: '#0f172a', W: '#fef3c7' },
  3
);

const NPC_VESPER_SPRITE = buildSprite(
  [
    '....OOOOOO....',
    '...OTTTTTTO...',
    '..OTEEEEEEEO..',
    '..OOKKKKKKOO..',
    '..OKWWKKWWKO..',
    '...OKKKKKKO...',
    '..OOEEEEEEOO..',
    '.OTTTTTTTTTTO.',
    '.OTTTTGGTTTTO.',
    '..OTTTTTTTTO..',
    '...OTT..TTO...',
    '...OOO..OOO...',
  ],
  { O: '#09090b', T: '#0f766e', E: '#2dd4bf', K: '#134e4a', W: '#ccfbf1', G: '#fbbf24' },
  3
);

const MINIGAME_OBELISK_SPRITE = buildSprite(
  [
    '.....OOOO.....',
    '....OCCCCO....',
    '...OCWWWWCO...',
    '...OCBBBBCO...',
    '..OOCWWWWCOO..',
    '..OBBCCCCBBO..',
    '..OBBCCCCBBO..',
    '..OBBBBBBBBO..',
    '.OOBBBBBBBBOO.',
    '.ODDDDDDDDDDO.',
    '..OOOOOOOOOO..',
  ],
  { O: '#090d14', C: '#06b6d4', W: '#ecfeff', B: '#1e293b', D: '#0f172a' },
  4
);

const RELIC_CHEST_SPRITE = buildSprite(
  [
    '..OOOOOOOOOOOO..',
    '.OYYYYYYYYYYYYO.',
    'OYBBBBBBBBBBBBYO',
    'OYBGGGGYYGGGGBYO',
    'OYBGGGGWWGGGGBYO',
    'OYYYYYYYYYYYYYYO',
    'OYBBBBBBBBBBBBYO',
    'OYBBBBBBBBBBBBYO',
    '.OOOOOOOOOOOOOO.',
  ],
  { O: '#09090b', Y: '#f59e0b', B: '#451a03', G: '#78350f', W: '#fef3c7' },
  3
);

const LORE_TERMINAL_SPRITE = buildSprite(
  [
    '...OOOOOOOO...',
    '..OSCCCCCCSO..',
    '.OSCWWWWWWCSO.',
    '.OSCWCCCCWCSO.',
    '.OSCCCCCCCCSO.',
    '..OSSDDDDSSO..',
    '..OSSCCCCSSO..',
    '..ODDDDDDDDO..',
    '..OOOOOOOOOO..',
  ],
  { O: '#090d14', S: '#475569', D: '#1e293b', C: '#22d3ee', W: '#ecfeff' },
  3
);

// ============================================================================
// XP GEMS, HEALTH DROP, ORBIT BLADE
// ============================================================================
const GEM_SMALL = buildSprite(
  [
    '..OO..',
    '.OCCO.',
    'OCEECO',
    'OCCBCO',
    '.OCCO.',
    '..OO..',
  ],
  { O: '#082f49', C: '#0ea5e9', B: '#0284c7', E: '#bae6fd' },
  2
);

const GEM_MED = buildSprite(
  [
    '...OO...',
    '..OEEO..',
    '.OEGGEO.',
    'OEGGGGEO',
    'OEGGGGGO',
    '.OEGGEO.',
    '..OGGO..',
    '...OO...',
  ],
  { O: '#064e3b', G: '#10b981', E: '#a7f3d0' },
  2
);

const GEM_LARGE = buildSprite(
  [
    '....OO....',
    '...OYYO...',
    '..OYAAYO..',
    '.OYWWWWYO.',
    'OYWWAAWWYO',
    'OYAAAAAAYO',
    '.OYAAAAYO.',
    '..OAAAAO..',
    '...OAAO...',
    '....OO....',
  ],
  { O: '#451a03', A: '#f59e0b', Y: '#fcd34d', W: '#fef3c7' },
  2
);

const HEALTH_ORB = buildSprite(
  [
    '..OO..OO..',
    '.ORROORRO.',
    'ORWWRRRRRO',
    'ORWRRRRRRO',
    'ORRRRRRRRO',
    '.ORRRRRRO.',
    '..ORRROO..',
    '...ORRO...',
    '....OO....',
  ],
  { O: '#450a0a', R: '#ef4444', W: '#fecaca' },
  2
);

const ORBIT_BLADE = buildSprite(
  [
    '...OO...',
    '..OCCO..',
    '.OCEECO.',
    'OCEEEECO',
    '.OCYYCO.',
    '..OYYO..',
    '...OO...',
  ],
  { O: '#090d14', C: '#06b6d4', E: '#ecfeff', Y: '#fbbf24' },
  2
);

// ============================================================================
// ENVIRONMENT PROPS & TECH STRUCTURES
// ============================================================================
const MOSS_SPRITE = buildSprite(
  [
    '...OOOO...',
    '.OOGMMGOO.',
    'OGMMMMMMGO',
    'OGGDDDDGGO',
    '.OOOOOOOO.',
  ],
  { O: '#0d1a14', D: '#1f4d2e', G: '#2f6e3f', M: '#4d9954' },
  2
);

const FERN_SPRITE = buildSprite(
  [
    '..OO..OO..',
    '.OGGOOGGO.',
    'OGMMGGMMGO',
    '.OGDGGDGO.',
    '..ODDDDO..',
    '...OOOO...',
  ],
  { O: '#0d1a14', D: '#1b4332', G: '#2d6a4f', M: '#52b788' },
  2
);

const FLOWER_SPRITE = buildSprite(
  [
    '...OO...',
    '..OCCO..',
    '.OCEECO.',
    '..OCCO..',
    '.OGDDGO.',
    '..OOOO..',
  ],
  { O: '#0a1418', D: '#1b4332', G: '#40916c', C: '#22d3ee', E: '#cffafe' },
  2
);

const CRYSTAL_PROP = buildSprite(
  [
    '....OO....',
    '...OCCO...',
    '..OCEECO..',
    '.OOCCCCOO.',
    'OCCBCCCBOO',
    'OCBBCCBBCO',
    '.OOOOOOOO.',
  ],
  { O: '#0a111a', B: '#0369a1', C: '#06b6d4', E: '#a5f3fc' },
  2
);

const OBELISK_SPRITE = buildSprite(
  [
    '....OOOOOO....',
    '...OSSLLSSO...',
    '..OSSCCCCSSO..',
    '..OSDCEECDSO..',
    '..OSSCCCCSSO..',
    '..OSSDDDDSSO..',
    '..OSSCCCCSSO..',
    '..OSDCEECDSO..',
    '..OSSDDDDSSO..',
    '.OOSSCCCCSSOO.',
    'OSSSSDDDDSSSSO',
    'ODDDDDDDDDDDDO',
    '.OOOOOOOOOOOO.',
  ],
  {
    O: '#090d14',
    D: '#1e293b',
    S: '#334155',
    L: '#475569',
    C: '#0284c7',
    E: '#7dd3fc',
  },
  3
);

const PILLAR_SPRITE = buildSprite(
  [
    '..OOOOOOOOOO..',
    '.OSSLLLLLLSSO.',
    '.OSSSSSSSSSSO.',
    '..OSDDDDDDSO..',
    '..OSGGDDGGSO..',
    '..OMMGDDSSSO..',
    '..OSGDDDDDSO..',
    '..OSSDDDDSSO..',
    '..OSSGGDDSSO..',
    '.OOSSMMGGSSOO.',
    'OSSSSDDDDSSSSO',
    'ODDDDDDDDDDDDO',
    '.OOOOOOOOOOOO.',
  ],
  {
    O: '#090d14',
    D: '#252f3d',
    S: '#3d4a5c',
    L: '#64748b',
    G: '#2d6a4f',
    M: '#52b788',
  },
  3
);

const CONDUIT_SPRITE = buildSprite(
  [
    '....OOOOOO....',
    '..OOBBBBBBOO..',
    '.OBBSSSSSSBBO.',
    'OBBSAAAAAAASBO',
    'OBBSAYYYYAYSBO',
    'OSSBAAAAAAABSO',
    'OSSDDDDDDDDSSO',
    'OGGGDDDDDDGGGO',
    '.OOOOOOOOOOOO.',
  ],
  {
    O: '#090d14',
    D: '#1e293b',
    S: '#475569',
    B: '#78350f',
    A: '#d97706',
    Y: '#fde68a',
    G: '#2d6a4f',
  },
  3
);

// New Expansion Weapon & Power Pixel-Art Sprites
const SPECTRAL_SWORD_SPRITE = buildSprite(
  [
    '.....OO.....',
    '....OCCO....',
    '....OCWO....',
    '....OCWO....',
    '....OBCO....',
    '....OBCO....',
    '....OBCO....',
    '..OOGGGOO...',
    '..OGGGGGGO..',
    '....OGGO....',
    '....ODDO....',
    '.....OO.....',
  ],
  {
    O: '#090d14',
    C: '#38bdf8',
    W: '#e0f2fe',
    B: '#0284c7',
    G: '#fbbf24',
    D: '#475569',
  },
  2
);

const RUNIC_BULLET_SPRITE = buildSprite(
  [
    '..OOOO..',
    '.OYYYYO.',
    'OYWWWWYO',
    'OYAAAAYO',
    '.OAAAAO.',
    '..OOOO..',
  ],
  {
    O: '#090d14',
    Y: '#fde68a',
    W: '#ffffff',
    A: '#f59e0b',
  },
  2
);

const ORBITAL_CRYSTAL_SPRITE = buildSprite(
  [
    '...OO...',
    '..OCCO..',
    '.OCWWCO.',
    'OCWBBWCO',
    'OCBBBBCO',
    '.OCBBCO.',
    '..OCCO..',
    '...OO...',
  ],
  {
    O: '#090d14',
    C: '#22d3ee',
    W: '#ecfeff',
    B: '#0891b2',
  },
  2
);

const TURRET_BASE_SPRITE = buildSprite(
  [
    '....OOOO....',
    '..OODDDDOO..',
    '.ODSSSSSSDO.',
    'ODSEEEEEESDO',
    'ODSEWWWWESDO',
    'ODSEEEEEESDO',
    '.ODDDDDDDDO.',
    '.OOGGGGGGOO.',
    '..OOOOOOOO..',
  ],
  {
    O: '#090d14',
    D: '#1e293b',
    S: '#64748b',
    E: '#34d399',
    W: '#d1fae5',
    G: '#065f46',
  },
  2
);

const RUPTURE_ARROW_SPRITE = buildSprite(
  [
    '......OO..',
    '....OORRO.',
    'OOORRRRRWO',
    'OOORRRRRWO',
    '....OORRO.',
    '......OO..',
  ],
  {
    O: '#090d14',
    R: '#fb7185',
    W: '#ffe4e6',
  },
  2
);

const GRIMOIRE_BOOK_SPRITE = buildSprite(
  [
    '.OOOOOOOOOO.',
    'OPPPPPPPPPPO',
    'OPWGGGGGGWPO',
    'OPWGGYYGGWPO',
    'OPWGGGGGGWPO',
    'OPPPPPPPPPPO',
    '.ODDDDDDDDO.',
    '..OOOOOOOO..',
  ],
  {
    O: '#090d14',
    P: '#6d28d9',
    W: '#ede9fe',
    G: '#a78bfa',
    Y: '#fbbf24',
    D: '#3b0764',
  },
  2
);

const GRIMOIRE_PAGE_SPRITE = buildSprite(
  [
    '.OOOOO.',
    'OWWWWWO',
    'OWPPWWO',
    'OWWWPWO',
    'OWWWWWO',
    '.OOOOO.',
  ],
  {
    O: '#090d14',
    W: '#f5f3ff',
    P: '#a78bfa',
  },
  2
);

const SEISMIC_HAMMER_SPRITE = buildSprite(
  [
    '.OOOOOOOO.',
    'ORRRRRRRRO',
    'ORAAAAAAAO',
    'ORRRRRRRRO',
    '.OOODDOOO.',
    '....ODDO..',
    '....ODDO..',
    '....ODDO..',
    '....OOOO..',
  ],
  {
    O: '#090d14',
    R: '#7c2d12',
    A: '#f97316',
    D: '#94a3b8',
  },
  2
);

const ABYSS_TENTACLE_SPRITE = buildSprite(
  [
    '....OO....',
    '...OPPO...',
    '...OPWO...',
    '..OPPPPO..',
    '..OPWWPO..',
    '.ODPPPPDO.',
    '.ODDDDDDO.',
    'OOOOOOOOOO',
  ],
  {
    O: '#090d14',
    P: '#d946ef',
    W: '#fae8ff',
    D: '#701a75',
  },
  2
);

const ECHO_WISP_SPRITE = buildSprite(
  [
    '..OOOO..',
    '.OCPPCO.',
    'OCWWWWCO',
    'OCPPPPCO',
    '.OCCCCO.',
    '..OOOO..',
  ],
  {
    O: '#090d14',
    C: '#38bdf8',
    P: '#a78bfa',
    W: '#ffffff',
  },
  2
);

const VITAL_RUPTURE_SPRITE = buildSprite(
  [
    '...OO...',
    '..ORRO..',
    '.ORWWRO.',
    'ORWAAWRO',
    '.ORWWRO.',
    '..ORRO..',
    '...OO...',
  ],
  {
    O: '#090d14',
    R: '#fb7185',
    W: '#fff1f2',
    A: '#be123c',
  },
  2
);

// ============================================================================
// 5 ELEMENTAL ENEMY FAMILIES (Conhecimento, Energia, Morte, Sangue, Medo)
// ============================================================================
// CONHECIMENTO: Serafim/Anjo de Conhecimento (asas brancas cheias de olhos, chifres/chama e anéis dourados)
const ESCRIBA_PALETTE: Record<string, string> = {
  O: '#0b0905',
  K: '#292014',
  G: '#b45309',
  Y: '#fbbf24',
  L: '#fef08a',
  S: '#94a3b8',
  V: '#e2e8f0',
  W: '#fefce8',
};
const ESCRIBA_A = [
  'OO......OO..OO......OO',
  'OVSO...OLLO.OLLO..OSVO',
  'OVVVSOOGYYO.OYYGOOSVVO',
  '.OVSOWOGYO...OYGOWOSVO',
  '.OOVVOKGYOYYYOYYKOVVOO',
  'OVSVOOGGYWWWWWYGGOVSVO',
  'OVWOVOGGYOWWWOYGGOVWVO',
  'OVSVOOGGYWWWWWYGGOVSVO',
  '.OOVVVOGYYYYYYYGGVVOO.',
  'OVVSVOOKYYOWOYYKOOVSVO',
  'OVWVSOKKGGGGGGGKKOVWVO',
  '.OVVOO.OGYYOWYYGO.OVVO',
  '..OO...OKGGGGGGKO..OO.',
  '.......OYYOWWYYO......',
  '.......OKGGGGGGKO.....',
  '........OYYOOYYO......',
  '........OVSOOSVO......',
  '.......OVSO..OSVO.....',
  '.......OOO....OOO.....',
];
const ESCRIBA_B = [
  '.OO.....OO..OO.....OO.',
  '.OVSO..OLLO.OLLO..OSVO',
  'OVVVSOOGYYO.OYYGOOSVVO',
  '.OVSOWOGYO...OYGOWOSVO',
  '.OOVVOKGYOYYYOYYKOVVOO',
  'OVSVOOGGYWWWWWYGGOVSVO',
  'OVWOVOGGYOWWWOYGGOVWVO',
  'OVSVOOGGYWWWWWYGGOVSVO',
  '.OOVVVOGYYYYYYYGGVVOO.',
  '.OVSVOOKYYOWOYYKOOVSO.',
  'OVWVSOKKGGGGGGGKKOVWVO',
  '.OVVOO.OGYYOWYYGO.OVVO',
  '..OO...OKGGGGGGKO..OO.',
  '.......OYYOWWYYO......',
  '.......OKGGGGGGKO.....',
  '........OYYOOYYO......',
  '........OVSOOSVO......',
  '........OVSOOSVO......',
  '........OOO..OOO......',
];

// ENERGIA: Perturbado de Energia (turbilhão caótico magenta/roxo/ciano, rostos ocos e garras flutuantes)
const CENTELHA_PALETTE: Record<string, string> = {
  O: '#090414',
  D: '#3b0764',
  P: '#7e22ce',
  M: '#d946ef',
  V: '#f0abfc',
  C: '#67e8f9',
  W: '#ecfeff',
};
const CENTELHA_A = [
  '........OOOOOO........',
  '.......OPVVVVPO....OO.',
  '......OPVOOOOOPO..OMMO',
  '..OOO.OVOOOOOOVPO.OMPO',
  '.OPVPOOPMOOOOOMPOOPMO.',
  'OPOOOPOPMWWWWCMPOPMPO.',
  'OPOOOPPMCCWWWWMPPPMO..',
  '.OPMMMPPVMMCCMMVMMPO..',
  '..OOOPDDPMMMMMMPPMPO..',
  '.OOMOOODPPPPPPPPDMPO..',
  'OMMMMO.OPMVVVVMMPMPMO.',
  'OMOOOM..OPPPPPPOOMMPMO',
  'O.O..O..OMPPPMO..OMO.O',
  '.......OMMPPMMO...O..O',
  '......OMPO..OPMO......',
  '......OPO....OPO......',
  '......OO......OO......',
];
const CENTELHA_B = [
  '........OOOOOO....OO..',
  '.......OPVVVVPO..OMMO.',
  '......OPVOOOOOPO..OMPO',
  '..OOO.OVOOOOOOVPOOPMO.',
  '.OPVPOOPMOOOOOMPOPMPO.',
  'OPOOOPOPMWWWWCMPMPMO..',
  'OPOOOPPMCCWWWWMPPMO...',
  '.OPMMMPPVMMCCMMVMPO...',
  'OMOOOPDDPMMMMMMPPMPO..',
  'OMMMOOODPPPPPPPPDMPO..',
  'OMOOOMO.OPMVVVVMMPMPMO',
  '.O.O..O.OPPPPPPOOMMPMO',
  '........OMPPPMO...MO.O',
  '.......OMMPPMMO......O',
  '......OMPO..OMPO......',
  '.......OPO...OPO......',
  '.......OO.....OO......',
];

// MORTE: Criatura de Lodo Preto (corpo esquelético encurvado, costelas expostas, lodo pingando)
const ESPECTRO_CINZENTO_PALETTE: Record<string, string> = {
  O: '#050608',
  K: '#14171c',
  D: '#272d36',
  S: '#475569',
  L: '#94a3b8',
  W: '#e2e8f0',
};
const ESPECTRO_CINZENTO_A = [
  '.....OOOOOOO........',
  '...OOKDDDDDKOO......',
  '..OKDDDDSSSDDKO.....',
  '.OKKDDKOOWWWLLKO....',
  '.OKKDKWLWLKOOLLKO...',
  'OKKKDKKWKWKWWWSKO...',
  'OKDKDKWLWLKDDDDKO...',
  'OKDKKDKWWWWKDKDDKO..',
  'OK.OKKKKKKKKDODKDKO.',
  'OK..OKDDDDDKO.OKDKO.',
  'OKO..OKDDDKO...OKKKO',
  'OKO..OKDLKDKO..OKOKO',
  '.O...OKLLKDDKO..O.OO',
  '.....OKDDKODKO......',
  '.....OKLLK.OKKO.....',
  '....OOKWKO.OKKO.....',
  '..OOKDDDDKOOOKKO....',
  '.OKKKKKKKKKKKKKKO...',
  '..OOOOOOOOOOOOOO....',
];
const ESPECTRO_CINZENTO_B = [
  '.....OOOOOOO........',
  '...OOKDDDDDKOO......',
  '..OKDDDDSSSDDKO.....',
  '.OKKDDKOOWWWLLKO....',
  '.OKKDKWLWLKOOLLKO...',
  'OKKKDKKWKWKWWWSKO...',
  'OKDKDKWLWLKDDDDKO...',
  'OKDKKDKWWWWKDKDDKO..',
  'OK.OKKKKKKKKDODKDKO.',
  'OK..OKDDDDDKO.OKDKO.',
  '.O...OKDDDKO...OKKKO',
  'OKO..OKDLKDKO..OKOKO',
  'OKO..OKLLKDDKO..O.OO',
  '.....OKDDKODKO......',
  '.....OKLLK.OKKO.....',
  '....OOKWKO.OKKO.....',
  '..OOKDDDDKOOOKKO....',
  '.OKKKKKKKKKKKKKKO...',
  '..OOOOOOOOOOOOOO....',
];

// SANGUE: Zumbi / Besta de Sangue (músculos estriados expostos, crânio sem olhos, boca dentada)
const FERA_SANGUINARIA_PALETTE: Record<string, string> = {
  O: '#090203',
  K: '#450a0a',
  D: '#7f1d1d',
  R: '#b91c1c',
  B: '#ef4444',
  S: '#fca5a5',
  W: '#fef3c7',
};
const FERA_A = [
  '.....OOOOOOOOO......',
  '...OORSSSSSSSRRO....',
  '..ORRRBBBBBBBBRRO...',
  '..OBROOORRRROOORBO..',
  '..OBROOORRBBROOOBO..',
  '..ORSSWWWWWWWWSSRO..',
  '..ORDWWOWWWOWWWDRO..',
  '.OORDWWWWWWWWWWDRRO.',
  'ORBRRRRBBSSBBBBRRBSO',
  'ORDRRRDDDDDDDDDRRDBO',
  'ODROORRRRRKKRRRRRODO',
  'OWWO.ORRRDOODRRROOWO',
  '.OO..ODDDDOODDDDO.O.',
  '.....ODDDDOODDDDO...',
  '....ODDDDO..ODDDDO..',
  '....OWWOO....OOWWO..',
];
const FERA_B = [
  '.....OOOOOOOOO......',
  '...OORSSSSSSSRRO....',
  '..ORRRBBBBBBBBRRO...',
  '..OBROOORRRROOORBO..',
  '..OBROOORRBBROOOBO..',
  '..ORSSWWWWWWWWSSRO..',
  '..ORDWWOWWWOWWWDRO..',
  '.OORDWWWWWWWWWWDRRO.',
  'ORBRRRRBBSSBBBBRRBSO',
  'ORDRRRDDDDDDDDDRRDBO',
  'ODROORRRRRKKRRRRRODO',
  '.O.O.ORRRDOODRRRO.O.',
  '.....ODDDDOODDDDO...',
  '....ODDDDO..ODDDDO..',
  '....OWWOO....OOWWO..',
  '.....OOO......OOO...',
];

const ARAUTO_MEDO_PALETTE: Record<string, string> = {
  O: '#07090e',
  K: '#1e293b',
  P: '#94a3b8',
  V: '#e2e8f0',
  W: '#ffffff',
  C: '#f8fafc',
};
const ARAUTO_A = [
  '....OO..OOOO..OO....',
  '...OVVOOPPPPOOVVO...',
  '..OVWWVPKKKKPVWWVO..',
  '...OOOPKKKKKKPOOO...',
  '..OOPPKKWWWWKKPPOO..',
  '.OPPKKKWCCCCWKKKPPO.',
  '.OPPKKKKWWWWKKKKPPO.',
  'OOPPKKKKKKKKKKKKPPOO',
  '.OPVPKKKVVVVKKKPVPO.',
  '..OOPPPPKKKKPPPPOO..',
  '...OPPKO.OO.OKPPO...',
  '...O..O......O..O...',
];
const ARAUTO_B = [
  '...OO...OOOO...OO...',
  '..OVVO.OPPPPO.OVVO..',
  '..OVWWVPKKKKPVWWVO..',
  '...OOOPKKKKKKPOOO...',
  '..OOPPKKWWWWKKPPOO..',
  '.OPPKKKWCCCCWKKKPPO.',
  '.OPPKKKKWWWWKKKKPPO.',
  'OOPPKKKKKKKKKKKKPPOO',
  '.OPVPKKKCCCCKKKPVPO.',
  '..OOPPPPKKKKPPPPOO..',
  '..OPPKO..OO..OKPPO..',
  '..O..O........O..O..',
];

// ============================================================================
// NEW WEAPONS & PARANORMAL SPRITES
// ============================================================================
const KATANA_WAVE_SPRITE = buildSprite(
  [
    '...OOOO...',
    '..OYYYYO..',
    '.OYWWWWYO.',
    '.OYO..OYO.',
    '..O....O..',
  ],
  { O: '#1c1204', Y: '#fbbf24', W: '#fefce8' },
  2
);

const CROSSBOW_BOLT_SPRITE = buildSprite(
  [
    '.....OOO..',
    'OOOOOSSSO.',
    'OOOOOSSWWO',
    '.....OOO..',
  ],
  { O: '#090d14', S: '#94a3b8', W: '#f8fafc' },
  2
);

const COMPOUND_ARROW_SPRITE = buildSprite(
  [
    '.....OO...',
    'OOOOOCCCO.',
    'OOOOOCWWWO',
    '.....OO...',
  ],
  { O: '#082f49', C: '#38bdf8', W: '#ecfeff' },
  2
);

const SNIPER_ROUND_SPRITE = buildSprite(
  [
    '......OO..',
    'OOOOOYYYYO',
    'OOOOOWWWWO',
    '......OO..',
  ],
  { O: '#1c1204', Y: '#facc15', W: '#ffffff' },
  2
);

const BAZOOKA_ROCKET_SPRITE = buildSprite(
  [
    '..OOOOOO....',
    '.ORRRRRROO..',
    'OYWWAAAAYYO.',
    'OYWWAAAAYYO.',
    '.ORRRRRROO..',
    '..OOOOOO....',
  ],
  { O: '#1c0a04', R: '#ef4444', A: '#f97316', Y: '#fde047', W: '#ffffff' },
  2
);

const FLAME_JET_SPRITE = buildSprite(
  [
    '..OOOO..',
    '.OAAAAO.',
    'OAYWWWYO',
    'OAAYYAAO',
    '.OAAAAO.',
    '..OOOO..',
  ],
  { O: '#431407', A: '#f97316', Y: '#fde047', W: '#fffbeb' },
  2
);

const TACTICAL_BULLET_SPRITE = buildSprite(
  [
    '..OOO..',
    'OOBCCWO',
    '..OOO..',
  ],
  { O: '#082f49', B: '#3b82f6', C: '#93c5fd', W: '#ffffff' },
  2
);

const SHOTGUN_PELLET_SPRITE = buildSprite(
  [
    '.OOO.',
    'ORWRO',
    '.OOO.',
  ],
  { O: '#2b0710', R: '#fb7185', W: '#ffe4e6' },
  2
);

const LUCK_BOLT_SPRITE = buildSprite(
  [
    '..OO..',
    '.OCCO.',
    'OCWWCO',
    '.OCCO.',
    '..OO..',
  ],
  { O: '#082f49', C: '#22d3ee', W: '#ffffff' },
  2
);

const PLAYER_ILLUSION_SPRITE = buildSprite(
  PLAYER_IDLE,
  {
    O: '#1e1b4b',
    H: '#92400e',
    M: '#d97706',
    L: '#f59e0b',
    C: '#fbbf24',
    E: '#fef3c7',
    G: '#facc15',
    Y: '#fef08a',
    K: '#78350f',
    B: '#451a03',
  },
  2
);

// ============================================================================
// REGION-SPECIFIC ARCHITECTURES (OBSTACLES) & ENVIRONMENTAL PROPS
// ============================================================================
const BROKEN_COLUMN_SPRITE = buildSprite(
  [
    '...OOOOOOOO...',
    '..OSSLLLLSSO..',
    '.OSSDWWWWSSDO.',
    '.OSSDSSSSSSDO.',
    '..OSSSSGGGSO..',
    '..OSSDDDDSSO..',
    '..OSSDDDDSSO..',
    '.OOSSDDDDSSOO.',
    'ODDDDDDDDDDDDO',
    '.OOOOOOOOOOOO.',
  ],
  { O: '#090d14', D: '#1e293b', S: '#475569', L: '#94a3b8', W: '#cbd5e1', G: '#2d6a4f' },
  3
);

const ANCIENT_STATUE_SPRITE = buildSprite(
  [
    '....OOOOOO....',
    '...OSSSSSSO...',
    '..OSSCCCCSSO..',
    '..OSSDDDDSSO..',
    '...OSSSSSSO...',
    '..OOSSSSSSOO..',
    '.OSSDDDDDDSSO.',
    '.OSSDDGGDDSSO.',
    '.OSSSSSSSSSSO.',
    'ODDDDDDDDDDDDO',
    '.OOOOOOOOOOOO.',
  ],
  { O: '#090d14', S: '#475569', D: '#1e293b', C: '#38bdf8', G: '#fbbf24' },
  3
);

const BROKEN_WALL_SPRITE = buildSprite(
  [
    '..OOOOO..OOOO.',
    '.OSSSSSOOSSSSO',
    'OSSLLLSOOSSLSO',
    'ODDSSDDSSDDSSO',
    'ODDDDDGDDDDDDO',
    '.OOOOOOOOOOOO.',
  ],
  { O: '#090d14', S: '#475569', L: '#64748b', D: '#1e293b', G: '#2f6e3f' },
  3
);

const TWISTED_TREE_SPRITE = buildSprite(
  [
    '...OOOOOOOO...',
    '.OOGGGGGGGGOO.',
    'OGGGMMMMMMGGGO',
    'OGGMGGGGGGMGGO',
    '.OOGGBBBBGGGO.',
    '...OOBBBBOO...',
    '..OOBBPPBBOO..',
    '..OBBBBBBBBO..',
    '.OOBBDDDDBBOO.',
    '.OOOOOOOOOOOO.',
  ],
  { O: '#060c09', G: '#15803d', M: '#65a30d', B: '#451a03', D: '#29150a', P: '#a855f7' },
  3
);

const EXPOSED_ROOTS_SPRITE = buildSprite(
  [
    '..OO......OO..',
    '.OBBOO..OOBBO.',
    'OBBBBOOOOBBBBO',
    '.ODBBBBBBBBDO.',
    'OODBBGGGGGBDOO',
    '.OOOOOOOOOOOO.',
  ],
  { O: '#060c09', B: '#572716', D: '#29150a', G: '#84cc16' },
  3
);

const LAB_CONSOLE_SPRITE = buildSprite(
  [
    '..OOOOOOOOOO..',
    '.ODSSSSSSSSDO.',
    'ODSSCCCCCCSSDO',
    'ODSCWWWWWWCSDO',
    'ODSSCCCCCCSSDO',
    'ODDDDDDDDDDDDO',
    'ODDAAOOOOAADDO',
    '.OOOOOOOOOOOO.',
  ],
  { O: '#090a0f', D: '#1e293b', S: '#64748b', C: '#0ea5e9', W: '#e0f2fe', A: '#f59e0b' },
  3
);

const HEAVY_MACHINE_SPRITE = buildSprite(
  [
    '.OOOOOOOOOOOO.',
    'OSSSSSSSSSSSSO',
    'OSDDDDYYDDDDSO',
    'OSDAAWWWWAAASO',
    'OSDDDDYYDDDDSO',
    'OSSDDDDDDDDSSO',
    'ODDDDDDDDDDDDO',
    '.OOOOOOOOOOOO.',
  ],
  { O: '#090a0f', S: '#475569', D: '#1e293b', A: '#d97706', Y: '#fbbf24', W: '#fef3c7' },
  3
);

const ABYSS_CLUSTER_SPRITE = buildSprite(
  [
    '....OO..OO....',
    '...OPVOOVPO...',
    '..OPWVOOVWPO..',
    '.OOPPPOOPPPOO.',
    'OKKPPPKKPPPKKO',
    'OKKKKRRRRKKKKO',
    '.OOOOOOOOOOOO.',
  ],
  { O: '#08040d', K: '#1f102e', P: '#6b21a8', V: '#a855f7', W: '#f3e8ff', R: '#e11d48' },
  3
);

const WARPED_MONOLITH_SPRITE = buildSprite(
  [
    '....OOOOOO....',
    '...OKPPPPKO...',
    '..OKPRWWWRKO..',
    '..OKPRMMMRKO..',
    '..OKPKKKKPKO..',
    '..OKPRWWWRKO..',
    '..OKPKKKKPKO..',
    '.OOKPPPPPPKOO.',
    'OKKKKKKKKKKKKO',
    '.OOOOOOOOOOOO.',
  ],
  { O: '#06040b', K: '#1e102b', P: '#581c87', R: '#f43f5e', M: '#c084fc', W: '#fff1f2' },
  3
);

const CARVED_INSCRIPTION_SPRITE = buildSprite(
  [
    '..OOOOOOOO..',
    '.OSSCCCCSSO.',
    'OSCCWWWWCCSO',
    '.OSSCCCCSSO.',
    '..OOOOOOOO..',
  ],
  { O: '#0f172a', S: '#334155', C: '#38bdf8', W: '#bae6fd' },
  2
);

const TOXIC_MUSHROOM_SPRITE = buildSprite(
  [
    '..OOOOOO..',
    '.OPPLLPPO.',
    'OPLLLLLLPO',
    '.OODDDDOO.',
    '...ODDO...',
    '...OOOO...',
  ],
  { O: '#060c09', P: '#a855f7', L: '#bef264', D: '#d9f99d' },
  2
);

const SUPERNATURAL_FLORA_SPRITE = buildSprite(
  [
    '...OOOO...',
    '..OCCWCO..',
    '.OCWWWWCO.',
    '..OGCCGO..',
    '..OGDDGO..',
    '...OOOO...',
  ],
  { O: '#060c09', C: '#2dd4bf', W: '#ccfbf1', G: '#22c55e', D: '#14532d' },
  2
);

const CORRUPTION_PATCH_SPRITE = buildSprite(
  [
    '..OOOOOO..',
    '.OPPPPPPO.',
    'OPPPAAAPPO',
    '.OPPPPPPO.',
    '..OOOOOO..',
  ],
  { O: '#09070e', P: '#581c87', A: '#84cc16' },
  2
);

const FLOOR_CABLES_SPRITE = buildSprite(
  [
    'OO......OO..',
    '.OAAOOOAOO..',
    '..OCCCCCOO..',
    '...OO....OO.',
  ],
  { O: '#090a0f', A: '#f59e0b', C: '#38bdf8' },
  2
);

const ABANDONED_GEAR_SPRITE = buildSprite(
  [
    '..OO..OO..',
    '.OSSSSSSO.',
    'OSSDOODSSO',
    '.OSSSSSSO.',
    '..OO..OO..',
  ],
  { O: '#090a0f', S: '#64748b', D: '#1e293b' },
  2
);

const DIMENSIONAL_RIFT_PROP_SPRITE = buildSprite(
  [
    '....OO....',
    '..OPWWPO..',
    '.OPWCCWPO.',
    '..OPWWPO..',
    '....OO....',
  ],
  { O: '#090414', P: '#a855f7', C: '#22d3ee', W: '#ffffff' },
  2
);

const SHADOW_POOL_SPRITE = buildSprite(
  [
    '..OOOOOO..',
    '.OKKKKKKO.',
    'OKKRRRRKKO',
    '.OKKKKKKO.',
    '..OOOOOO..',
  ],
  { O: '#050208', K: '#1e102b', R: '#be123c' },
  2
);

function createFloorTilesForRegion(regionId: RegionId): HTMLCanvasElement[] {
  const tileSize = 32;
  const variants: HTMLCanvasElement[] = [];
  const pal = REGION_CATALOG[regionId].palette;

  for (let v = 0; v < 4; v++) {
    const canvas = createOffscreenCanvas(tileSize, tileSize);
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;

    ctx.fillStyle = v === 2 ? pal.tileB : pal.tileA;
    ctx.fillRect(0, 0, tileSize, tileSize);

    ctx.fillStyle = pal.crackColor;
    ctx.fillRect(0, 0, tileSize, 2);
    ctx.fillRect(0, 0, 2, tileSize);
    ctx.fillStyle = pal.tileC;
    ctx.fillRect(2, 2, tileSize - 4, 2);

    ctx.fillStyle = pal.tileC;
    ctx.fillRect(6, 8, 4, 2);
    ctx.fillRect(18, 20, 6, 2);
    ctx.fillRect(22, 6, 2, 4);

    if (v === 1) {
      ctx.fillStyle = pal.crackColor;
      ctx.fillRect(8, 10, 2, 6);
      ctx.fillRect(10, 14, 6, 2);
      ctx.fillRect(14, 16, 2, 6);
      if (regionId === 'complexo_abandonado') {
        ctx.fillStyle = pal.accentLine;
        ctx.fillRect(4, 24, 12, 2);
      } else if (regionId === 'terras_vulcanicas') {
        ctx.fillStyle = '#ea580c';
        ctx.fillRect(10, 14, 4, 2);
      }
    } else if (v === 2) {
      ctx.fillStyle = pal.mossColor;
      ctx.fillRect(2, 24, 6, 4);
      ctx.fillRect(4, 22, 4, 2);
      ctx.fillStyle = pal.mossHighlight;
      ctx.fillRect(4, 24, 2, 2);
    } else if (v === 3) {
      ctx.fillStyle = pal.tileC;
      ctx.fillRect(8, 8, 16, 16);
      ctx.fillStyle = pal.crackColor;
      ctx.fillRect(10, 10, 12, 12);
      ctx.fillStyle = pal.tileB;
      ctx.fillRect(12, 12, 8, 8);
      ctx.fillStyle = pal.accentLine;
      ctx.fillRect(14, 14, 4, 4);
    }

    variants.push(canvas);
  }

  return variants;
}

export interface CharacterSpriteVariant {
  idle: HTMLCanvasElement;
  walk: [HTMLCanvasElement, HTMLCanvasElement];
  flash: HTMLCanvasElement;
}

export interface SpriteAtlas {
  player: CharacterSpriteVariant;
  playerIllusion: HTMLCanvasElement;
  enemies: Record<
    EnemyKind,
    {
      frames: [HTMLCanvasElement, HTMLCanvasElement];
      flash: [HTMLCanvasElement, HTMLCanvasElement];
    }
  >;
  bosses: Record<
    BossId,
    {
      frames: [HTMLCanvasElement, HTMLCanvasElement];
      flash: [HTMLCanvasElement, HTMLCanvasElement];
    }
  >;
  gems: {
    small: HTMLCanvasElement;
    medium: HTMLCanvasElement;
    large: HTMLCanvasElement;
  };
  healthOrb: HTMLCanvasElement;
  orbitBlade: HTMLCanvasElement;
  powers: {
    shadowBlade: HTMLCanvasElement;
    soulWisp: HTMLCanvasElement;
    abyssSpikes: HTMLCanvasElement;
    darkShackle: HTMLCanvasElement;
    acidOrb: HTMLCanvasElement;
    ruinMark: HTMLCanvasElement;
    abyssTentacle: HTMLCanvasElement;
    echoWisp: HTMLCanvasElement;
    vitalRupture: HTMLCanvasElement;
    luckBolt: HTMLCanvasElement;
  };
  weapons: {
    voidScythe: HTMLCanvasElement;
    crimsonShard: HTMLCanvasElement;
    mortarOrb: HTMLCanvasElement;
    orbitalGlaive: HTMLCanvasElement;
    ricochetDisk: HTMLCanvasElement;
    homingDart: HTMLCanvasElement;
    spectralSword: HTMLCanvasElement;
    runicBullet: HTMLCanvasElement;
    orbitalCrystal: HTMLCanvasElement;
    turretBase: HTMLCanvasElement;
    ruptureArrow: HTMLCanvasElement;
    grimoireBook: HTMLCanvasElement;
    grimoirePage: HTMLCanvasElement;
    seismicHammer: HTMLCanvasElement;
    katanaWave: HTMLCanvasElement;
    crossbowBolt: HTMLCanvasElement;
    compoundArrow: HTMLCanvasElement;
    sniperRound: HTMLCanvasElement;
    bazookaRocket: HTMLCanvasElement;
    flameJet: HTMLCanvasElement;
    tacticalBullet: HTMLCanvasElement;
    shotgunPellet: HTMLCanvasElement;
  };
  portalGate: HTMLCanvasElement;
  npcs: {
    kaelen: HTMLCanvasElement;
    lyra: HTMLCanvasElement;
    orin: HTMLCanvasElement;
    vesper: HTMLCanvasElement;
  };
  worldObjects: {
    minigameObelisk: HTMLCanvasElement;
    relicChest: HTMLCanvasElement;
    loreTerminal: HTMLCanvasElement;
  };
  props: {
    moss: HTMLCanvasElement;
    fern: HTMLCanvasElement;
    flower: HTMLCanvasElement;
    crystal: HTMLCanvasElement;
    carved_inscription: HTMLCanvasElement;
    toxic_mushroom: HTMLCanvasElement;
    supernatural_flora: HTMLCanvasElement;
    corruption_patch: HTMLCanvasElement;
    floor_cables: HTMLCanvasElement;
    abandoned_gear: HTMLCanvasElement;
    dimensional_rift_prop: HTMLCanvasElement;
    shadow_pool: HTMLCanvasElement;
  };
  obstacles: {
    obelisk: HTMLCanvasElement;
    pillar: HTMLCanvasElement;
    conduit: HTMLCanvasElement;
    broken_column: HTMLCanvasElement;
    ancient_statue: HTMLCanvasElement;
    broken_wall: HTMLCanvasElement;
    twisted_tree: HTMLCanvasElement;
    exposed_roots: HTMLCanvasElement;
    lab_console: HTMLCanvasElement;
    heavy_machine: HTMLCanvasElement;
    abyss_cluster: HTMLCanvasElement;
    warped_monolith: HTMLCanvasElement;
  };
  floorTiles: HTMLCanvasElement[];
  regionTiles: Record<RegionId, HTMLCanvasElement[]>;
}

function makeEnemyBank(
  rowsA: string[],
  rowsB: string[],
  palette: Record<string, string>,
  scale = 2
) {
  const fA = buildSprite(rowsA, palette, scale);
  const fB = buildSprite(rowsB, palette, scale);
  return {
    frames: [fA, fB] as [HTMLCanvasElement, HTMLCanvasElement],
    flash: [createHitFlashVariant(fA), createHitFlashVariant(fB)] as [
      HTMLCanvasElement,
      HTMLCanvasElement,
    ],
  };
}

function makeCharacterVariant(
  idleRows: string[],
  walkARows: string[],
  walkBRows: string[],
  palette: Record<string, string>
): CharacterSpriteVariant {
  const idle = buildSprite(idleRows, palette, 2);
  const walkA = buildSprite(walkARows, palette, 2);
  const walkB = buildSprite(walkBRows, palette, 2);
  return {
    idle,
    walk: [walkA, walkB],
    flash: createHitFlashVariant(idle),
  };
}

let cachedAtlas: SpriteAtlas | null = null;

export function getSpriteAtlas(): SpriteAtlas {
  if (cachedAtlas) return cachedAtlas;

  const playerVariant = makeCharacterVariant(PLAYER_IDLE, PLAYER_WALK_A, PLAYER_WALK_B, PLAYER_PALETTE);

  const regionTiles = {} as Record<RegionId, HTMLCanvasElement[]>;
  for (const rid of ALL_REGION_IDS) {
    regionTiles[rid] = createFloorTilesForRegion(rid);
  }

  cachedAtlas = {
    player: playerVariant,
    playerIllusion: PLAYER_ILLUSION_SPRITE,
    enemies: {
      crawler: makeEnemyBank(CRAWLER_A, CRAWLER_B, CRAWLER_PALETTE),
      drone: makeEnemyBank(DRONE_A, DRONE_B, DRONE_PALETTE),
      automaton: makeEnemyBank(AUTOMATON_A, AUTOMATON_B, AUTOMATON_PALETTE),
      abyssal: makeEnemyBank(ABYSSAL_A, ABYSSAL_B, ABYSSAL_PALETTE),
      stalker: makeEnemyBank(STALKER_A, STALKER_B, STALKER_PALETTE),
      spitter: makeEnemyBank(SPITTER_A, SPITTER_B, SPITTER_PALETTE),
      brute: makeEnemyBank(BRUTE_A, BRUTE_B, BRUTE_PALETTE),
      leaper: makeEnemyBank(LEAPER_A, LEAPER_B, LEAPER_PALETTE),
      wraith: makeEnemyBank(WRAITH_A, WRAITH_B, WRAITH_PALETTE),
      summoner: makeEnemyBank(SUMMONER_A, SUMMONER_B, SUMMONER_PALETTE),
      parasite: makeEnemyBank(PARASITE_A, PARASITE_B, PARASITE_PALETTE),
      bomber: makeEnemyBank(BOMBER_A, BOMBER_B, BOMBER_PALETTE),
      hunter: makeEnemyBank(HUNTER_A, HUNTER_B, HUNTER_PALETTE),
      devourer: makeEnemyBank(DEVOURER_A, DEVOURER_B, DEVOURER_PALETTE),
      protector: makeEnemyBank(PROTECTOR_A, PROTECTOR_B, PROTECTOR_PALETTE),
      escriba_dourado: makeEnemyBank(ESCRIBA_A, ESCRIBA_B, ESCRIBA_PALETTE),
      centelha_caotica: makeEnemyBank(CENTELHA_A, CENTELHA_B, CENTELHA_PALETTE),
      espectro_cinzento: makeEnemyBank(ESPECTRO_CINZENTO_A, ESPECTRO_CINZENTO_B, ESPECTRO_CINZENTO_PALETTE),
      fera_sanguinaria: makeEnemyBank(FERA_A, FERA_B, FERA_SANGUINARIA_PALETTE),
      arauto_do_medo: makeEnemyBank(ARAUTO_A, ARAUTO_B, ARAUTO_MEDO_PALETTE),
    },
    bosses: {
      harbinger_abyss: makeEnemyBank(BOSS_HARBINGER_A, BOSS_HARBINGER_B, BOSS_HARBINGER_PALETTE, 3),
      corrupted_matriarch: makeEnemyBank(BOSS_MATRIARCH_A, BOSS_MATRIARCH_B, BOSS_MATRIARCH_PALETTE, 3),
      omega_sentinel: makeEnemyBank(BOSS_OMEGA_A, BOSS_OMEGA_B, BOSS_OMEGA_PALETTE, 3),
      void_sovereign: makeEnemyBank(BOSS_VOID_A, BOSS_VOID_B, BOSS_VOID_PALETTE, 3),
      pyre_colossus: makeEnemyBank(BOSS_PYRE_A, BOSS_PYRE_B, BOSS_PYRE_PALETTE, 3),
      rift_architect: makeEnemyBank(BOSS_RIFT_A, BOSS_RIFT_B, BOSS_RIFT_PALETTE, 3),
    },
    gems: {
      small: GEM_SMALL,
      medium: GEM_MED,
      large: GEM_LARGE,
    },
    healthOrb: HEALTH_ORB,
    orbitBlade: ORBIT_BLADE,
    powers: {
      shadowBlade: SHADOW_BLADE_SPRITE,
      soulWisp: SOUL_WISP_SPRITE,
      abyssSpikes: ABYSS_SPIKES_SPRITE,
      darkShackle: DARK_SHACKLE_SPRITE,
      acidOrb: ACID_ORB_SPRITE,
      ruinMark: RUIN_MARK_SPRITE,
      abyssTentacle: ABYSS_TENTACLE_SPRITE,
      echoWisp: ECHO_WISP_SPRITE,
      vitalRupture: VITAL_RUPTURE_SPRITE,
      luckBolt: LUCK_BOLT_SPRITE,
    },
    weapons: {
      voidScythe: VOID_SCYTHE_SPRITE,
      crimsonShard: CRIMSON_SHARD_SPRITE,
      mortarOrb: MORTAR_ORB_SPRITE,
      orbitalGlaive: ORBITAL_GLAIVE_SPRITE,
      ricochetDisk: RICOCHET_DISK_SPRITE,
      homingDart: HOMING_DART_SPRITE,
      spectralSword: SPECTRAL_SWORD_SPRITE,
      runicBullet: RUNIC_BULLET_SPRITE,
      orbitalCrystal: ORBITAL_CRYSTAL_SPRITE,
      turretBase: TURRET_BASE_SPRITE,
      ruptureArrow: RUPTURE_ARROW_SPRITE,
      grimoireBook: GRIMOIRE_BOOK_SPRITE,
      grimoirePage: GRIMOIRE_PAGE_SPRITE,
      seismicHammer: SEISMIC_HAMMER_SPRITE,
      katanaWave: KATANA_WAVE_SPRITE,
      crossbowBolt: CROSSBOW_BOLT_SPRITE,
      compoundArrow: COMPOUND_ARROW_SPRITE,
      sniperRound: SNIPER_ROUND_SPRITE,
      bazookaRocket: BAZOOKA_ROCKET_SPRITE,
      flameJet: FLAME_JET_SPRITE,
      tacticalBullet: TACTICAL_BULLET_SPRITE,
      shotgunPellet: SHOTGUN_PELLET_SPRITE,
    },
    portalGate: PORTAL_GATE_SPRITE,
    npcs: {
      kaelen: NPC_KAELEN_SPRITE,
      lyra: NPC_LYRA_SPRITE,
      orin: NPC_ORIN_SPRITE,
      vesper: NPC_VESPER_SPRITE,
    },
    worldObjects: {
      minigameObelisk: MINIGAME_OBELISK_SPRITE,
      relicChest: RELIC_CHEST_SPRITE,
      loreTerminal: LORE_TERMINAL_SPRITE,
    },
    props: {
      moss: MOSS_SPRITE,
      fern: FERN_SPRITE,
      flower: FLOWER_SPRITE,
      crystal: CRYSTAL_PROP,
      carved_inscription: CARVED_INSCRIPTION_SPRITE,
      toxic_mushroom: TOXIC_MUSHROOM_SPRITE,
      supernatural_flora: SUPERNATURAL_FLORA_SPRITE,
      corruption_patch: CORRUPTION_PATCH_SPRITE,
      floor_cables: FLOOR_CABLES_SPRITE,
      abandoned_gear: ABANDONED_GEAR_SPRITE,
      dimensional_rift_prop: DIMENSIONAL_RIFT_PROP_SPRITE,
      shadow_pool: SHADOW_POOL_SPRITE,
    },
    obstacles: {
      obelisk: OBELISK_SPRITE,
      pillar: PILLAR_SPRITE,
      conduit: CONDUIT_SPRITE,
      broken_column: BROKEN_COLUMN_SPRITE,
      ancient_statue: ANCIENT_STATUE_SPRITE,
      broken_wall: BROKEN_WALL_SPRITE,
      twisted_tree: TWISTED_TREE_SPRITE,
      exposed_roots: EXPOSED_ROOTS_SPRITE,
      lab_console: LAB_CONSOLE_SPRITE,
      heavy_machine: HEAVY_MACHINE_SPRITE,
      abyss_cluster: ABYSS_CLUSTER_SPRITE,
      warped_monolith: WARPED_MONOLITH_SPRITE,
    },
    floorTiles: regionTiles.ruinas_esquecidas,
    regionTiles,
  };

  return cachedAtlas;
}

