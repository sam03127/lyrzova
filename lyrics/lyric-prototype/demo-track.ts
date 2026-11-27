import type { LyricTrack } from './lyric-types.js';
import { buildLine } from './lyric-sync.js';

/** [start ms, end ms, text] — original demo lyrics written for this prototype. */
const RAW_LINES: Array<[number, number, string]> = [
  [1200, 4200, 'Neon rivers fold the night'],
  [4600, 7800, 'I follow every golden light'],
  [8200, 11200, 'Streetlamps hum a quiet song'],
  [11600, 15000, 'And the whole sky sings along'],
  [15800, 18800, 'Hold the moment, let it burn'],
  [19200, 22400, 'Every heartbeat takes its turn'],
  [23000, 26000, 'Dancing through the falling rain'],
  [26400, 29800, 'Chasing stars across the lane'],
  [30600, 33800, 'Love is louder than the sea'],
  [34200, 37400, 'Wave by wave it carries me'],
  [38000, 41200, 'Fire and dream and silver sound'],
  [41600, 45200, 'Lift me up and off the ground'],
  [46000, 49000, 'Sun will rise on the city road'],
  [49400, 52800, 'Echoes of the music flow'],
  [53600, 57200, 'Every word a spark of gold'],
  [57600, 61500, 'Sing it now and never fold'],
];

/** The built-in track used to preview every style with no music playing. */
export const DEMO_TRACK: LyricTrack = {
  title: 'Midnight Signal',
  artist: 'Greyfx Demo',
  album: 'Built-in Preview',
  duration: 64000,
  palette: ['#fff1e0', '#ff5c7a', '#8f9bff'],
  lines: RAW_LINES.map(([start, end, text], i) => buildLine(i, start, end, text)),
};
