import React from "react";
export function Rich({ text }) {
  const inline = (s) =>
    s
      .split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
      .map((part, i) =>
        part.startsWith("**") && part.endsWith("**") ? (
          <strong key={i}>{part.slice(2, -2)}</strong>
        ) : part.startsWith("`") && part.endsWith("`") ? (
          <code key={i}>{part.slice(1, -1)}</code>
        ) : (
          part
        ),
      );
  return (
    <div className="rich" dir="auto">
      {text
        .split(/\r?\n/)
        .filter((x) => x.trim())
        .map((line, i) => {
          const h = line.match(/^#{1,6}\s+(.*)/);
          if (h) return <h3 key={i}>{inline(h[1])}</h3>;
          const list = line.match(/^\s*(?:[-*]|\d+\.)\s+(.*)/);
          if (list)
            return (
              <div className="rich-bullet" key={i}>
                <span aria-hidden>•</span>
                <div>{inline(list[1])}</div>
              </div>
            );
          return <p key={i}>{inline(line)}</p>;
        })}
    </div>
  );
}
export const examples = [
  `## Successful payment already received
- **Given** the previous payment succeeded but its response timed out
- **When** the shopper checks the status
- **Then** show the confirmed order and do not create a second charge
## Safe retry
- **Given** the previous payment is confirmed failed
- **When** the shopper retries
- **Then** allow a new attempt and show the resulting status
## Pending payment
- **Given** the payment status cannot be determined
- **When** the shopper opens checkout
- **Then** show a pending state and prevent duplicate submission
## Duplicate requests
- **Given** the shopper clicks retry twice
- **When** both requests arrive
- **Then** process a single eligible attempt and show its outcome
## Recovery
- **Given** the connection drops during retry
- **When** the shopper returns
- **Then** reconcile the payment before allowing another attempt
## Assumptions to confirm
- Payment status is authoritative and associated with the order.`,
  `## Payment state
- **How is pending distinguished from failed?** Determines whether retry is safe.
- **Which system is authoritative?** Determines reconciliation behavior.
## Retry policy
- **When does an attempt expire?** Determines the duration of the pending state.
- **Can the payment method change?** Determines whether retry creates a new attempt.
## Customer communication
- **What should users see if status is unavailable?** Determines the recovery screen.
- **When should support be offered?** Determines escalation and help content.
## Operational readiness
- **How will duplicate charges be detected?** Determines monitoring and support procedures.`,
  `## Concurrency
- **Trigger:** Two tabs retry the same order simultaneously.
- **Expected:** One eligible charge and consistent status in both tabs.
## Delayed response
- **Trigger:** Payment succeeds after the network timeout.
- **Expected:** Reconcile the order before permitting another charge.
## Connection loss
- **Trigger:** Connection fails while retrying.
- **Expected:** Preserve the unknown state and offer a status check.
## Session expiry
- **Trigger:** The shopper signs back in after checkout expires.
- **Expected:** Reconcile the original order before starting again.
## Provider outage
- **Trigger:** Status lookup is unavailable.
- **Expected:** Explain uncertainty and avoid an unsafe retry.
## Changed cart
- **Trigger:** Prices or items change during recovery.
- **Expected:** Confirm the order and payable amount before proceeding.`,
];
