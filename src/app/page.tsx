import Link from "next/link";
import { count, desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { StatusPill } from "@/components/StatusPill";

export const dynamic = "force-dynamic";

export default async function Home() {
  const rows = await db
    .select({
      id: schema.tests.id,
      name: schema.tests.name,
      status: schema.tests.status,
      goal: schema.tests.goal,
      createdAt: schema.tests.createdAt,
      brand: schema.brands.name,
      creatives: count(schema.creatives.id),
    })
    .from(schema.tests)
    .innerJoin(schema.brands, eq(schema.brands.id, schema.tests.brandId))
    .leftJoin(schema.creatives, eq(schema.creatives.testId, schema.tests.id))
    .groupBy(schema.tests.id, schema.brands.name)
    .orderBy(desc(schema.tests.createdAt));

  if (!rows.length) {
    return (
      <div className="flex flex-col items-start gap-4 py-16">
        <h1 className="text-3xl font-semibold tracking-tight">Know which ad wins before you spend.</h1>
        <p className="max-w-xl text-neutral-600">
          Upload 2-30 creatives, pick who you&apos;re selling to, and get a ranked list with reasons.
          Then add real results to see how accurate the prediction was.
        </p>
        <Link href="/tests/new" className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700">
          Create your first test
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">Tests</h1>
      <ul className="divide-y divide-neutral-200 overflow-hidden rounded-xl border border-neutral-200 bg-white">
        {rows.map((t) => (
          <li key={t.id}>
            <Link href={`/tests/${t.id}`} className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-neutral-50">
              <div className="min-w-0">
                <p className="truncate font-medium">{t.name}</p>
                <p className="text-sm text-neutral-500">
                  {t.brand} · {t.creatives} creatives · {t.createdAt.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                </p>
              </div>
              <StatusPill status={t.status} />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
