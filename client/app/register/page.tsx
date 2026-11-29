import { Suspense } from "react";
import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata = { title: "Create your account" };

export default function RegisterPage() {
  return (
    <AuthShell
      mode="register"
      title="Create your scholar profile"
      subtitle="Two minutes now, better study sessions later. It's free."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/sign-in" className="font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <Suspense fallback={<div className="h-96 animate-pulse rounded-lg bg-muted" />}>
        <RegisterForm />
      </Suspense>
    </AuthShell>
  );
}
