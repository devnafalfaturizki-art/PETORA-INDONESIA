type ZonedParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

function getZonedParts(date: Date, timeZone: string): ZonedParts {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);

  const values = Object.fromEntries(
    parts
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, Number(part.value)]),
  );

  return {
    year: values.year,
    month: values.month,
    day: values.day,
    hour: values.hour,
    minute: values.minute,
    second: values.second,
  };
}

function getStartForLocalDate(
  timeZone: string,
  year: number,
  month: number,
  day: number,
) {
  const target = Date.UTC(year, month - 1, day);
  let candidate = target;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const local = getZonedParts(new Date(candidate), timeZone);
    const represented = Date.UTC(
      local.year,
      local.month - 1,
      local.day,
      local.hour,
      local.minute,
      local.second,
    );
    const next = target - (represented - candidate);
    if (next === candidate) break;
    candidate = next;
  }

  return new Date(candidate);
}

export function getLocalDayRange(timeZone: string, now = new Date()) {
  const local = getZonedParts(now, timeZone);
  const start = getStartForLocalDate(
    timeZone,
    local.year,
    local.month,
    local.day,
  );
  const end = getStartForLocalDate(
    timeZone,
    local.year,
    local.month,
    local.day + 1,
  );

  return { start, end };
}

export function getLocalDateRange(
  timeZone: string,
  fromDate: string,
  toDate: string,
) {
  const parseDate = (value: string) => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match) return null;
    const parsed = {
      year: Number(match[1]),
      month: Number(match[2]),
      day: Number(match[3]),
    };
    const normalized = new Date(
      Date.UTC(parsed.year, parsed.month - 1, parsed.day),
    );
    if (
      normalized.getUTCFullYear() !== parsed.year ||
      normalized.getUTCMonth() !== parsed.month - 1 ||
      normalized.getUTCDate() !== parsed.day
    ) {
      return null;
    }
    return parsed;
  };

  const from = parseDate(fromDate);
  const to = parseDate(toDate);
  if (!from || !to) return null;

  const start = getStartForLocalDate(timeZone, from.year, from.month, from.day);
  const end = getStartForLocalDate(timeZone, to.year, to.month, to.day + 1);

  if (start > end) return null;
  return { start, end };
}

export function formatDateTime(date: Date, timeZone = "Asia/Jakarta") {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone,
  }).format(date);
}

export function formatDate(date: Date, timeZone = "Asia/Jakarta") {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeZone,
  }).format(date);
}

export function formatDateOnly(date: Date, timeZone = "Asia/Jakarta") {
  const parts = getZonedParts(date, timeZone);
  return `${parts.year}-${String(parts.month).padStart(2, "0")}-${String(
    parts.day,
  ).padStart(2, "0")}`;
}

export function formatDateTimeLocal(date: Date, timeZone = "Asia/Jakarta") {
  const parts = getZonedParts(date, timeZone);
  return `${parts.year}-${String(parts.month).padStart(2, "0")}-${String(
    parts.day,
  ).padStart(2, "0")}T${String(parts.hour).padStart(2, "0")}:${String(
    parts.minute,
  ).padStart(2, "0")}`;
}
