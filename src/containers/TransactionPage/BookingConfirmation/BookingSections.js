import React, { useState } from 'react';
import classNames from 'classnames';

import { FormattedMessage, useIntl } from '../../../util/reactIntl';
import { CoachPhoto, IconSpinner, NamedLink, ReviewRating } from '../../../components';
import { IconPrep } from '../../ListingPage/SessionPage/SessionIcons';
import { safeExternalUrl } from '../../ListingPage/SessionPage/sessionPageHelpers';

import css from './BookingConfirmation.module.css';
import { sessionRoute } from '../../../util/slugLinks';

const boldTag = chunks => <b>{chunks}</b>;

/**
 * "What happens next." Three numbered steps: check your inbox; "Before your session" (the session's
 * own `pre_work` text, and an outlined button to its prep link if it has one: left out when it has
 * neither); join from here or the invite. The numbers close up when the middle step is left out.
 */
export const NextSteps = ({ preWork, prepLink }) => {
  const text = typeof preWork === 'string' ? preWork.trim() : '';
  const href = safeExternalUrl(prepLink);
  const hasPrep = text.length > 0 || !!href;
  const steps = ['inbox', ...(hasPrep ? ['prep'] : []), 'join'];

  return (
    <section aria-labelledby="next-steps-title" className={css.next}>
      <h2 id="next-steps-title" className={css.nextHeading}>
        <FormattedMessage id="BookingConfirmation.nextHeading" values={{ b: boldTag }} />
      </h2>
      <ol className={css.steps}>
        {steps.map((step, index) => (
          <li key={step} className={css.step}>
            <span aria-hidden="true" className={css.stepNumber}>
              {index + 1}
            </span>
            <div>
              {step === 'inbox' ? (
                <>
                  <b>
                    <FormattedMessage id="BookingConfirmation.stepInboxTitle" />
                  </b>
                  <br />
                  <FormattedMessage id="BookingConfirmation.stepInboxText" />
                </>
              ) : null}
              {step === 'prep' ? (
                <>
                  <b>
                    <FormattedMessage id="BookingConfirmation.stepPrepTitle" />
                  </b>
                  {text ? (
                    <>
                      <br />
                      <span className={css.prepText}>{text}</span>
                    </>
                  ) : null}
                  {href ? (
                    <>
                      <br />
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={css.prepButton}
                      >
                        <IconPrep size={18} />
                        <FormattedMessage id="BookingConfirmation.prepButton" />
                      </a>
                    </>
                  ) : null}
                </>
              ) : null}
              {step === 'join' ? (
                <>
                  <b>
                    <FormattedMessage id="BookingConfirmation.stepJoinTitle" />
                  </b>
                  <br />
                  <FormattedMessage id="BookingConfirmation.stepJoinText" />
                </>
              ) : null}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
};

/**
 * "Message Maya": the latest two messages (three lines each at most), the way to the whole
 * conversation, and a box to write one. The note the client wrote when booking is the first thing
 * they said, so it leads the conversation here.
 *
 * @param {Object} props
 * @param {Array} props.messages message entities, oldest first
 * @param {string} [props.note] the note written at checkout
 * @param {string} props.currentUserId the client's own user id
 * @param {string} props.coachName
 * @param {string} props.coachFirstName
 * @param {Object} [props.coachImage]
 * @param {boolean} props.canSend false when messaging is not allowed (a banned or deleted user)
 * @param {(text: string, form: {reset: Function}) => void} props.onSend
 * @param {boolean} [props.sending]
 * @param {Object} [props.sendError]
 */
export const MessageCard = props => {
  const {
    messages = [],
    note,
    currentUserId,
    coachName,
    coachFirstName,
    coachImage,
    canSend,
    onSend,
    sending,
    sendError,
  } = props;
  const intl = useIntl();
  const [text, setText] = useState('');

  const bubbles = [
    ...(note ? [{ id: 'note', content: note, mine: true }] : []),
    ...messages.map(m => ({
      id: m.id?.uuid || m.id,
      content: m.attributes?.content,
      mine: !!currentUserId && m.sender?.id?.uuid === currentUserId,
    })),
  ]
    .filter(b => b.content)
    .slice(-2);

  const submit = event => {
    event.preventDefault();
    const value = text.trim();
    if (!value || sending) return;
    onSend(value, { reset: () => setText('') });
  };

  return (
    <section aria-labelledby="message-card-title" className={css.messageCard}>
      <div className={css.messageHead}>
        <CoachPhoto className={css.messagePhoto} image={coachImage} name={coachName} sizes="48px" />
        <h2 id="message-card-title" className={css.messageTitle}>
          <FormattedMessage
            id="BookingConfirmation.messageTitle"
            values={{ name: coachFirstName }}
          />
        </h2>
      </div>

      {bubbles.length > 0 ? (
        <div className={css.bubbles} data-testid="message-bubbles">
          {bubbles.map(b => (
            <div key={b.id} className={classNames(css.bubble, b.mine ? css.mine : css.theirs)}>
              {b.content}
            </div>
          ))}
        </div>
      ) : null}

      <NamedLink name="InboxPage" params={{ tab: 'orders' }} className={css.inboxLink}>
        <FormattedMessage id="BookingConfirmation.wholeConversation" />
      </NamedLink>

      {canSend ? (
        <form className={css.sendRow} onSubmit={submit}>
          <label htmlFor="booking-message" className={css.visuallyHidden}>
            <FormattedMessage id="BookingConfirmation.messageLabel" />
          </label>
          <input
            id="booking-message"
            type="text"
            className={css.sendInput}
            value={text}
            placeholder={intl.formatMessage({ id: 'BookingConfirmation.messagePlaceholder' })}
            onChange={e => setText(e.target.value)}
          />
          <button type="submit" className={css.sendButton} disabled={!text.trim() || sending}>
            <FormattedMessage id="BookingConfirmation.send" />
          </button>
        </form>
      ) : (
        <p className={css.cantSend}>
          <FormattedMessage id="TransactionPanel.sendingMessageNotAllowed" />
        </p>
      )}
      {sendError ? (
        <p className={css.sendError} role="alert">
          <FormattedMessage id="BookingConfirmation.sendFailed" />
        </p>
      ) : null}
    </section>
  );
};

/**
 * The payment box: what the client paid (the session's price, a promo discount if there was one, the
 * total), and after a refund what came back. A late cancellation is charged, so it has no refund line.
 *
 * @param {Object} props
 * @param {string} props.sessionPriceText
 * @param {string} [props.promoCode]
 * @param {string} [props.discountText]
 * @param {string} props.paidText what was paid, before any refund
 * @param {string} [props.refundedText] what came back, shown as "Refunded −$X"
 * @param {boolean} [props.cancelled] the session is cancelled: "Paid" rather than "Total paid"
 */
export const PaymentBox = ({
  sessionPriceText,
  promoCode,
  discountText,
  paidText,
  refundedText,
  cancelled,
}) => (
  <section aria-labelledby="payment-title" className={css.payment}>
    <h2 id="payment-title" className={css.paymentTitle}>
      <FormattedMessage id="BookingConfirmation.paymentTitle" />
    </h2>
    {sessionPriceText ? (
      <div className={css.paymentRow}>
        <span>
          <FormattedMessage id="BookingConfirmation.sessionPrice" />
        </span>
        <span data-testid="payment-session">{sessionPriceText}</span>
      </div>
    ) : null}
    {discountText ? (
      <div className={css.paymentRow}>
        <span>
          <FormattedMessage id="CheckoutPage.promo.applied" values={{ code: promoCode || '' }} />
        </span>
        <span data-testid="payment-discount">{discountText}</span>
      </div>
    ) : null}
    <div className={classNames(css.paymentRow, css.paymentTotal)}>
      <b>
        <FormattedMessage
          id={cancelled ? 'BookingConfirmation.paid' : 'BookingConfirmation.totalPaid'}
        />
      </b>
      <b data-testid="payment-total">{paidText}</b>
    </div>
    {refundedText ? (
      <div className={classNames(css.paymentRow, css.paymentRefund)}>
        <b>
          <FormattedMessage id="BookingConfirmation.refunded" />
        </b>
        <b data-testid="payment-refund">{refundedText}</b>
      </div>
    ) : null}
  </section>
);

/**
 * The cancelled-state panel (docs/design/booking-confirmation/ States): a maroon card that says what
 * happened to the session and the money, by who cancelled, and a way to book again. The canvas
 * board also repeats "Session cancelled." as its title; the page's hero already says it, so the panel
 * leaves it out rather than say it twice a few centimetres apart.
 *
 *   client    the client cancelled early: "You cancelled this session. You've been refunded $X in full."
 *   late      the client cancelled inside 48 hours: "...charged in full. We've let {Coach} know."
 *   coach     the coach cancelled, here or in her calendar: "{Coach} had to cancel, so we've refunded you in full."
 *   operator  cancelled with nothing recording who: "This session was cancelled, so we've refunded you in full."
 *   unknown   just cancelled here, the outcome not known yet
 */
export const CancelledSection = ({ kind, coachFirstName, refundText, listing }) => {
  const refunds = kind === 'client' || kind === 'coach' || kind === 'operator';
  const hasAmount = kind === 'client' && !!refundText;
  const messageId =
    kind === 'client' && !hasAmount
      ? 'BookingConfirmation.cancelled.clientNoAmount'
      : `BookingConfirmation.cancelled.${kind}`;
  const againId =
    kind === 'coach' ? 'BookingConfirmation.bookAnotherTime' : 'BookingConfirmation.bookAgain';
  return (
    <section className={css.cancelled} role="status" data-testid="cancelled-section">
      <p className={css.cancelledText}>
        <FormattedMessage
          id={messageId}
          values={{ name: coachFirstName, amount: refundText || '' }}
        />
      </p>
      {refunds ? (
        <p className={css.cancelledNote}>
          <FormattedMessage id="BookingConfirmation.cancelled.refundNote" />
        </p>
      ) : null}
      <NamedLink {...sessionRoute(listing)} className={css.lavenderLink}>
        <FormattedMessage id={againId} values={{ name: coachFirstName }} />
      </NamedLink>
    </section>
  );
};

/**
 * The reviews written about this session, the one thing the old "Conversation and activity" list
 * showed that nothing else on this page does: what the client said, and what the coach said about
 * them once it is public. Left out when there are none.
 *
 * @param {Object} props
 * @param {Array} props.reviews the transaction's review entities
 * @param {string} props.currentUserId the client's own user id
 * @param {string} props.coachFirstName
 */
export const ReviewsSection = ({ reviews = [], currentUserId, coachFirstName }) => {
  const shown = reviews.filter(r => !r.attributes?.deleted && r.attributes?.content);
  if (shown.length === 0) return null;
  return (
    <section aria-labelledby="reviews-title" className={css.reviews} data-testid="booking-reviews">
      <h2 id="reviews-title" className={css.reviewsTitle}>
        <FormattedMessage id="BookingConfirmation.reviewsTitle" />
      </h2>
      {shown.map(r => {
        const mine = !!currentUserId && r.author?.id?.uuid === currentUserId;
        return (
          <figure key={r.id?.uuid || r.id} className={css.review}>
            <figcaption className={css.reviewWho}>
              <FormattedMessage
                id={mine ? 'BookingConfirmation.yourReview' : 'BookingConfirmation.coachReview'}
                values={{ name: coachFirstName }}
              />
            </figcaption>
            {r.attributes.rating ? (
              <ReviewRating rating={r.attributes.rating} reviewStarClassName={css.reviewStar} />
            ) : null}
            <p className={css.reviewText}>{r.attributes.content}</p>
          </figure>
        );
      })}
    </section>
  );
};

/**
 * The two states before there is a booking to show: "Confirming your **session…**" (right after
 * paying, a few seconds) and "Uh-oh! That one **didn't go through.**" (the time was taken, or the
 * payment was not finished: not charged, with a way to pick another time).
 */
export const StatePanel = ({ kind, coachFirstName, listing }) => (
  <section className={css.stateBand} data-testid={`state-${kind}`}>
    <div className={css.stateCard}>
      {kind === 'confirming' ? (
        <>
          <span className={css.stateSpinner} aria-hidden="true">
            <IconSpinner />
          </span>
          <h1 className={css.stateHeading}>
            <FormattedMessage id="BookingConfirmation.confirmingTitle" values={{ b: boldTag }} />
          </h1>
          <p className={css.stateText} role="status">
            <FormattedMessage
              id="BookingConfirmation.confirmingText"
              values={{ name: coachFirstName }}
            />
          </p>
        </>
      ) : (
        <>
          <h1 className={css.stateHeading}>
            <FormattedMessage id="BookingConfirmation.declinedTitle" values={{ b: boldTag }} />
          </h1>
          <p className={css.stateText}>
            <FormattedMessage id="BookingConfirmation.declinedText" />
          </p>
          <NamedLink {...sessionRoute(listing)} className={css.lavenderLink}>
            <FormattedMessage id="BookingConfirmation.pickAnotherTime" />
          </NamedLink>
        </>
      )}
    </div>
  </section>
);
