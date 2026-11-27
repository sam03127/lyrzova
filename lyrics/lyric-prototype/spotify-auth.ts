import { getClientId, getRedirectUri } from './spotify-config.js';

const AUTH_URL = 'https://accounts.spotify.com/authorize';
const TOKEN_URL = 'https://accounts.spotify.com/api/token';
const SCOPES = 'user-read-playback-state user-read-currently-playing';
const TOKENS_KEY = 'lyric.spotify.tokens';
const VERIFIER_KEY = 'lyric.spotify.verifier';
const STATE_KEY = 'lyric.spotify.state';

interface Tokens {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

interface TokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
}

function randomString(bytes: number): string {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function challengeFor(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  let bin = '';
  new Uint8Array(digest).forEach((b) => {
    bin += String.fromCharCode(b);
  });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function readTokens(): Tokens | null {
  try {
    const raw = window.localStorage.getItem(TOKENS_KEY);
    return raw ? (JSON.parse(raw) as Tokens) : null;
  } catch {
    return null;
  }
}

function saveTokens(res: TokenResponse, previousRefresh?: string): void {
  const tokens: Tokens = {
    accessToken: res.access_token,
    refreshToken: res.refresh_token ?? previousRefresh ?? '',
    expiresAt: Date.now() + res.expires_in * 1000,
  };
  window.localStorage.setItem(TOKENS_KEY, JSON.stringify(tokens));
}

/** True when this browser already holds a Spotify session. */
export function hasSession(): boolean {
  return readTokens() !== null;
}

/** True when the page was just opened by Spotify's redirect back to the app. */
export function hasAuthRedirect(): boolean {
  const p = new URLSearchParams(window.location.search);
  return p.has('error') || (p.has('code') && !!window.sessionStorage.getItem(VERIFIER_KEY));
}

/** Forget the Spotify session in this browser. */
export function clearSession(): void {
  window.localStorage.removeItem(TOKENS_KEY);
}

/**
 * Send the user to Spotify to approve access (Authorization Code with PKCE — no server or secret needed).
 * @throws when no client ID is configured
 */
export async function startLogin(): Promise<void> {
  const clientId = getClientId();
  if (!clientId) throw new Error('Spotify client ID is not set.');
  const verifier = randomString(48);
  const state = randomString(12);
  window.sessionStorage.setItem(VERIFIER_KEY, verifier);
  window.sessionStorage.setItem(STATE_KEY, state);
  const params = new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    redirect_uri: getRedirectUri(),
    scope: SCOPES,
    code_challenge_method: 'S256',
    code_challenge: await challengeFor(verifier),
    state,
  });
  window.location.assign(`${AUTH_URL}?${params.toString()}`);
}

function cleanUrl(): void {
  window.history.replaceState({}, document.title, window.location.pathname);
}

async function exchange(code: string, verifier: string): Promise<void> {
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: getClientId(),
      grant_type: 'authorization_code',
      code,
      redirect_uri: getRedirectUri(),
      code_verifier: verifier,
    }),
  });
  if (!res.ok) throw new Error('Spotify did not accept the login. Check the Redirect URI and client ID.');
  saveTokens((await res.json()) as TokenResponse);
}

let redirectPromise: Promise<boolean> | null = null;

/**
 * Finish a login when the page was opened by Spotify's redirect. Safe to call more than once.
 * @returns true when a session was created
 */
export function handleRedirect(): Promise<boolean> {
  if (redirectPromise) return redirectPromise;
  redirectPromise = (async () => {
    const p = new URLSearchParams(window.location.search);
    const error = p.get('error');
    const code = p.get('code');
    const verifier = window.sessionStorage.getItem(VERIFIER_KEY);
    const state = p.get('state');
    const expected = window.sessionStorage.getItem(STATE_KEY);
    cleanUrl();
    window.sessionStorage.removeItem(VERIFIER_KEY);
    window.sessionStorage.removeItem(STATE_KEY);
    if (error) throw new Error(error === 'access_denied' ? 'Spotify access was not approved.' : `Spotify said: ${error}`);
    if (!code || !verifier || state !== expected) return false;
    await exchange(code, verifier);
    return true;
  })();
  return redirectPromise;
}

/**
 * A valid access token, refreshed automatically when it is about to expire.
 * @returns the token, or null when the user has to log in again
 */
export async function getAccessToken(): Promise<string | null> {
  const tokens = readTokens();
  if (!tokens) return null;
  if (tokens.expiresAt - 30_000 > Date.now()) return tokens.accessToken;
  if (!tokens.refreshToken) {
    clearSession();
    return null;
  }
  try {
    const res = await fetch(TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: getClientId(),
        grant_type: 'refresh_token',
        refresh_token: tokens.refreshToken,
      }),
    });
    if (!res.ok) throw new Error('refresh failed');
    const data = (await res.json()) as TokenResponse;
    saveTokens(data, tokens.refreshToken);
    return data.access_token;
  } catch {
    clearSession();
    return null;
  }
}
