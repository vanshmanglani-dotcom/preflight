import Link from "next/link";
import { Logo } from "@/components/ui";


export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen px-5 py-8 sm:px-8">
      <header className="mx-auto flex max-w-3xl items-center justify-between">
        <Link href="/"><Logo /></Link>
        <nav className="flex gap-5 text-sm text-muted">
          <Link href="/privacy" className="hover:text-fg">Privacy</Link>
          <Link href="/terms" className="hover:text-fg">Terms</Link>
        </nav>
      </header>
      <article className="legal mx-auto mt-16 max-w-3xl pb-24 text-[15px] leading-relaxed text-fg/85">
        {children}
      </article>
    </div>
  );
}
