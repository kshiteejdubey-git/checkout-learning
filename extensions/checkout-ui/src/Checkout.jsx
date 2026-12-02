import '@shopify/ui-extensions/preact';
import {render} from "preact";
import {useState} from "preact/hooks";

// 1. Export the extension
export default async () => {
  render(<Extension />, document.body);
};

function Extension() {
  if (!shopify.instructions.value.metafields.canSetCartMetafields) {
    return (
      <s-banner heading="checkout-ui" tone="warning">
        {shopify.i18n.translate("metafieldChangesAreNotSupported")}
      </s-banner>
    );
  }

  const freeGiftRequested = shopify.appMetafields.value.find(
    (appMetafield) =>
      appMetafield.target.type === "cart" &&
      appMetafield.metafield.namespace === "$app" &&
      appMetafield.metafield.key === "requestedFreeGift",
  );

  const [checked, setChecked] = useState(freeGiftRequested?.metafield?.value === "true");
  const [status, setStatus] = useState("");

  return (
    <s-banner heading="checkout-ui">
      <s-stack gap="base">
        <s-text>
          {shopify.i18n.translate("welcome", {
            target: <s-text type="emphasis">{shopify.extension.target}</s-text>,
          })}
        </s-text>
        <s-checkbox
          checked={checked}
          onChange={onCheckboxChange}
          label={shopify.i18n.translate("iWouldLikeAFreeGiftWithMyOrder")}
        />
      </s-stack>
    </s-banner>
  )

  async function onCheckboxChange(e) {
    const isChecked = e?.target ? e.target.checked : (typeof e === 'boolean' ? e : !checked);
    setChecked(isChecked);

    try {
      // 1. Update Cart Metafield
      const mfResult = await shopify.applyMetafieldChange({
        type: "updateCartMetafield",
        metafield: {
          namespace: "$app",
          key: "requestedFreeGift",
          value: isChecked ? "true" : "false",
          type: "boolean",
        },
      });

      // 2. Update Cart Attribute
      const attrResult = isChecked
        ? await shopify.applyAttributeChange({
            type: "updateAttribute",
            key: "requestedFreeGift",
            value: "true",
          })
        : await shopify.applyAttributeChange({
            type: "removeAttribute",
            key: "requestedFreeGift",
          });
    } catch (err) {
      setStatus(`Failed: ${err.message}`);
    }
  }
}