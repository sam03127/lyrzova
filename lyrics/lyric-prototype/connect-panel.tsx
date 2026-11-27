import { useState } from 'react';
import type { LyricsState, SpotifyPlayback } from './use-spotify.js';
import { getClientId, getRedirectUri, setClientId } from './spotify-config.js';
import s from './app.module.css';

/** Props for {@link ConnectPanel}. */
export interface ConnectPanelProps {
  spotify: SpotifyPlayback;
  /** Switch back to the built-in demo track. */
  onUseDemo: () => void;
}

function Message({ title, body, children }: { title: string; body: string; children?: React.ReactNode }) {
  return (
    <div className={s.connect}>
      <h2 className={s.connectTitle}>{title}</h2>
      <p className={s.connectBody}>{body}</p>
      {children}
    </div>
  );
}

function SetupCard({ spotify }: { spotify: SpotifyPlayback }) {
  const [value, setValue] = useState(getClientId());
  const redirect = getRedirectUri();
  const [copied, setCopied] = useState(false);

  const copy = () => {
    void navigator.clipboard?.writeText(redirect).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    });
  };

  return (
    <Message
      title="One-time setup"
      body="Spotify needs to know this app. You do this once; your customers never see this step — they just click Connect."
    >
      <ol className={s.steps}>
        <li>
          Open the{' '}
          <a href="https://developer.spotify.com/dashboard" target="_blank" rel="noreferrer">
            Spotify developer dashboard
          </a>{' '}
          and create an app (choose <b>Web API</b>).
        </li>
        <li>
          Add this Redirect URI, exactly as shown:
          <div className={s.copyRow}>
            <code>{redirect}</code>
            <button type="button" className={s.ghostBtn} onClick={copy}>
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        </li>
        <li>Paste the app&apos;s Client ID here:</li>
      </ol>
      <form
        className={s.copyRow}
        onSubmit={(e) => {
          e.preventDefault();
          setClientId(value);
          spotify.refreshConfig();
        }}
      >
        <input className={s.textInput} value={value} onChange={(e) => setValue(e.target.value)} placeholder="Client ID" aria-label="Spotify client ID" spellCheck={false} />
        <button type="submit" className={s.primaryBtn} disabled={value.trim().length < 10}>
          Save
        </button>
      </form>
    </Message>
  );
}

const LYRIC_MESSAGES: Record<Exclude<LyricsState, 'synced' | 'idle'>, { title: string; body: string }> = {
  loading: { title: 'Finding the lyrics…', body: 'Matching this exact version of the song.' },
  unsynced: {
    title: 'Only plain lyrics for this song',
    body: 'We found the words but not their timing, so there is nothing to animate. Try another song or version.',
  },
  none: { title: 'No synced lyrics for this song', body: 'Some songs (instrumentals, new releases) have none yet. Play another track and it picks up straight away.' },
  error: { title: 'The lyrics service did not answer', body: 'Check your connection. We will try again on the next song.' },
};

/**
 * Everything the stage cannot show: setup, login, waiting for music, and lyric lookups.
 * Shows the right message for each state of the Spotify connection.
 */
export function ConnectPanel({ spotify, onUseDemo }: ConnectPanelProps) {
  const { status, error, idle, lyricsState, nowPlaying } = spotify;

  if (status === 'needs-setup') return <SetupCard spotify={spotify} />;

  if (status === 'signed-out') {
    return (
      <Message title="Play your music, see every word" body="Connect Spotify and the lyrics of whatever you play light up word by word, in time with the singer.">
        {error && (
          <p className={s.errorText} role="alert">
            {error}
          </p>
        )}
        <div className={s.btnRow}>
          <button type="button" className={s.spotifyBtn} onClick={() => void spotify.connect()}>
            Connect Spotify
          </button>
          <button type="button" className={s.ghostBtn} onClick={onUseDemo}>
            Try the demo song
          </button>
        </div>
        <p className={s.fine}>Read-only access to what is playing. We never see your password and cannot change your music.</p>
      </Message>
    );
  }

  if (status === 'signing-in') return <Message title="Connecting to Spotify…" body="One moment." />;

  if (idle || !nowPlaying) {
    return <Message title="Press play in Spotify" body="Open Spotify on any device and start a song. The lyrics appear here by themselves." />;
  }

  if (lyricsState === 'synced') return null;
  const msg = LYRIC_MESSAGES[lyricsState === 'idle' ? 'loading' : lyricsState];
  return <Message title={msg.title} body={msg.body} />;
}
