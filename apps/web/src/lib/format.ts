export function formatDanishDate(isoDate: string): string {
  const date = new Date(isoDate.includes("T") ? isoDate : isoDate + "T00:00:00");
  return new Intl.DateTimeFormat("da-DK", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatShortTime(timeStr: string): string {
  return timeStr.slice(0, 5);
}

export function formatTimestamp(iso: string): string {
  return new Intl.DateTimeFormat("da-DK", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}
