import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { getViewer } from "@/lib/auth";
import { logIn } from "../actions";

export const metadata = { title: "Log in · Preflight" };

export default async function LoginPage() {
  if (await getViewer()) redirect("/app");
  return <AuthForm mode="login" action={logIn} />;
}
