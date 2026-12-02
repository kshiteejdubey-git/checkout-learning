import '@shopify/ui-extensions/preact';
import {render} from "preact";
import {useState} from "preact/hooks";

export default async () => {
  render(<QuantitySelector />, document.body);
};

function QuantitySelector() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const cartLine = shopify.target?.value;
  if (!cartLine) return null;

  const currentQuantity = cartLine.quantity;
  const lineId = cartLine.id;

  const canUpdate = shopify.instructions?.value?.lines?.canUpdateCartLine !== false;
  const canRemove = shopify.instructions?.value?.lines?.canRemoveCartLine !== false;

  const updateQuantity = async (newQuantity) => {
    if (loading) return;
    setLoading(true);
    setError(null);

    try {
      if (newQuantity <= 0) {
        if (!canRemove) {
          setLoading(false);
          return;
        }
        const result = await shopify.applyCartLinesChange({
          type: 'removeCartLine',
          id: lineId,
          quantity: currentQuantity,
        });
        if (result && result.type === 'error') {
          setError(result.message);
        }
      } else {
        if (!canUpdate) {
          setLoading(false);
          return;
        }
        const result = await shopify.applyCartLinesChange({
          type: 'updateCartLine',
          id: lineId,
          quantity: newQuantity,
        });
        if (result && result.type === 'error') {
          setError(result.message);
        }
      }
    } catch (err) {
      setError(err?.message || 'Failed to update quantity');
    } finally {
      setLoading(false);
    }
  };

  return (
    <s-stack gap="small-200">
      <s-stack direction="inline" alignItems="center" gap="small-100">
        <s-box
          border="base"
          borderRadius="base"
          background="subdued"
          padding="none"
        >
          <s-stack direction="inline" gap="none" alignItems="center">
            <s-clickable
              type="button"
              padding="small-200"
              onClick={() => updateQuantity(currentQuantity - 1)}
              disabled={loading || (!canUpdate && currentQuantity > 1) || (!canRemove && currentQuantity === 1)}
              accessibilityLabel="Decrease quantity"
            >
              <s-icon type="minus" size="small-100" />
            </s-clickable>

            <s-box paddingInline="small">
              {loading ? (
                <s-spinner size="small-100" />
              ) : (
                <s-text type="strong">
                  {currentQuantity}
                </s-text>
              )}
            </s-box>

            <s-clickable
              type="button"
              padding="small-200"
              onClick={() => updateQuantity(currentQuantity + 1)}
              disabled={loading || !canUpdate}
              accessibilityLabel="Increase quantity"
            >
              <s-icon type="plus" size="small-100" />
            </s-clickable>
          </s-stack>
        </s-box>
      </s-stack>

      {error && (
        <s-text tone="critical" type="small">
          {error}
        </s-text>
      )}
    </s-stack>
  );
}
