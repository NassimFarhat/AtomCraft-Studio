import { ProgressBar, Text } from "@atomscraft/react";
import { PlanBadge } from "@/atoms/PlanBadge";
import { useAppSelector } from "@/store/hooks";

interface MeterRowProps {
  label: string;
  used: number;
  limit: number;
}

function MeterRow({ label, used, limit }: MeterRowProps) {
  const ratio = limit > 0 ? used / limit : 0;
  return (
    <div className="studio-control-row">
      <Text size="sm">
        {label}: <bdi>{used}</bdi> of <bdi>{limit}</bdi>
      </Text>
      <ProgressBar
        value={Math.min(used, limit)}
        max={limit}
        size="sm"
        tone={ratio >= 1 ? "danger" : ratio >= 0.8 ? "warning" : "primary"}
        aria-label={label}
      />
    </div>
  );
}

/** Plan badge plus how much of each limit has been used. Renders nothing for guests. */
export function UsageMeter() {
  const user = useAppSelector((state) => state.auth.user);
  const usage = useAppSelector((state) => state.auth.usage);
  if (!user || !usage) return null;
  return (
    <section className="studio-panel studio-usage-meter" aria-label="Plan usage">
      <PlanBadge plan={user.plan} />
      <MeterRow label="Saved compositions" used={usage.compositions.used} limit={usage.compositions.limit} />
      <MeterRow label="AI requests today" used={usage.ai.used} limit={usage.ai.limit} />
    </section>
  );
}
