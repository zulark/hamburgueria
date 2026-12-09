import { openingHours } from "@/app/data/site";

const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function formatHour(time: string) {
  const [hours, minutes] = time.split(":");
  if (time === "24:00") return "meia-noite";
  return minutes === "00" ? `${Number(hours)}h` : `${Number(hours)}h${minutes}`;
}

export function formatHoursRange(open: string | null, close: string | null) {
  if (!open || !close) return "Fechado";
  if (close === "24:00") return `${formatHour(open)} à meia-noite`;
  return `${formatHour(open)} às ${formatHour(close)}`;
}

function toMinutes(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

function nowInCuritiba(date: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Sao_Paulo",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return { weekday: weekdays.indexOf(get("weekday")), minutes: Number(get("hour")) * 60 + Number(get("minute")) };
}

export function getOpenStatus(date = new Date()) {
  const { weekday, minutes } = nowInCuritiba(date);
  const today = openingHours.find((day) => day.weekday === weekday);

  if (today?.open && today.close && minutes >= toMinutes(today.open) && minutes < toMinutes(today.close)) {
    const until = `${today.close === "24:00" ? "à" : "às"} ${formatHour(today.close)}`;
    return { open: true, label: `Aberto, fecha ${until}`, short: `Aberto até ${formatHour(today.close)}` };
  }

  for (let offset = 0; offset < 7; offset++) {
    const day = openingHours.find((entry) => entry.weekday === (weekday + offset) % 7);
    if (!day?.open) continue;
    if (offset === 0 && minutes >= toMinutes(day.open)) continue;
    const when = offset === 0 ? "hoje" : offset === 1 ? "amanhã" : day.label.toLowerCase();
    const label = `Abre ${when} às ${formatHour(day.open)}`;
    return { open: false, label, short: offset === 0 ? `Abre às ${formatHour(day.open)}` : label };
  }

  return { open: false, label: "Fechado", short: "Fechado" };
}
