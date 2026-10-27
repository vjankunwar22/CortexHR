/** Tenant-local calendar date (YYYY-MM-DD) of a UTC instant. Attendance and leave key on this. */
export function toTenantDate(instant: Date, timeZone: string): string {
  // en-CA formats as YYYY-MM-DD
  return new Intl.DateTimeFormat("en-CA", { timeZone }).format(instant);
}
