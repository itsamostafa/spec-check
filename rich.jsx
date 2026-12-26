import React from "react";

function inline(s) {
  return s.split(/(\*\*\*[^*]+\*\*\*|\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g).map((part, i) =>
    part.startsWith("***") && part.endsWith("***") && part.length > 6 ? <strong key={i}><em>{part.slice(3, -3)}</em></strong> :
    part.startsWith("**") && part.endsWith("**") && part.length > 4 ? <strong key={i}>{part.slice(2, -2)}</strong> :
    part.startsWith("*") && part.endsWith("*") && part.length > 2 ? <em key={i}>{part.slice(1, -1)}</em> :
    part.startsWith("`") && part.endsWith("`") && part.length > 2 ? <code key={i}>{part.slice(1, -1)}</code> : part
  );
}

export function Rich({ text, ...props }) {
  const blocks = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const h = line.match(/^#{1,6}\s+(.*)/);
    const list = line.match(/^\s*([-*]|\d+\.)\s+(.*)/);
    if (h) blocks.push({ type: "h3", text: h[1] });
    else if (list) {
      const type = /\d/.test(list[1]) ? "ol" : "ul";
      const last = blocks.at(-1);
      if (last?.type === type) last.items.push(list[2]);
      else blocks.push({ type, items: [list[2]] });
    } else blocks.push({ type: "p", text: line });
  }
  return (
    <div {...props} className={["rich", props.className].filter(Boolean).join(" ")} dir="auto">
      {blocks.map(({type, text, items}, i) => {
        const Tag = type;
        return <Tag key={i}>{items ? items.map((item, j) => <li key={j}>{inline(item)}</li>) : inline(text)}</Tag>;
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
