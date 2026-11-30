const number = new Intl.NumberFormat("en-US");
const short = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const long = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

export function formatNumber(value: number): string {
  return number.format(Math.round(value));
}

export function formatSigned(value: number): string {
  const rounded = Math.round(value);
  return rounded > 0 ? `+${number.format(rounded)}` : number.format(rounded);
}

export function formatDay(iso: string): string {
  return short.format(new Date(`${iso}T00:00:00Z`));
}

export function formatDate(iso: string): string {
  return long.format(new Date(`${iso}T00:00:00Z`));
}

export function studentPage(id: number): string {
  return `https://schaledb.com/student/${id}`;
}

export function studentIcon(id: number): string {
  return `/images/students/${id}.webp`;
}

export const PYROXENE_ICON = "/images/pyroxene.webp";
export const TICKET_ICON = "/images/ticket.webp";
