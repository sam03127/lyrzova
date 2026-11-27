import { MemoryRouter } from 'react-router-dom';
import { LyricPrototype } from "./lyric-prototype.js";
    
export const LyricPrototypeBasic = () => {
  return (
    <MemoryRouter>
      <LyricPrototype />
    </MemoryRouter>
  );
}