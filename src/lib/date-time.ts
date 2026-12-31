const UGANDA_TIME_ZONE = "Africa/Kampala";

const timeFormatter = new Intl.DateTimeFormat("en-UG", {
  timeZone: UGANDA_TIME_ZONE,
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

const dateFormatter = new Intl.DateTimeFormat("en-UG", {
  timeZone: UGANDA_TIME_ZONE,
  day: "numeric",
  month: "short",
});

const dateKeyFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: UGANDA_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const dateTimeFormatter = new Intl.DateTimeFormat("en-UG", {
  timeZone: UGANDA_TIME_ZONE,
  dateStyle: "medium",
  timeStyle: "short",
  hour12: true,
});

export function formatUgandaTime(date: Date): string {
  return timeFormatter.format(date);
}

export function formatUgandaDate(date: Date): string {
  return dateFormatter.format(date);
}

export function formatUgandaDateTime(date: Date): string {
  return dateTimeFormatter.format(date);
}

export function formatUgandaShortTime(date: Date): string {
  return dateKeyFormatter.format(date) === dateKeyFormatter.format(new Date())
    ? formatUgandaTime(date)
    : formatUgandaDate(date);
}
