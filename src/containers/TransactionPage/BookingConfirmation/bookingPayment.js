import { types as sdkTypes } from '../../../util/sdkLoader';
import {
  LINE_ITEM_CUSTOMER_COMMISSION,
  LINE_ITEM_PROMO_DISCOUNT,
  LINE_ITEM_PROVIDER_COMMISSION,
} from '../../../util/types';

const { Money } = sdkTypes;

const sum = lines => lines.reduce((total, line) => total + (line.lineTotal?.amount || 0), 0);

/**
 * What the client paid and what came back, from the transaction's own line items.
 *
 * Why not `payinTotal`: after a refund Sharetribe adds a reversal of every line (`reversal: true`,
 * negative) and `payinTotal` becomes 0, so a page that shows it says "Total paid $0.00" for a session
 * that was paid in full and then refunded. The lines that are not reversals are what was paid; the
 * reversals are what came back (and there are none after a late cancellation, which is charged).
 *
 * @param {Object} transaction
 * @returns {{
 *   currency: string|null,
 *   session: Money|null,   the session's price
 *   promo: Money|null,     the promo discount (negative), if there was one
 *   paid: Money|null,      what the client paid in all
 *   refunded: Money|null,  what came back (positive), when a refund has been made
 * }}
 */
export const getPaymentSummary = transaction => {
  const lines = (transaction?.attributes?.lineItems || []).filter(li =>
    li.includeFor?.includes('customer')
  );
  const paidLines = lines.filter(li => !li.reversal);
  const reversals = lines.filter(li => li.reversal);

  const sessionLine = paidLines.find(
    li =>
      ![
        LINE_ITEM_PROMO_DISCOUNT,
        LINE_ITEM_PROVIDER_COMMISSION,
        LINE_ITEM_CUSTOMER_COMMISSION,
      ].includes(li.code)
  );
  const promoLine = paidLines.find(li => li.code === LINE_ITEM_PROMO_DISCOUNT);

  const payin = transaction?.attributes?.payinTotal;
  const currency =
    sessionLine?.lineTotal?.currency ||
    paidLines[0]?.lineTotal?.currency ||
    payin?.currency ||
    null;
  const money = amount => (currency ? new Money(amount, currency) : null);

  // With no line items to add up (a transaction read without them), the payin is all there is.
  const paidAmount = paidLines.length > 0 ? sum(paidLines) : payin?.amount || 0;

  return {
    currency,
    session: sessionLine ? sessionLine.lineTotal : null,
    promo: promoLine ? promoLine.lineTotal : null,
    paid: paidAmount > 0 ? money(paidAmount) : null,
    refunded: reversals.length > 0 && sum(reversals) < 0 ? money(-sum(reversals)) : null,
  };
};
