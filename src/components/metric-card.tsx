import { Card } from "@/components/ui/card";

export function MetricCard(props: {
  title: string;
  value: string;
  delta?: string; // like +6.4% or -1.2%
  hint?: string;  // e.g., "Last 30 days"
}) {
  const { title, value, delta, hint } = props;
  const deltaColor =
    delta?.startsWith("+") ? "text-emerald-600" : delta?.startsWith("-") ? "text-rose-600" : "text-muted-foreground";

  return (
    <Card className="p-4 transition-transform hover:-translate-y-0.5 focus-within:ring-2">
      <div className="text-sm text-muted-foreground">{title}</div>
      <div className="mt-2 text-2xl font-semibold">{value}</div>
      {delta && <div className={`mt-1 text-sm ${deltaColor}`}>{delta}</div>}
      {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
    </Card>
  );
}
