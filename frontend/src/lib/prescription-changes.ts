/**
 * What changed in a prescription compared with the one before it, per insulin. Shared by the patient app
 * (so the patient knows what to do differently) and the doctor dashboard.
 */
type Item = { insulin: string; doseUnits: number; injectTime: string };

/**
 * start = the patient's first prescription · new = added · same = unchanged ·
 * changed = dose and/or injection time changed (fromDose / fromTime set only for what changed) ·
 * stopped = in the previous prescription, not in this one.
 */
export type RxChange<T extends Item = Item> = {
  item: T;
  status: "start" | "new" | "same" | "changed" | "stopped";
  fromDose?: number;
  fromTime?: string;
};

/** Current items in order, then the stopped ones. `previous` = the prescription sent before (undefined = first). */
export function prescriptionChanges<T extends Item>(items: T[], previous: T[] | undefined): RxChange<T>[] {
  if (!previous) return items.map((item) => ({ item, status: "start" }));
  const used = new Set<number>();
  const take = (match: (b: T) => boolean) => {
    const j = previous.findIndex((b, k) => !used.has(k) && match(b));
    if (j >= 0) used.add(j);
    return j >= 0 ? previous[j] : null;
  };
  // Same insulin at the same time first, then the same insulin moved to another time.
  const exact = items.map((i) => take((b) => b.insulin === i.insulin && b.injectTime === i.injectTime));
  const moved = items.map((i, n) => (exact[n] ? null : take((b) => b.insulin === i.insulin)));

  const rows = items.map((item, n): RxChange<T> => {
    const old = exact[n] ?? moved[n];
    if (!old) return { item, status: "new" };
    const fromDose = Number(old.doseUnits) !== Number(item.doseUnits) ? Number(old.doseUnits) : undefined;
    const fromTime = old.injectTime !== item.injectTime ? old.injectTime : undefined;
    return fromDose === undefined && fromTime === undefined
      ? { item, status: "same" }
      : { item, status: "changed", fromDose, fromTime };
  });
  const stopped = previous.filter((_, k) => !used.has(k)).map((item): RxChange<T> => ({ item, status: "stopped" }));
  return [...rows, ...stopped];
}

/** "ก่อนนอน 21:00" → "ก่อนนอน" for short labels */
export const whenLabel = (injectTime: string) => injectTime.replace(/\s*\d{1,2}:\d{2}$/, "");
