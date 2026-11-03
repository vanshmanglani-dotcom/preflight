import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { getViewer } from "@/lib/auth";
import { googleEnabled } from "@/lib/google";
import { signUp } from "../actions";

export const metadata = { title: "Create your workspace · Preflight" };

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  if (await getViewer()) redirect("/app");
  return <AuthForm mode="signup" action={signUp} google={googleEnabled()} errorCode={error} />;
}
