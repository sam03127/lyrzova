import type { ComponentType } from 'react';
import type { StyleProps } from '../lyric-types.js';
import { Cinematic } from './cinematic.js';
import { Ship } from './ship.js';
import { Fisheye, FisheyeVisual } from './fisheye.js';
import { Visual } from './visual.js';
import { Codestyle, CodestyleVisual } from './codestyle.js';
import { Branches } from './branches.js';
import { Web } from './web.js';
import { Constellation } from './constellation.js';
import { NativeThread } from './native-thread.js';
import { Karaoke, Pop, Rise, Scatter, Stack } from './more-lyric-styles.js';
import { ThreeDGlass, ThreeDOrbit, ThreeDRoller, ThreeDShockwave, ThreeDSlice, ThreeDStack } from './three-d-lyrics.js';

/** Description of one lyric style. */
export interface StyleDef {
  id: string;
  name: string;
  blurb: string;
  Component: ComponentType<StyleProps>;
}

/** The lyric styles, in display order. */
export const STYLES: StyleDef[] = [
  { id: 'cinematic', name: 'Cinematic', blurb: 'Editorial titles, masked reveals, perspective depth and timed light sweeps.', Component: Cinematic },
  { id: 'ship', name: 'Ship', blurb: 'Words land one by one on a steady 3D lyric wall.', Component: Ship },
  { id: 'fisheye', name: 'Fisheye', blurb: 'A tight stack of three words, bulging through a lens.', Component: Fisheye },
  { id: 'visual', name: 'Visual', blurb: 'A centred stack, with an icon for every word that has one.', Component: Visual },
  { id: 'fisheye-visual', name: 'Fisheye Visual', blurb: 'Fisheye, with icons beside the words that have one.', Component: FisheyeVisual },
  { id: 'codestyle', name: 'Codestyle', blurb: 'The lyric typed out as code, under a blinking red cursor.', Component: Codestyle },
  { id: 'codestyle-visual', name: 'Codestyle Visual', blurb: 'Codestyle, with icons beside the words that have one.', Component: CodestyleVisual },
  { id: 'branches', name: 'Branches', blurb: 'A line draws itself, and each word lights a node on it.', Component: Branches },
  { id: 'web', name: 'Web', blurb: "Each line spun into a spider's web, a strand for every word.", Component: Web },
  { id: 'constellation', name: 'Constellation', blurb: 'Timestamped lyric stars drift through a softly connected night sky.', Component: Constellation },
  { id: 'native', name: 'Native Design', blurb: 'The song as a message thread, a bubble for every line.', Component: NativeThread },
  { id: 'stack', name: 'Stack', blurb: 'Recent lyric lines build into a quiet, readable stack.', Component: Stack },
  { id: 'rise', name: 'Rise', blurb: 'Words lift into view as their timestamps arrive.', Component: Rise },
  { id: 'pop', name: 'Pop', blurb: 'The currently sung word takes a crisp, expressive accent.', Component: Pop },
  { id: 'karaoke', name: 'Karaoke', blurb: 'Follow the original word timings with a clean text-only sweep.', Component: Karaoke },
  { id: 'scatter', name: 'Scatter', blurb: 'Words settle into a deterministic, lyric-by-lyric constellation.', Component: Scatter },
  { id: 'three-d-roller', name: '3D Roller', blurb: 'Timed words roll through a polished, three-dimensional lyric stage.', Component: ThreeDRoller },
  { id: 'three-d-slice', name: '3D Slice', blurb: 'Words slice upward into place with a refined italic accent.', Component: ThreeDSlice },
  { id: 'three-d-orbit', name: '3D Orbit', blurb: 'Words arc inward from a curved orbit, one timestamp at a time.', Component: ThreeDOrbit },
  { id: 'three-d-shockwave', name: '3D Shockwave', blurb: 'Words sweep in from depth and settle into a cinematic line.', Component: ThreeDShockwave },
  { id: 'three-d-glass', name: '3D Glass', blurb: 'Words emerge from a soft, deep-glass perspective.', Component: ThreeDGlass },
  { id: 'three-d-stack', name: '3D Stack', blurb: 'A layered 3D lyric stack builds as the words arrive.', Component: ThreeDStack },
];
