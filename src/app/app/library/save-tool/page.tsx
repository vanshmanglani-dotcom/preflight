import { requireViewer } from "@/lib/auth";
import { Bookmarklet } from "@/components/library/Bookmarklet";
import { Card } from "@/components/ui";

export const metadata = { title: "Save from Ad Library · Preflight" };

const STEPS = [
  ["Add the button", "Drag the green button below onto your browser's bookmarks bar. On Chrome, press ⌘+Shift+B (Ctrl+Shift+B on Windows) if the bar is hidden."],
  ["Open an ad", "In the Meta Ad Library, open the ad you like. Its own page works best: click \"See ad details\" so the address shows ?id=…"],
  ["Click Save to Preflight", "The button grabs the ad's video or image, its Library ID and start date, and opens the submit form filled in."],
  ["Say why it's good", "Pick a category, add your note and submit. We save a permanent copy of the video, then it goes to review."],
];

export default async function SaveToolPage() {
  await requireViewer();
  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <header>
        <p className="text-sm text-muted">Community library</p>
        <h1 className="mt-1 font-serif text-5xl leading-none tracking-tight">Save from the <span className="italic">Ad Library</span></h1>
        <p className="mt-2 text-sm text-muted">One click on any ad you&apos;re viewing in Meta&apos;s Ad Library sends its video to Preflight. No copying links or downloading files.</p>
      </header>

      <Card className="grid place-items-center gap-3 px-6 py-10 text-center">
        <Bookmarklet />
        <p className="text-xs text-faint">Drag me to your bookmarks bar</p>
      </Card>

      <ol className="space-y-3">
        {STEPS.map(([title, body], i) => (
          <li key={title} className="flex gap-4 rounded-2xl border border-line bg-surface p-4">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-surface-3 text-sm font-semibold">{i + 1}</span>
            <div><p className="font-medium">{title}</p><p className="mt-0.5 text-sm text-muted">{body}</p></div>
          </li>
        ))}
      </ol>

      <p className="text-xs text-faint">
        Desktop browsers only (Chrome, Edge, Safari, Firefox). It only reads the ad you&apos;re looking at, when you click it. If an ad&apos;s video plays in a way the button can&apos;t read, it saves the cover image instead, and you can upload the video yourself.
      </p>
    </div>
  );
}
