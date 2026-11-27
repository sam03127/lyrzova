import { useId } from 'react';
import ls from './lyric-styles.module.css';

interface LiquidMetalWallpaperProps {
  className: string;
}

export function LiquidMetalWallpaper({ className }: LiquidMetalWallpaperProps) {
  const prefix = useId().replace(/:/g, '');
  const baseId = `${prefix}-base`;
  const satinId = `${prefix}-satin`;
  const shadowId = `${prefix}-shadow`;
  const gleamId = `${prefix}-gleam`;
  const spectralId = `${prefix}-spectral`;

  return (
    <svg
      className={className}
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
      data-audio-background=""
    >
      <defs>
        <radialGradient id={baseId} cx="48%" cy="44%" r="78%">
          <stop offset="0" stopColor="#25282d" />
          <stop offset="0.5" stopColor="#111316" />
          <stop offset="1" stopColor="#050608" />
        </radialGradient>
        <linearGradient id={satinId} x1="0.12" y1="0.02" x2="0.92" y2="0.9">
          <stop offset="0" stopColor="#f3f4f5" stopOpacity="0.92" />
          <stop offset="0.14" stopColor="#b8bcc2" stopOpacity="0.9" />
          <stop offset="0.29" stopColor="#676c74" stopOpacity="0.88" />
          <stop offset="0.47" stopColor="#d9dce0" stopOpacity="0.84" />
          <stop offset="0.64" stopColor="#777c84" stopOpacity="0.9" />
          <stop offset="0.82" stopColor="#353940" stopOpacity="0.92" />
          <stop offset="1" stopColor="#c5c9ce" stopOpacity="0.72" />
        </linearGradient>
        <linearGradient id={shadowId} x1="0.08" y1="0.06" x2="0.93" y2="0.9">
          <stop offset="0" stopColor="#090a0c" />
          <stop offset="0.24" stopColor="#17191d" />
          <stop offset="0.43" stopColor="#050608" />
          <stop offset="0.67" stopColor="#101215" />
          <stop offset="0.84" stopColor="#050608" />
          <stop offset="1" stopColor="#141619" />
        </linearGradient>
        <linearGradient id={gleamId} x1="0" y1="0" x2="1" y2="0.2">
          <stop offset="0" stopColor="#fff" stopOpacity="0.02" />
          <stop offset="0.22" stopColor="#fff" stopOpacity="0.36" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0.04" />
          <stop offset="0.7" stopColor="#f5f7fa" stopOpacity="0.25" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.02" />
        </linearGradient>
        <linearGradient id={spectralId} x1="0" y1="0" x2="1" y2="0.15">
          <stop offset="0" stopColor="#7cc9ff" stopOpacity="0.04" />
          <stop offset="0.2" stopColor="#70bdff" stopOpacity="0.48" />
          <stop offset="0.34" stopColor="#a9baff" stopOpacity="0.3" />
          <stop offset="0.49" stopColor="#e9e9f4" stopOpacity="0.08" />
          <stop offset="0.66" stopColor="#ffd18a" stopOpacity="0.36" />
          <stop offset="0.82" stopColor="#ff9254" stopOpacity="0.44" />
          <stop offset="1" stopColor="#e8b6d2" stopOpacity="0.12" />
        </linearGradient>
      </defs>

      <rect width="1600" height="900" fill={`url(#${baseId})`} />

      <g className={ls.liquidFlowRear}>
        <path
          d="M-120 -80 H780 C742 65 779 169 708 254 C647 327 543 376 438 454 C321 541 251 658 175 793 C118 894 46 958 -120 978 Z"
          fill={`url(#${satinId})`}
          opacity="0.86"
        />
        <path
          d="M-90 172 C118 49 259 65 395 173 C515 268 551 408 451 519 C345 637 145 681 -90 819 Z"
          fill={`url(#${gleamId})`}
          opacity="0.28"
        />
        <path
          d="M1285 -90 C1437 22 1453 143 1369 253 C1295 350 1171 371 1100 451 C1039 520 1072 593 1169 608 C1280 626 1404 533 1511 484 C1576 454 1648 464 1720 493 L1720 -90 Z"
          fill={`url(#${satinId})`}
          opacity="0.72"
        />
      </g>

      <g className={ls.liquidFlowMain}>
        <path
          d="M472 -104 C431 68 471 173 589 242 C704 309 800 257 915 277 C1052 301 1115 418 1253 451 C1390 484 1503 416 1710 309 L1710 712 C1551 724 1458 797 1315 805 C1160 813 1083 726 928 725 C773 724 687 855 529 864 C380 873 293 782 172 735 C51 688 -58 753 -155 841 L-155 407 C52 270 192 269 312 331 C393 373 447 355 483 298 C526 230 530 131 472 -104 Z"
          fill={`url(#${shadowId})`}
          opacity="0.97"
        />
        <path
          d="M464 -80 C429 77 474 178 589 244 C705 310 802 258 916 279 C1052 304 1118 419 1254 452 C1392 486 1505 417 1699 317"
          fill="none"
          stroke={`url(#${spectralId})`}
          strokeWidth="3"
          opacity="0.58"
          strokeLinecap="round"
        />
        <path
          d="M-72 744 C85 627 222 619 357 686 C503 759 619 878 785 880 C943 882 1036 777 1161 740 C1304 697 1430 756 1606 847"
          fill="none"
          stroke={`url(#${spectralId})`}
          strokeWidth="3.5"
          opacity="0.64"
          strokeLinecap="round"
        />
      </g>

      <g className={ls.liquidReflection}>
        <path
          d="M446 324 C511 356 557 337 602 282 C659 213 706 168 778 178 C868 189 904 278 997 319 C1107 367 1220 365 1344 299 C1450 243 1528 183 1640 146"
          fill="none"
          stroke={`url(#${gleamId})`}
          strokeWidth="1.6"
          opacity="0.52"
          strokeLinecap="round"
        />
        <path
          d="M64 735 C204 647 305 654 420 716 C543 783 634 869 783 869 C928 870 1020 779 1143 744 C1280 705 1410 761 1572 840"
          fill="none"
          stroke="#f1f3f5"
          strokeWidth="1"
          opacity="0.18"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}
