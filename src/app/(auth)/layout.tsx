import Link from "next/link";
import { Logo } from "@/components/ui";
import { Crt } from "@/components/landing/Crt";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Link href="/"><Logo /></Link>
        <div className="flex flex-1 items-center">
          <div className="w-full max-w-sm animate-fade-up">{children}</div>
        </div>
      </div>
      <aside className="relative hidden overflow-hidden border-l border-line lg:flex lg:flex-col lg:items-center lg:justify-center lg:p-12">
        <div className="spot absolute top-1/2 left-1/2 h-[120%] w-[140%] -translate-x-1/2 -translate-y-1/2" />
        <div className="relative w-full max-w-md">
          <Crt />
          <div className="wood h-4 rounded-md shadow-[0_20px_30px_-8px_rgb(0_0_0/0.9)]" />
        </div>
        <p className="relative mt-14 max-w-md text-center font-serif text-3xl leading-tight">
          Every ad you launch is a bet. <span className="text-fg/55">Preflight tells you which ones to <span className="italic">place.</span></span>
        </p>
      </aside>
    </div>
  );
}
