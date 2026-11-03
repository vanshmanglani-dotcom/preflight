import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { getViewer } from "@/lib/auth";
import { googleEnabled } from "@/lib/google";
import { logIn } from "../actions";

export const metadata = { title: "Log in · Preflight" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  if (await getViewer()) redirect("/app");
  return <AuthForm mode="login" action={logIn} google={googleEnabled()} errorCode={error} />;
}
