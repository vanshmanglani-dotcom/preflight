import { requireViewer } from "@/lib/auth";
import { CATEGORIES } from "@/lib/library";
import { SubmitAdForm } from "@/components/library/SubmitAdForm";

export const metadata = { title: "Submit an ad · Preflight" };

export default async function SubmitPage() {
  await requireViewer();
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header>
        <p className="text-sm text-muted">Community library</p>
        <h1 className="mt-1 font-serif text-5xl leading-none tracking-tight">Submit an <span className="italic">ad</span></h1>
        <p className="mt-2 text-sm text-muted">Share an ad you think is good. Our team reviews every submission before it appears on the board.</p>
      </header>
      <SubmitAdForm categories={[...CATEGORIES]} />
    </div>
  );
}
