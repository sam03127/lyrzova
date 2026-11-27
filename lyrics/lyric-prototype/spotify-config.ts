const CLIENT_ID_KEY = 'lyric.spotify.clientId';

/**
 * Public Spotify client ID shipped with the app. A client ID is not a secret (it is visible in
 * the login URL). Once this is filled in, customers just click "Connect Spotify" — no setup.
 */
export const SPOTIFY_CLIENT_ID = '';

/** The Spotify app client ID in use: the shipped one, else the one saved in this browser. */
export function getClientId(): string {
  return SPOTIFY_CLIENT_ID || window.localStorage.getItem(CLIENT_ID_KEY) || '';
}

/** Save a client ID in this browser (used when none ships with the app). */
export function setClientId(value: string): void {
  window.localStorage.setItem(CLIENT_ID_KEY, value.trim());
}

/** The redirect URI that must be registered in the Spotify developer dashboard. */
export function getRedirectUri(): string {
  return `${window.location.origin}/`;
}
