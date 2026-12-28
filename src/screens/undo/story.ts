/** The month: something is cleaned on one day, and the Trash is emptied two weeks later. */
export const CLEANED_ON = 9;
export const EMPTIED_ON = 23;
const BACK_ON = 18;

/** Milliseconds from the start of a round. */
const LIFTS_AT = 300;
const LANDS_AT = 1900;
const ASKS_AT = 4900;
const PRESSES_AT = 6750;
const TEARS_AT = 7200;
const DELETED_AT = 8000;
const ENDS_AT = 11500;
const ROUND_MS = 12000;

/** What the visitor picked is a shorter round: it comes back, and nothing is deleted. */
const PICKED_ENDS_AT = 7000;
const PICKED_ROUND_MS = 7900;

const FIRST_ROUND_AT = 2400;

/** What can be seen at one moment. */
export interface Scene {
  /** The day on which the npm cache comes back, once it has. */
  backOn: number | null;
  /** The day it flies from, and how far it has come, 0 to 1. */
  flight: { from: number; progress: number } | null;
  isTold: boolean;
  isAsking: boolean;
  isPressed: boolean;
  isTorn: boolean;
  isDeleted: boolean;
  /** Milliseconds since it landed in the folder, and until the next round. Negative before that. */
  sinceLanding: number;
  untilNext: number;
}

/** Tells the same story again and again: the npm cache comes back, and the rest is deleted for good. */
export class Story {
  private startedAt = FIRST_ROUND_AT;
  private pickedDay: number | null = null;

  /** Brings the npm cache back on this day. Afterwards the story starts again. */
  pick(day: number, now: number): void {
    this.pickedDay = day;
    this.startedAt = now;
  }

  at(now: number): Scene {
    if (this.pickedDay !== null && now - this.startedAt >= PICKED_ROUND_MS) {
      this.pickedDay = null;
      this.startedAt += PICKED_ROUND_MS;
    }
    const isPicked = this.pickedDay !== null;
    const roundMs = isPicked ? PICKED_ROUND_MS : ROUND_MS;
    const endsAt = isPicked ? PICKED_ENDS_AT : ENDS_AT;
    const sinceStart = now - this.startedAt;
    const t = sinceStart < 0 ? sinceStart : sinceStart % roundMs;
    const day = this.pickedDay ?? BACK_ON;
    const during = (from: number, to = endsAt) => t >= from && t < to;
    const inStory = (from: number, to = endsAt) => !isPicked && during(from, to);
    return {
      backOn: during(LIFTS_AT) ? day : null,
      flight: during(LIFTS_AT, LANDS_AT)
        ? { from: day, progress: (t - LIFTS_AT) / (LANDS_AT - LIFTS_AT) }
        : null,
      isTold: during(LANDS_AT),
      isAsking: inStory(ASKS_AT, TEARS_AT),
      isPressed: inStory(PRESSES_AT, TEARS_AT - 150),
      isTorn: inStory(TEARS_AT),
      isDeleted: inStory(DELETED_AT),
      sinceLanding: t - LANDS_AT,
      untilNext: roundMs - t,
    };
  }

  /** The moment to show without animations: it is back, and the message tells so. */
  still(): Scene {
    return {
      backOn: this.pickedDay ?? BACK_ON,
      flight: null,
      isTold: true,
      isAsking: false,
      isPressed: false,
      isTorn: false,
      isDeleted: false,
      sinceLanding: 1000,
      untilNext: 1000,
    };
  }
}
