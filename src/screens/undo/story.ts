import { progress } from '../../engine/math';
import { CLEANED, DELETED } from './trash-items';

/** The month: things are cleaned on one day, one of them comes back later, and then the Trash is emptied. */
export const CLEANED_ON = 9;
export const EMPTIED_ON = 23;
const USUALLY_BACK_ON = 18;

const FIRST_ROUND_AT = 900;
const QUICK_DAY_MS = 170;
const DAY_MS = 340;
const LEAVES_AT = 2000;
const FLIGHT_MS = 1800;
/** From one thing that leaves the folder to the next. */
const NEXT_LEAVES_MS = 850;
const LEFT_AT = LEAVES_AT + (CLEANED.length - 1) * NEXT_LEAVES_MS + FLIGHT_MS;
const DAYS_PASS_AT = LEFT_AT + 1300;
const EMPTYING_MS = 2200;

/** When things happen in a round, in milliseconds from its start. It depends on the day the npm cache comes back. */
function timetable(backOn: number) {
  const liftsAt = DAYS_PASS_AT + (backOn - CLEANED_ON) * DAY_MS + 600;
  const landsAt = liftsAt + FLIGHT_MS;
  const daysPassAgainAt = landsAt + 3600;
  const asksAt = daysPassAgainAt + (EMPTIED_ON - backOn) * DAY_MS + 600;
  const pressesAt = asksAt + 2800;
  const tearsAt = pressesAt + 400;
  const emptiesAt = tearsAt + 350;
  const deletedAt = emptiesAt + EMPTYING_MS * 0.75;
  const endsAt = deletedAt + 3400;
  const nextRoundAt = endsAt + 700;
  return {
    liftsAt,
    landsAt,
    daysPassAgainAt,
    asksAt,
    pressesAt,
    tearsAt,
    emptiesAt,
    deletedAt,
    endsAt,
    nextRoundAt,
  };
}

/** What can be seen at one moment. Everything follows from what day it is. */
export interface Scene {
  /** 0 before the month starts. */
  today: number;
  backOn: number;
  /** Where the cleaned things are: 0 is in the Trash, 1 in the folder, and between them they fly. */
  positions: number[];
  sheetsInTrash: number;
  /** How far the sheets in the Trash are gone for good, 0 to 1. */
  emptied: number;
  isFolderOpen: boolean;
  isCleaned: boolean;
  isBack: boolean;
  isTold: boolean;
  isAsking: boolean;
  isPressed: boolean;
  isEmptied: boolean;
  isDeleted: boolean;
}

/** Lets a month pass, again and again. */
export class Story {
  private startedAt = FIRST_ROUND_AT;
  private backOn = USUALLY_BACK_ON;

  /** Goes to this day, on which the npm cache comes back. From there the month goes on. */
  pick(day: number, now: number): void {
    this.backOn = day;
    this.startedAt = now - timetable(day).liftsAt + 200;
  }

  at(now: number): Scene {
    const { nextRoundAt } = timetable(this.backOn);
    if (now - this.startedAt >= nextRoundAt) {
      this.startedAt = now;
      this.backOn = USUALLY_BACK_ON;
    }
    return this.sceneAt(now - this.startedAt);
  }

  /** The moment to show without animations: it is back, and the message tells so. */
  still(): Scene {
    return this.sceneAt(timetable(this.backOn).landsAt);
  }

  private sceneAt(t: number): Scene {
    const { backOn } = this;
    const times = timetable(backOn);
    const during = (from: number, to = times.endsAt) => t >= from && t < to;
    const returned = progress(t, times.liftsAt, FLIGHT_MS);
    const positions = CLEANED.map((_, i) => {
      const left = progress(t, LEAVES_AT + i * NEXT_LEAVES_MS, FLIGHT_MS);
      return i < DELETED.length ? 1 - left : 1 - left + returned;
    });
    return {
      today: during(0) ? this.dayAt(t) : 0,
      backOn,
      positions,
      sheetsInTrash: positions.filter((position) => position === 0).length,
      emptied: progress(t, times.emptiesAt, EMPTYING_MS),
      isFolderOpen: during(0, LEFT_AT - 1300) || during(times.liftsAt - 300, times.landsAt),
      isCleaned: during(LEFT_AT),
      isBack: during(times.landsAt),
      isTold: during(times.landsAt, times.daysPassAgainAt),
      isAsking: during(times.asksAt, times.tearsAt),
      isPressed: during(times.pressesAt, times.pressesAt + 250),
      isEmptied: during(times.tearsAt),
      isDeleted: during(times.deletedAt),
    };
  }

  private dayAt(t: number): number {
    const { backOn } = this;
    const { daysPassAgainAt } = timetable(backOn);
    const daysSince = (from: number, dayMs: number) => Math.floor((t - from) / dayMs);
    if (t < DAYS_PASS_AT) return Math.min(CLEANED_ON, 1 + daysSince(0, QUICK_DAY_MS));
    if (t < daysPassAgainAt) {
      return Math.min(backOn, CLEANED_ON + 1 + daysSince(DAYS_PASS_AT, DAY_MS));
    }
    return Math.min(EMPTIED_ON, backOn + 1 + daysSince(daysPassAgainAt, DAY_MS));
  }
}
