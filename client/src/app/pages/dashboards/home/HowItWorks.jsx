// Import Dependencies
import {
  CpuChipIcon,
  KeyIcon,
  LockClosedIcon,
} from "@heroicons/react/24/outline";

// Local Imports
import { Card, Timeline, TimelineItem } from "components/ui";

// ----------------------------------------------------------------------

const steps = [
  {
    title: "Encrypt in the browser",
    text: "When an employer types a salary, it is encrypted on their device. Only an encrypted handle and a proof go on-chain.",
    Icon: LockClosedIcon,
    color: "primary",
  },
  {
    title: "Compute on encrypted data",
    text: "On payday the contract moves encrypted amounts to each employee and keeps an encrypted running total. If the treasury is short, the transfer becomes 0 instead of leaking a balance.",
    Icon: CpuChipIcon,
    color: "info",
  },
  {
    title: "Share keys, not numbers",
    text: "The contract grants decryption rights per value: an employee for their own pay, the auditor for the totals. Each needs a signed permit from that wallet.",
    Icon: KeyIcon,
    color: "success",
  },
];

export function HowItWorks() {
  return (
    <Card className="h-full px-4 pb-4 sm:px-5">
      <div className="flex h-14 min-w-0 items-center justify-between py-3">
        <h2 className="dark:text-dark-100 truncate font-medium tracking-wide text-gray-800">
          How It Works
        </h2>
      </div>
      <Timeline pointSize="1.75rem">
        {steps.map(({ title, text, Icon, color }) => (
          <TimelineItem
            key={title}
            title={title}
            classNames={{ time: "hidden" }}
            point={
              <div
                className={`timeline-item-point this:${color} text-this dark:text-this-light relative flex shrink-0 items-center justify-center rounded-full border border-current`}
              >
                <Icon className="size-3.5" />
              </div>
            }
          >
            <p>{text}</p>
          </TimelineItem>
        ))}
      </Timeline>
    </Card>
  );
}
