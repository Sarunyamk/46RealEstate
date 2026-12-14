export const catalogDates = new Intl.DateTimeFormat("th-TH", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Bangkok",
});
export function formatCatalogArea(value: string | null, empty: string) {
  if (value === null) return empty;
  const [whole, fraction] = value.split(".");
  const trimmed = fraction?.replace(/0+$/, "");
  return whole!.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (trimmed ? `.${trimmed}` : "");
}
