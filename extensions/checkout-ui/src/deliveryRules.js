/** Fixed holiday dates (MM-DD) that block delivery year-round. */
export const HOLIDAYS = [
  "01-01", // New Year's Day
  "12-25", // Christmas Day
  "12-26", // Boxing Day
];

export const DELIVERY_METHODS = [
  {
    id: "next_day",
    labelKey: "deliveryMethodNextDay",
    fallbackLabel: "Next Day Delivery",
    price: 19.9,
    // Business days after earliest ship day
    minLeadDays: 1,
    maxLeadDays: 2,
    disallowDays: "saturday,sunday",
    allowDays: "",
  },
  {
    id: "standard",
    labelKey: "deliveryMethodStandard",
    fallbackLabel: "Standard Delivery",
    price: 12.9,
    minLeadDays: 3,
    maxLeadDays: 5,
    disallowDays: "saturday,sunday",
    allowDays: "",
  },
  {
    id: "saturday",
    labelKey: "deliveryMethodSaturday",
    fallbackLabel: "Saturday Delivery",
    price: 24.4,
    minLeadDays: 1,
    maxLeadDays: 14,
    disallowDays: "",
    allowDays: "saturday",
  },
  {
    id: "pickup",
    labelKey: "deliveryMethodPickup",
    fallbackLabel: "Pickup",
    price: 0,
    minLeadDays: 0,
    maxLeadDays: 7,
    disallowDays: "sunday",
    allowDays: "",
    isPickup: true,
  },
];

/**
 * Rough ETA lead days from postal/ZIP code.
 * Longer / remote prefixes get extra transit days.
 */
export function getPostalLeadDays(postalCode) {
  if (!postalCode) return 2;

  const normalized = String(postalCode).trim().toUpperCase().replace(/\s+/g, "");

  // UK-style outward codes
  if (/^(ZE|KW|HS|IV|PH)/.test(normalized)) return 4;
  if (/^(AB|DD|KA|PA|G|EH)/.test(normalized)) return 3;
  if (/^(TR|PL|EX|TQ|DT)/.test(normalized)) return 3;
  if (/^(BT|IM|JE|GY)/.test(normalized)) return 5;

  // US ZIP: remote Alaska / Hawaii
  if (/^(99|96|967|968)/.test(normalized)) return 5;

  // Numeric-only: treat high first digit as farther
  const digits = normalized.replace(/\D/g, "");
  if (digits.length >= 3) {
    const first = Number(digits[0]);
    if (first >= 8) return 3;
    if (first >= 5) return 2;
  }

  return 1;
}

export function formatDateISO(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseISODate(iso) {
  if (!iso) return null;
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

export function formatDisplayDate(iso, locale = "en") {
  const date = parseISODate(iso);
  if (!date) return "";
  return date.toLocaleDateString(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function isHoliday(date) {
  const mmdd = `${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  return HOLIDAYS.includes(mmdd);
}

function dayName(date) {
  return [
    "sunday",
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
  ][date.getDay()];
}

function isWeekend(date) {
  const day = date.getDay();
  return day === 0 || day === 6;
}

/**
 * Add calendar days, skipping weekends/holidays when skipNonBusiness is true.
 */
export function addLeadDays(fromDate, leadDays, {skipNonBusiness = true} = {}) {
  const result = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
  let remaining = Math.max(0, leadDays);

  while (remaining > 0) {
    result.setDate(result.getDate() + 1);
    if (skipNonBusiness && (isWeekend(result) || isHoliday(result))) {
      continue;
    }
    remaining -= 1;
  }

  // If we landed on a holiday/weekend and skipping, push forward
  if (skipNonBusiness) {
    while (isWeekend(result) || isHoliday(result)) {
      result.setDate(result.getDate() + 1);
    }
  }

  return result;
}

/**
 * Next date matching allowDays (e.g. saturday) on/after start.
 */
function nextAllowedDay(start, allowDays) {
  if (!allowDays) return start;
  const allowed = new Set(
    allowDays
      .split(",")
      .map((d) => d.trim().toLowerCase())
      .filter(Boolean),
  );
  const cursor = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  for (let i = 0; i < 21; i += 1) {
    if (allowed.has(dayName(cursor)) && !isHoliday(cursor)) {
      return cursor;
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return start;
}

/**
 * Build date-picker constraints for a method + postal code.
 */
export function getDateConstraints(methodId, postalCode, today = new Date()) {
  const method = DELIVERY_METHODS.find((m) => m.id === methodId) || DELIVERY_METHODS[1];
  const postalLead = getPostalLeadDays(postalCode);
  const totalLead = method.minLeadDays + (method.isPickup ? 0 : postalLead);

  const skipNonBusiness = !method.allowDays && Boolean(method.disallowDays);
  let earliest = addLeadDays(today, totalLead, {skipNonBusiness});

  if (method.allowDays) {
    earliest = nextAllowedDay(earliest, method.allowDays);
  }

  const latest = new Date(earliest);
  latest.setDate(latest.getDate() + Math.max(method.maxLeadDays, 14));

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  // Disallow everything before earliest, plus holidays in window
  const holidayDates = [];
  const cursor = new Date(earliest);
  while (cursor <= latest) {
    if (isHoliday(cursor)) {
      holidayDates.push(formatDateISO(cursor));
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  const disallowParts = [
    `--${formatDateISO(new Date(earliest.getFullYear(), earliest.getMonth(), earliest.getDate() - 1))}`,
    ...holidayDates,
  ];

  return {
    method,
    postalLead,
    totalLead,
    earliestISO: formatDateISO(earliest),
    latestISO: formatDateISO(latest),
    allow: `${formatDateISO(earliest)}--${formatDateISO(latest)}`,
    disallow: disallowParts.join(","),
    disallowDays: method.disallowDays || undefined,
    allowDays: method.allowDays || undefined,
    estimatedMessageDays: totalLead,
  };
}

export function getMethodById(id) {
  return DELIVERY_METHODS.find((m) => m.id === id) || DELIVERY_METHODS[1];
}
