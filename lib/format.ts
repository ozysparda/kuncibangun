const WITA_TZ = "Asia/Makassar";

export function formatWITA(value: Date | string | number): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return (
    new Intl.DateTimeFormat("id-ID", {
      timeZone: WITA_TZ,
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(date) + " WITA"
  );
}

export function formatTanggal(value: Date | string | number): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: WITA_TZ,
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function rupiah(value: number | null | undefined): string {
  const n = Math.round(Number(value) || 0);
  return "Rp " + n.toLocaleString("id-ID");
}

export function persen(value: number, digits = 0): string {
  return `${Number(value || 0).toLocaleString("id-ID", {
    maximumFractionDigits: digits,
    minimumFractionDigits: 0,
  })}%`;
}

export function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}
