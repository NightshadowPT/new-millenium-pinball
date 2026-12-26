import type { TablePlugin } from '../types/table';
import { ComingSoonTableSlot } from './ComingSoonTables';
import { MedievalMadnessPlugin } from './medieval-madness/MedievalMadnessPlugin';

export function createTableRegistry(): TablePlugin[] {
  return [
    new MedievalMadnessPlugin(),
    new ComingSoonTableSlot({
      id: 'neon_overdrive',
      slotIndex: 1,
      title: 'NEON OVERDRIVE',
      subtitle: 'CYBER HIGHWAY 2000',
      accentColor: '#00d4ff'
    }),
    new ComingSoonTableSlot({
      id: 'galactic_odyssey',
      slotIndex: 2,
      title: 'GALACTIC ODYSSEY',
      subtitle: 'HYPERDRIVE FLEET',
      accentColor: '#c055ff'
    }),
    new ComingSoonTableSlot({
      id: 'pharaohs_curse',
      slotIndex: 3,
      title: "PHARAOH'S CURSE",
      subtitle: 'TOMB OF ANUBIS',
      accentColor: '#ffbb33'
    })
  ];
}
