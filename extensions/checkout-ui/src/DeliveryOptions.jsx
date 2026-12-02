import '@shopify/ui-extensions/preact';
import {render} from "preact";
import {useEffect, useMemo, useState} from "preact/hooks";

export default async () => {
  render(<DeliveryOptions />, document.body);
};

const MODAL_ID = "delivery-options-auto-modal";
const ATTR_DATE = "delivery_date";
const ATTR_METHOD = "delivery_method";

const DELIVERY_METHODS = [
  {id: "next_day", label: "Next Day Delivery", price: 19.9, minLeadDays: 1, disallowDays: "saturday,sunday"},
  {id: "standard", label: "Standard Delivery", price: 12.9, minLeadDays: 3, disallowDays: "saturday,sunday"},
  {id: "saturday", label: "Saturday Delivery", price: 24.4, minLeadDays: 1, allowDays: "saturday"},
  {id: "pickup", label: "Pickup", price: 0, minLeadDays: 0, disallowDays: "sunday", isPickup: true},
];

function formatDateISO(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function formatDisplayDate(iso) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en", {day: "numeric", month: "long"});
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
  const n = String(postalCode).trim().toUpperCase().replace(/\s+/g, "");
  if (/^(ZE|KW|HS|IV|PH|BT|IM|JE|GY)/.test(n)) return 3;
  if (/^(AB|DD|KA|PA|G|EH|TR|PL|EX)/.test(n)) return 2;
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
  const allowed = new Set(allowDays.split(",").map((d) => d.trim().toLowerCase()).filter(Boolean));
  const cursor = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  for (let i = 0; i < 21; i += 1) {
    if (allowed.has(dayName(cursor))) return cursor;
    cursor.setDate(cursor.getDate() + 1);
  }
  return start;
}

function getDateConstraints(methodId, postalCode) {
  const method = DELIVERY_METHODS.find((m) => m.id === methodId) || DELIVERY_METHODS[1];
  const totalLead = method.minLeadDays + (method.isPickup ? 0 : getPostalLeadDays(postalCode));
  const skipWeekends = Boolean(method.disallowDays) && !method.allowDays;
  let earliest = addLeadDays(new Date(), totalLead, skipWeekends);
  if (method.allowDays) earliest = nextAllowedDay(earliest, method.allowDays);
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return {
    earliestISO: formatDateISO(earliest),
    yesterdayISO: formatDateISO(yesterday),
    viewMonth: formatDateISO(earliest).slice(0, 7),
    disallowDays: method.disallowDays || "",
    allowDays: method.allowDays || "",
  };
}

function DeliveryOptions() {
  const postalCode = shopify.shippingAddress?.value?.zip || "";
  const currencyCode = shopify.cost?.subtotalAmount?.value?.currencyCode;
  const existingDate = shopify.attributes?.value?.find((a) => a.key === ATTR_DATE)?.value;
  const existingMethod = shopify.attributes?.value?.find((a) => a.key === ATTR_METHOD)?.value;

  const [methodId, setMethodId] = useState(existingMethod || "saturday");
  const [selectedDate, setSelectedDate] = useState(existingDate || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [confirmed, setConfirmed] = useState(Boolean(existingDate));

  const constraints = useMemo(() => getDateConstraints(methodId, postalCode), [methodId, postalCode]);

  useEffect(() => {
    if (!selectedDate || selectedDate < constraints.earliestISO) {
      setSelectedDate(constraints.earliestISO);
    }
  }, [constraints.earliestISO, methodId, postalCode]);

  const formatMoney = (amount) => {
    try {
      if (currencyCode) return shopify.i18n.formatCurrency(amount, {currency: currencyCode});
      return shopify.i18n.formatCurrency(amount);
    } catch {
      return amount === 0 ? "Free" : `$${Number(amount).toFixed(2)}`;
    }
  };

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
      setError(err?.message || "Could not save");
    } finally {
      setSaving(false);
    }
  };

  const onDateChange = (event) => {
    const value = event?.currentTarget?.value || event?.target?.value;
    if (value) {
      setSelectedDate(value);
      setConfirmed(false);
    }
  };

  return (
    <s-stack gap="small">
      <s-banner tone={confirmed ? "success" : "info"}>
        <s-stack gap="small" direction="inline" justifyContent="space-between" alignItems="center">
          <s-text>
            {confirmed ? `${method.label} · ${displayDate}` : "Select your preferred delivery date"}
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
                name="delivery-method-auto"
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
                  onChange={onDateChange}
                />
              ) : constraints.disallowDays ? (
                <s-date-picker
                  type="single"
                  value={dateValue}
                  view={constraints.viewMonth}
                  disallow={`--${constraints.yesterdayISO}`}
                  disallowDays={constraints.disallowDays}
                  onChange={onDateChange}
                />
              ) : (
                <s-date-picker
                  type="single"
                  value={dateValue}
                  view={constraints.viewMonth}
                  disallow={`--${constraints.yesterdayISO}`}
                  onChange={onDateChange}
                />
              )}
            </s-grid-item>
          </s-grid>

          {error ? <s-banner tone="critical"><s-text>{error}</s-text></s-banner> : null}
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
