import '@shopify/ui-extensions/preact';
import {render} from "preact";
import {useEffect, useState} from "preact/hooks";

export default async () => {
  render(<Upsell />, document.body);
};

const OFFERS_QUERY = `#graphql
  query CheckoutUpsellOffers {
    products(first: 8, sortKey: BEST_SELLING) {
      nodes {
        id
        title
        featuredImage {
          url
          altText
        }
        variants(first: 1) {
          nodes {
            id
            title
            availableForSale
            price {
              amount
              currencyCode
            }
            image {
              url
              altText
            }
          }
        }
      }
    }
  }
`;

function Upsell() {
  const canAdd = shopify.instructions?.value?.lines?.canAddCartLine !== false;
  const cartLines = shopify.lines?.value || [];

  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addingId, setAddingId] = useState(null);
  const [error, setError] = useState(null);
  const [addedId, setAddedId] = useState(null);

  const cartVariantIds = new Set(
    cartLines.map((line) => line?.merchandise?.id).filter(Boolean),
  );

  // Hide "Added to your order" when that item is removed from cart (qty button / remove)
  useEffect(() => {
    if (addedId && !cartVariantIds.has(addedId)) {
      setAddedId(null);
    }
  }, [addedId, cartLines]);

  useEffect(() => {
    let cancelled = false;

    async function loadOffers() {
      if (!canAdd) {
        setLoading(false);
        return;
      }

      try {
        const result = await shopify.query(OFFERS_QUERY);
        if (cancelled) return;

        if (result?.errors?.length) {
          console.error(result.errors);
          setOffers([]);
          setLoading(false);
          return;
        }

        const products = result?.data?.products?.nodes || [];

        const nextOffers = products
          .map((product) => {
            const variant = product?.variants?.nodes?.[0];
            if (!variant?.id || !variant.availableForSale) return null;
            if (cartVariantIds.has(variant.id)) return null;

            return {
              productId: product.id,
              title: product.title,
              imageUrl: variant.image?.url || product.featuredImage?.url,
              imageAlt: variant.image?.altText || product.featuredImage?.altText || product.title,
              variantId: variant.id,
              priceAmount: Number(variant.price?.amount || 0),
              currencyCode: variant.price?.currencyCode,
            };
          })
          .filter(Boolean)
          .slice(0, 2);

        setOffers(nextOffers);
      } catch (err) {
        console.error(err);
        if (!cancelled) setOffers([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadOffers();
    return () => {
      cancelled = true;
    };
  }, [canAdd, cartLines]);

  if (!canAdd) return null;
  if (loading) {
    return (
      <s-box padding="base">
        <s-stack direction="inline" gap="small" alignItems="center">
          <s-spinner accessibilityLabel="Loading offers" />
          <s-text color="subdued">Finding offers for you…</s-text>
        </s-stack>
      </s-box>
    );
  }
  if (!offers.length && !addedId) return null;

  const formatMoney = (amount, currencyCode) => {
    try {
      if (currencyCode) {
        return shopify.i18n.formatCurrency(amount, {currency: currencyCode});
      }
      return shopify.i18n.formatCurrency(amount);
    } catch {
      return `$${Number(amount || 0).toFixed(2)}`;
    }
  };

  const addOffer = async (offer) => {
    if (addingId) return;
    setAddingId(offer.variantId);
    setError(null);

    try {
      const result = await shopify.applyCartLinesChange({
        type: "addCartLine",
        merchandiseId: offer.variantId,
        quantity: 1,
      });

      if (result?.type === "error") {
        setError("Could not add this item. Please try again.");
        console.error(result.message);
      } else {
        setAddedId(offer.variantId);
        setOffers((current) => current.filter((item) => item.variantId !== offer.variantId));
      }
    } catch (err) {
      setError(err?.message || "Could not add this item. Please try again.");
    } finally {
      setAddingId(null);
    }
  };

  return (
    <s-box border="base" borderRadius="base" padding="base">
      <s-stack gap="base">
        <s-stack gap="none">
          <s-heading>Complete your order</s-heading>
          <s-text color="subdued">Customers often add these with their purchase</s-text>
        </s-stack>

        {offers.map((offer) => (
          <s-grid
            key={offer.variantId}
            gridTemplateColumns="64px 1fr auto"
            gap="base"
            alignItems="center"
          >
            <s-grid-item>
              {offer.imageUrl ? (
                <s-image
                  src={offer.imageUrl}
                  alt={offer.imageAlt}
                  aspectRatio="1"
                  borderRadius="base"
                  objectFit="cover"
                />
              ) : (
                <s-box
                  background="subdued"
                  borderRadius="base"
                  inlineSize="64px"
                  blockSize="64px"
                />
              )}
            </s-grid-item>

            <s-grid-item>
              <s-stack gap="none">
                <s-text type="strong">{offer.title}</s-text>
                <s-text color="subdued">
                  {formatMoney(offer.priceAmount, offer.currencyCode)}
                </s-text>
              </s-stack>
            </s-grid-item>

            <s-grid-item>
              <s-button
                variant="secondary"
                loading={addingId === offer.variantId}
                disabled={Boolean(addingId)}
                accessibilityLabel={`Add ${offer.title} to order`}
                onClick={() => addOffer(offer)}
              >
                Add
              </s-button>
            </s-grid-item>
          </s-grid>
        ))}

        {addedId ? (
          <s-banner tone="success">
            <s-text>Added to your order</s-text>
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
