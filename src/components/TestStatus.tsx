import { Pill } from "./ui";

export function TestStatus({ status }: { status: string }) {
  if (status === "ready") return <Pill tone="good">● Ready</Pill>;
  if (status === "processing") return <Pill tone="warn"><span className="animate-pulse-soft">●</span> Simulating</Pill>;
  if (status === "failed") return <Pill tone="bad">● Failed</Pill>;
  return <Pill>● Not run</Pill>;
}
