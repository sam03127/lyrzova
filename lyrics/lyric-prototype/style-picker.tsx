import { STYLES } from './styles/registry.js';
import s from './app.module.css';

/** Props for {@link StylePicker}. */
export interface StylePickerProps {
  selectedId: string;
  pinned: string[];
  onSelect: (id: string) => void;
  onTogglePin: (id: string) => void;
}

/**
 * The list of lyric styles. Click to watch one play, star to pin it to the tray menu.
 */
export function StylePicker({ selectedId, pinned, onSelect, onTogglePin }: StylePickerProps) {
  return (
    <div className={s.styleList}>
      {STYLES.map((st, i) => {
        const isPinned = pinned.includes(st.id);
        return (
          <div key={st.id} className={`${s.styleItem} ${st.id === selectedId ? s.styleItemOn : ''}`}>
            <button type="button" className={s.styleMain} onClick={() => onSelect(st.id)}>
              <span className={s.styleNum}>{String(i + 1).padStart(2, '0')}</span>
              <span>
                <span className={s.styleName}>{st.name}</span>
                <span className={s.styleBlurb}>{st.blurb}</span>
              </span>
            </button>
            <button
              type="button"
              className={`${s.pin} ${isPinned ? s.pinOn : ''}`}
              onClick={() => onTogglePin(st.id)}
              aria-label={isPinned ? `Unpin ${st.name} from tray` : `Pin ${st.name} to tray`}
              aria-pressed={isPinned}
              title={isPinned ? 'Pinned to tray menu' : 'Pin to tray menu'}
            >
              {isPinned ? '★' : '☆'}
            </button>
          </div>
        );
      })}
    </div>
  );
}
