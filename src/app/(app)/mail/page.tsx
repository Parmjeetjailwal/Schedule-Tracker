import { PlaceholderSurface } from "@/features/placeholders/components/placeholder-surface";

const SAMPLE_MESSAGES = [
  {
    from: "Change Advisory Board",
    subject: "CHG-4821 approved for the 23:00 window",
    time: "08:12",
    unread: true,
  },
  {
    from: "PagerDuty",
    subject: "Resolved: payments-api error rate below threshold",
    time: "07:45",
    unread: false,
  },
  {
    from: "SecOps",
    subject: "Quarterly IAM access review — action required",
    time: "Yesterday",
    unread: true,
  },
  {
    from: "Cloud vendor support",
    subject: "Ticket #88213 update: replacement scheduled",
    time: "Yesterday",
    unread: false,
  },
];

export default function MailPage() {
  return (
    <PlaceholderSurface
      eyebrow="Section 04"
      title="Mail"
      summary="This release of OpsDay does not connect to a mail provider. The route exists so the workspace layout stays complete and predictable."
      scopeNote="No mailbox is read, no credentials are requested, and no message data is stored."
      previewTitle="Intended layout"
    >
      <ul>
        {SAMPLE_MESSAGES.map((message) => (
          <li
            key={message.subject}
            className="flex items-start gap-3 border-b border-line px-3 py-2.5 last:border-b-0"
          >
            <span
              aria-hidden="true"
              className={
                message.unread
                  ? "mt-1.5 size-1.5 shrink-0 rounded-full bg-accent"
                  : "mt-1.5 size-1.5 shrink-0 rounded-full bg-line-strong"
              }
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] font-medium text-ink">
                {message.from}
              </p>
              <p className="truncate text-[12px] text-muted">
                {message.subject}
              </p>
            </div>
            <span className="shrink-0 metric text-[13px] text-muted">
              {message.time}
            </span>
          </li>
        ))}
      </ul>
    </PlaceholderSurface>
  );
}
