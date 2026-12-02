import type { Metadata } from "next";
import { SignInPage } from "@/components/auth/sign-in-page";

export const metadata: Metadata = {
  title: "Sign in | MetaForge",
  description: "Sign in to your MetaForge recruitment workspace.",
};

export default function Page() {
  return <SignInPage />;
}
