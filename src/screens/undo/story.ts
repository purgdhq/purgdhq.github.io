/** The month: things are cleaned on one day, one of them comes back later, and then the Trash is emptied. */
export const CLEANED_ON = 9;
export const EMPTIED_ON = 23;
const USUALLY_BACK_ON = 18;

const FIRST_ROUND_AT = 900;
const QUICK_DAY_MS = 170;
const DAY_MS = 340;
const LEAVES_AT = 2000;
const LEFT_AT = 4100;
const DAYS_PASS_AT = 5400;

/** When things happen in a round, in milliseconds from its start. It depends on the day the npm cache comes back. */
function timetable(backOn: number) {
  const liftsAt = DAYS_PASS_AT + (backOn - CLEANED_ON) * DAY_MS + 600;
  const landsAt = liftsAt + 2300;
  const daysPassAgainAt = landsAt + 3600;
  const asksAt = daysPassAgainAt + (EMPTIED_ON - backOn) * DAY_MS + 600;
  const pressesAt = asksAt + 2800;
  const tearsAt = pressesAt + 400;
  const deletedAt = tearsAt + 800;
  const endsAt = deletedAt + 3400;
  const nextRoundAt = endsAt + 700;
  return {
    liftsAt,
    landsAt,
    daysPassAgainAt,
    asksAt,
    pressesAt,
    tearsAt,
    deletedAt,
    endsAt,
    nextRoundAt,
  };
}

export interface Flight {
  day: number;
  /** 0 on the day, 1 in the folder. */
  position: number;
}

/** What can be seen at one moment. Everything follows from what day it is. */
export interface Scene {
  /** 0 before the month starts. */
  today: number;
  backOn: number;
  flight: Flight | null;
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
    const isLeaving = during(LEAVES_AT, LEFT_AT);
    const isReturning = during(times.liftsAt, times.landsAt);
    let flight: Flight | null = null;
    if (isLeaving) {
      flight = { day: CLEANED_ON, position: 1 - (t - LEAVES_AT) / (LEFT_AT - LEAVES_AT) };
    } else if (isReturning) {
      const position = (t - times.liftsAt) / (times.landsAt - times.liftsAt);
      flight = { day: backOn, position };
    }
    return {
      today: during(0) ? this.dayAt(t) : 0,
      backOn,
      flight,
      isFolderOpen: during(0, LEFT_AT - 500) || during(times.liftsAt - 300, times.landsAt),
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
