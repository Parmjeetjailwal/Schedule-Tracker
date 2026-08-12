import { PlaceholderSurface } from "@/features/placeholders/components/placeholder-surface";

const SAMPLE_MEETINGS = [
  {
    time: "10:00",
    duration: "15m",
    title: "Platform team standup",
    detail: "Recurring · 6 attendees",
  },
  {
    time: "11:30",
    duration: "45m",
    title: "Incident review: payments latency",
    detail: "Bridge · 9 attendees",
  },
  {
    time: "14:00",
    duration: "60m",
    title: "Change advisory board",
    detail: "Recurring · 12 attendees",
  },
  {
    time: "16:00",
    duration: "30m",
    title: "1:1 with reliability lead",
    detail: "Recurring · 2 attendees",
  },
];

export default function MeetingsPage() {
  return (
    <PlaceholderSurface
      eyebrow="Section 05"
      title="Meetings"
      summary="Calendar integration is out of scope for this release. The route is reserved so the navigation and layout remain stable."
      scopeNote="No calendar is queried, no permissions are requested, and no meeting data is stored."
      previewTitle="Intended layout"
    >
      <ul>
        {SAMPLE_MEETINGS.map((meeting) => (
          <li
            key={meeting.title}
            className="flex items-start gap-3 border-b border-line px-3 py-2.5 last:border-b-0"
          >
            <div className="w-12 shrink-0">
              <p className="metric text-[14px] text-ink">
                {meeting.time}
              </p>
              <p className="metric text-[13px] text-muted">
                {meeting.duration}
              </p>
            </div>
            <span
              aria-hidden="true"
              className="mt-1 h-8 w-0.5 shrink-0 rounded-full bg-line-strong"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] font-medium text-ink">
                {meeting.title}
              </p>
              <p className="truncate text-[12px] text-muted">{meeting.detail}</p>
            </div>
          </li>
        ))}
      </ul>
    </PlaceholderSurface>
  );
}
