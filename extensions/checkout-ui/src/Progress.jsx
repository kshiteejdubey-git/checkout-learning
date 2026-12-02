import '@shopify/ui-extensions/preact';
import {render} from "preact";
import {useEffect, useMemo, useState} from "preact/hooks";

export default async () => {
  render(<Extension />, document.body);
};

const THRESHOLD = 100;
const MODAL_ID = "smart-delivery-options-modal";
const ATTR_DATE = "delivery_date";
const ATTR_METHOD = "delivery_method";

const DELIVERY_METHODS = [
  {
    id: "next_day",
    label: "Next Day Delivery",
    price: 19.9,
    minLeadDays: 1,
    disallowDays: "saturday,sunday",
  },
  {
    id: "standard",
    label: "Standard Delivery",
    price: 12.9,
    minLeadDays: 3,
    disallowDays: "saturday,sunday",
  },
  {
    id: "saturday",
    label: "Saturday Delivery",
    price: 24.4,
    minLeadDays: 1,
    allowDays: "saturday",
  },
  {
    id: "pickup",
    label: "Pickup",
    price: 0,
    minLeadDays: 0,
    disallowDays: "sunday",
    isPickup: true,
  },
];

function formatDateISO(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseISODate(iso) {
  if (!iso) return null;
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

function formatDisplayDate(iso) {
  const date = parseISODate(iso);
  if (!date) return "";
  return date.toLocaleDateString("en", {day: "numeric", month: "long"});
}

function isWeekend(date) {
  const day = date.getDay();
  return day === 0 || day === 6;
}

function dayName(date) {
  return ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"][date.getDay()];
}

function getPostalLeadDays(postalCode) {
  if (!postalCode) return 1;
  const normalized = String(postalCode).trim().toUpperCase().replace(/\s+/g, "");
  if (/^(ZE|KW|HS|IV|PH|BT|IM|JE|GY)/.test(normalized)) return 3;
  if (/^(AB|DD|KA|PA|G|EH|TR|PL|EX)/.test(normalized)) return 2;
  return 1;
}

function addLeadDays(fromDate, leadDays, skipWeekends) {
  const result = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
  let remaining = Math.max(0, leadDays);
  while (remaining > 0) {
    result.setDate(result.getDate() + 1);
    if (skipWeekends && isWeekend(result)) continue;
    remaining -= 1;
  }
  if (skipWeekends) {
    while (isWeekend(result)) result.setDate(result.getDate() + 1);
  }
  return result;
}

function nextAllowedDay(start, allowDays) {
  if (!allowDays) return start;
  const allowed = new Set(
    allowDays.split(",").map((d) => d.trim().toLowerCase()).filter(Boolean),
  );
  const cursor = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  for (let i = 0; i < 21; i += 1) {
    if (allowed.has(dayName(cursor))) return cursor;
    cursor.setDate(cursor.getDate() + 1);
  }
  return start;
}

function getDateConstraints(methodId, postalCode) {
  const method = DELIVERY_METHODS.find((m) => m.id === methodId) || DELIVERY_METHODS[1];
  const postalLead = method.isPickup ? 0 : getPostalLeadDays(postalCode);
  const totalLead = method.minLeadDays + postalLead;
  const skipWeekends = Boolean(method.disallowDays) && !method.allowDays;

  let earliest = addLeadDays(new Date(), totalLead, skipWeekends);
  if (method.allowDays) earliest = nextAllowedDay(earliest, method.allowDays);

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);

  // Only block past dates — no holiday list
  return {
    method,
    totalLead,
    earliestISO: formatDateISO(earliest),
    yesterdayISO: formatDateISO(yesterday),
    viewMonth: formatDateISO(earliest).slice(0, 7),
    disallowDays: method.disallowDays || "",
    allowDays: method.allowDays || "",
  };
}

function Extension() {
  const subtotal = Number(shopify.cost?.subtotalAmount?.value?.amount) || 0;
  const currencyCode = shopify.cost?.subtotalAmount?.value?.currencyCode || undefined;
  const isUnlocked = subtotal >= THRESHOLD;
  const remaining = Math.max(0, THRESHOLD - subtotal);
  const progressPercent = Math.min(100, Math.max(0, Math.round((subtotal / THRESHOLD) * 100)));

  const formatMoney = (amount) => {
    try {
      if (currencyCode) return shopify.i18n.formatCurrency(amount, {currency: currencyCode});
      return shopify.i18n.formatCurrency(amount);
    } catch {
      return amount === 0 ? "Free" : `$${Number(amount).toFixed(2)}`;
    }
  };

  return (
    <s-stack gap="base">
      <s-banner
        tone={isUnlocked ? "success" : "info"}
        heading={isUnlocked ? "Free Shipping Unlocked!" : "Free Shipping"}
      >
        <s-stack gap="small">
          <s-text>
            {isUnlocked
              ? "Congratulations! Your order qualifies for Free Shipping."
              : `Add ${formatMoney(remaining)} more to unlock Free Shipping!`}
          </s-text>
          <s-progress
            max={THRESHOLD}
            value={Math.max(0, Math.min(subtotal, THRESHOLD))}
            accessibilityLabel={`Progress: ${progressPercent}%`}
          />
          <s-text color="subdued" type="small">
            {`${formatMoney(subtotal)} of ${formatMoney(THRESHOLD)} (${progressPercent}%)`}
          </s-text>
        </s-stack>
      </s-banner>

      <DeliveryOptionsPopup formatMoney={formatMoney} />
    </s-stack>
  );
}

function DeliveryOptionsPopup({formatMoney}) {
  const postalCode = shopify.shippingAddress?.value?.zip || "";
  const existingDate = shopify.attributes?.value?.find((a) => a.key === ATTR_DATE)?.value;
  const existingMethod = shopify.attributes?.value?.find((a) => a.key === ATTR_METHOD)?.value;

  const [methodId, setMethodId] = useState(existingMethod || "saturday");
  const [selectedDate, setSelectedDate] = useState(existingDate || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [confirmed, setConfirmed] = useState(Boolean(existingDate));

  const constraints = useMemo(
    () => getDateConstraints(methodId, postalCode),
    [methodId, postalCode],
  );

  useEffect(() => {
    if (!selectedDate || selectedDate < constraints.earliestISO) {
      setSelectedDate(constraints.earliestISO);
    }
  }, [constraints.earliestISO, methodId, postalCode]);

  const displayDate = formatDisplayDate(selectedDate || constraints.earliestISO);
  const method = DELIVERY_METHODS.find((m) => m.id === methodId) || DELIVERY_METHODS[2];
  const dateValue = selectedDate || constraints.earliestISO;

  const save = async () => {
    const dateISO = selectedDate || constraints.earliestISO;
    if (!dateISO) return;
    setSaving(true);
    setError(null);
    try {
      await shopify.applyAttributeChange({type: "updateAttribute", key: ATTR_DATE, value: dateISO});
      await shopify.applyAttributeChange({type: "updateAttribute", key: ATTR_METHOD, value: methodId});
      setConfirmed(true);
    } catch (err) {
      setError(err?.message || "Could not save delivery preference");
    } finally {
      setSaving(false);
    }
  };

  return (
    <s-stack gap="small">
      <s-banner tone={confirmed ? "success" : "info"}>
        <s-stack gap="small" direction="inline" justifyContent="space-between" alignItems="center">
          <s-text>
            {confirmed
              ? `${method.label} · ${displayDate}`
              : "Select your preferred delivery date"}
          </s-text>
          <s-button variant="secondary" commandFor={MODAL_ID} command="--show">
            Delivery Options
          </s-button>
        </s-stack>
      </s-banner>

      <s-modal id={MODAL_ID} heading="Delivery Options" size="large-100" padding="base">
        <s-stack gap="base">
          <s-grid gridTemplateColumns="1fr 1fr" gap="large">
            <s-grid-item>
              <s-choice-list
                name="delivery-method"
                label="Select a delivery method:"
                values={[methodId]}
                onChange={(event) => {
                  const values = event?.currentTarget?.values || event?.target?.values;
                  const next = Array.isArray(values) ? values[0] : values;
                  if (next) {
                    setMethodId(next);
                    setConfirmed(false);
                  }
                }}
              >
                {DELIVERY_METHODS.map((m) => (
                  <s-choice key={m.id} value={m.id}>
                    {m.label}
                    <s-text slot="secondaryContent" type="small">
                      {m.price === 0 ? "Free" : formatMoney(m.price)}
                    </s-text>
                    {m.isPickup ? (
                      <s-stack slot="selectedContent" gap="none">
                        <s-text type="small">Select point</s-text>
                        <s-text color="subdued" type="small">
                          Huddersfield Store HD2 1UA, London
                        </s-text>
                      </s-stack>
                    ) : null}
                  </s-choice>
                ))}
              </s-choice-list>
            </s-grid-item>

            <s-grid-item>
              {constraints.allowDays ? (
                <s-date-picker
                  type="single"
                  value={dateValue}
                  view={constraints.viewMonth}
                  disallow={`--${constraints.yesterdayISO}`}
                  allowDays={constraints.allowDays}
                  onChange={(event) => {
                    const value = event?.currentTarget?.value || event?.target?.value;
                    if (value) {
                      setSelectedDate(value);
                      setConfirmed(false);
                    }
                  }}
                />
              ) : constraints.disallowDays ? (
                <s-date-picker
                  type="single"
                  value={dateValue}
                  view={constraints.viewMonth}
                  disallow={`--${constraints.yesterdayISO}`}
                  disallowDays={constraints.disallowDays}
                  onChange={(event) => {
                    const value = event?.currentTarget?.value || event?.target?.value;
                    if (value) {
                      setSelectedDate(value);
                      setConfirmed(false);
                    }
                  }}
                />
              ) : (
                <s-date-picker
                  type="single"
                  value={dateValue}
                  view={constraints.viewMonth}
                  disallow={`--${constraints.yesterdayISO}`}
                  onChange={(event) => {
                    const value = event?.currentTarget?.value || event?.target?.value;
                    if (value) {
                      setSelectedDate(value);
                      setConfirmed(false);
                    }
                  }}
                />
              )}
            </s-grid-item>
          </s-grid>

          {error ? (
            <s-banner tone="critical">
              <s-text>{error}</s-text>
            </s-banner>
          ) : null}

          <s-text color="subdued">{`Your delivery date is ${displayDate}`}</s-text>
        </s-stack>

        <s-button
          slot="primary-action"
          variant="primary"
          loading={saving}
          disabled={saving}
          onClick={save}
          commandFor={MODAL_ID}
          command="--hide"
        >
          Continue
        </s-button>
      </s-modal>
    </s-stack>
  );
}
