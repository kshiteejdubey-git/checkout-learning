import '@shopify/ui-extensions/preact';
import {render} from "preact";
import {useEffect, useState} from "preact/hooks";

export default async () => {
  render(<GiftMessage />, document.body);
};

const ATTR_IS_GIFT = "is_gift";
const ATTR_GIFT_TO = "gift_recipient";
const ATTR_GIFT_MESSAGE = "gift_message";
const MAX_MESSAGE_LENGTH = 200;

function getAttr(key) {
  return shopify.attributes?.value?.find((a) => a.key === key)?.value || "";
}

function GiftMessage() {
  const canUpdateAttributes =
    shopify.instructions?.value?.attributes?.canUpdateAttributes !== false;

  const [isGift, setIsGift] = useState(getAttr(ATTR_IS_GIFT) === "true");
  const [recipient, setRecipient] = useState(getAttr(ATTR_GIFT_TO));
  const [message, setMessage] = useState(getAttr(ATTR_GIFT_MESSAGE));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState(null);

  // Keep local state in sync if attributes change elsewhere
  useEffect(() => {
    setIsGift(getAttr(ATTR_IS_GIFT) === "true");
    setRecipient(getAttr(ATTR_GIFT_TO));
    setMessage(getAttr(ATTR_GIFT_MESSAGE));
  }, [shopify.attributes?.value]);

  if (!canUpdateAttributes) return null;

  const remaining = Math.max(0, MAX_MESSAGE_LENGTH - message.length);

  const updateAttribute = async (key, value) => {
    if (!value) {
      return shopify.applyAttributeChange({
        type: "removeAttribute",
        key,
      });
    }
    return shopify.applyAttributeChange({
      type: "updateAttribute",
      key,
      value,
    });
  };

  const persistGift = async ({
    nextIsGift = isGift,
    nextRecipient = recipient,
    nextMessage = message,
    showSaved = false,
  } = {}) => {
    setSaving(true);
    setError(null);
    setSaved(false);

    try {
      if (!nextIsGift) {
        await updateAttribute(ATTR_IS_GIFT, "");
        await updateAttribute(ATTR_GIFT_TO, "");
        await updateAttribute(ATTR_GIFT_MESSAGE, "");
        return;
      }

      const trimmedMessage = nextMessage.trim().slice(0, MAX_MESSAGE_LENGTH);

      await updateAttribute(ATTR_IS_GIFT, "true");
      await updateAttribute(ATTR_GIFT_TO, nextRecipient.trim());
      await updateAttribute(ATTR_GIFT_MESSAGE, trimmedMessage);

      if (showSaved && trimmedMessage.length > 0) {
        setSaved(true);
      }
    } catch (err) {
      setError(err?.message || "Could not save gift message");
    } finally {
      setSaving(false);
    }
  };

  const onToggleGift = async (event) => {
    const checked = Boolean(
      event?.currentTarget?.checked ?? event?.target?.checked,
    );
    setIsGift(checked);
    setSaved(false);
    setError(null);
    await persistGift({nextIsGift: checked, showSaved: false});
  };

  const onSaveMessage = async () => {
    if (!message.trim()) {
      setSaved(false);
      setError("Please enter a gift message before saving");
      return;
    }
    await persistGift({showSaved: true});
  };

  return (
    <s-box border="base" borderRadius="base" padding="base">
      <s-stack gap="base">
        <s-stack gap="none">
          <s-heading>Gift options</s-heading>
          <s-text color="subdued">
            Add a personal note — it will appear on the packing slip
          </s-text>
        </s-stack>

        <s-checkbox
          checked={isGift}
          disabled={saving}
          label="This order is a gift"
          onChange={onToggleGift}
        />

        {isGift ? (
          <s-stack gap="base">
            <s-text-field
              label="Recipient name (optional)"
              value={recipient}
              autocomplete="name"
              disabled={saving}
              onInput={(event) => {
                const value = event?.currentTarget?.value ?? event?.target?.value ?? "";
                setRecipient(value);
                setSaved(false);
              }}
            />

            <s-text-area
              label="Gift message"
              value={message}
              rows={3}
              maxLength={MAX_MESSAGE_LENGTH}
              disabled={saving}
              onInput={(event) => {
                const value = event?.currentTarget?.value ?? event?.target?.value ?? "";
                setMessage(value.slice(0, MAX_MESSAGE_LENGTH));
                setSaved(false);
                setError(null);
              }}
            />

            <s-stack
              direction="inline"
              justifyContent="space-between"
              alignItems="center"
              gap="base"
            >
              <s-text color="subdued" type="small">
                {`${remaining} characters left`}
              </s-text>
              <s-button
                variant="primary"
                loading={saving}
                disabled={saving}
                onClick={onSaveMessage}
              >
                Save message
              </s-button>
            </s-stack>
          </s-stack>
        ) : null}

        {saved && isGift ? (
          <s-banner tone="success">
            <s-text>Gift message saved</s-text>
          </s-banner>
        ) : null}

        {error ? (
          <s-banner tone="critical">
            <s-text>{error}</s-text>
          </s-banner>
        ) : null}
      </s-stack>
    </s-box>
  );
}
