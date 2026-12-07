import { getParisCalendarDate } from "./utils.ts";
export function monthlyProspectionWeeks(
  month: string,
  now = new Date(),
): { value: string; label: string }[] {
  const today = getParisCalendarDate(0, now);
  if (month !== today.slice(0, 7)) return [];
  const result: { value: string; label: string }[] = [];
  const start = new Date(month + "-01T00:00:00Z");
  const dateLabel = (date: string) => date.slice(8) + "/" + date.slice(5, 7);
  while (start.toISOString().slice(0, 10) <= today) {
    const first = start.toISOString().slice(0, 10),
      end = new Date(start);
    end.setUTCDate(end.getUTCDate() + ((7 - end.getUTCDay()) % 7));
    const last = [end.toISOString().slice(0, 10), today].sort()[0];
    result.push({
      value: first,
      label:
        "Du " +
        dateLabel(first) +
        " au " +
        dateLabel(last) +
        (last === today ? " (en cours)" : ""),
    });
    start.setUTCDate(start.getUTCDate() + ((7 - start.getUTCDay()) % 7) + 1);
  }
  return result;
}
