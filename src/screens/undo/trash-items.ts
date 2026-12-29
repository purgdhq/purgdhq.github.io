import { type Item, ITEMS, megabytes, needsLook } from '../../data/items';

/** What comes back from the Trash. */
export const RETURNED = ITEMS.find(({ name }) => name === 'npm cache')!;
/** What is deleted for good. */
export const DELETED = ITEMS.filter((item) => !needsLook(item) && item !== RETURNED);
/** All that goes into the Trash. What comes back lies on top. */
export const CLEANED = [...DELETED, RETURNED];

export const totalSize = (items: Item[]) =>
  `${(items.reduce((sum, item) => sum + megabytes(item), 0) / 1000).toFixed(1)} GB`;
