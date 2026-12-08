function formatHour(time: string) {
  const [hours, minutes] = time.split(":");
  return minutes === "00" ? `${Number(hours)}h` : `${Number(hours)}h${minutes}`;
}

export function formatHoursRange(open: string | null, close: string | null) {
  if (!open || !close) return "Fechado";
  if (close === "24:00") return `${formatHour(open)} à meia-noite`;
  return `${formatHour(open)} às ${formatHour(close)}`;
}
