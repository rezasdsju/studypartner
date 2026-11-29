"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CheckCircle2, Eye, EyeOff, Loader2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { signUp } from "@/lib/auth-client";
import { useCurrentUser } from "@/hooks/use-current-user";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { GoogleButton, safeRedirect } from "./sign-in-form";

const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Please use at least 2 characters.")
      .max(80, "That name is too long."),
    email: z.string().trim().email("Enter a valid email address."),
    password: z
      .string()
      .min(8, "Use at least 8 characters.")
      .max(128, "That password is too long."),
    confirmPassword: z.string().min(1, "Confirm your password."),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

type RegisterValues = z.infer<typeof registerSchema>;

const requirements = [
  { label: "At least 8 characters", test: (value: string) => value.length >= 8 },
  { label: "One letter", test: (value: string) => /[a-zA-Z]/.test(value) },
  { label: "One number", test: (value: string) => /\d/.test(value) },
];

export function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isPending } = useCurrentUser();
  const [showPassword, setShowPassword] = useState(false);
  const googleEnabled = process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED === "true";

  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "", confirmPassword: "" },
  });

  const password = form.watch("password");

  useEffect(() => {
    if (!isPending && user) {
      router.replace(safeRedirect(searchParams.get("redirect")));
    }
  }, [isPending, user, router, searchParams]);

  async function onSubmit(values: RegisterValues) {
    const result = await signUp.email({
      name: values.name,
      email: values.email,
      password: values.password,
    });

    if (result.error) {
      toast.error(result.error.message ?? "We couldn't create your account. Please try again.");
      return;
    }

    toast.success("Your scholar account is ready", {
      description: "Add a few details so the right study partners can find you.",
    });
    const redirect = searchParams.get("redirect");
    router.push(redirect ? safeRedirect(redirect) : "/dashboard/scholar/profile?welcome=1");
    router.refresh();
  }

  return (
    <div className="space-y-5">
      {googleEnabled && (
        <>
          <GoogleButton label="Sign up with Google" />
          <div className="flex items-center gap-3">
            <Separator className="flex-1" />
            <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              or use email
            </span>
            <Separator className="flex-1" />
          </div>
        </>
      )}

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Full name</FormLabel>
                <FormControl>
                  <Input placeholder="Ada Lovelace" autoComplete="name" autoFocus {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input
                    type="email"
                    placeholder="you@university.edu"
                    autoComplete="email"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Password</FormLabel>
                <FormControl>
                  <div className="relative">
                    <Input
                      type={showPassword ? "text" : "password"}
                      placeholder="Create a password"
                      autoComplete="new-password"
                      className="pr-10"
                      {...field}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </FormControl>
                <div className="flex flex-wrap gap-x-3 gap-y-1 pt-1">
                  {requirements.map((requirement) => {
                    const met = requirement.test(password);
                    return (
                      <span
                        key={requirement.label}
                        className={
                          met
                            ? "inline-flex items-center gap-1 text-[11px] font-medium text-success"
                            : "inline-flex items-center gap-1 text-[11px] text-muted-foreground"
                        }
                      >
                        <CheckCircle2 className="size-3" /> {requirement.label}
                      </span>
                    );
                  })}
                </div>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="confirmPassword"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Confirm password</FormLabel>
                <FormControl>
                  <Input
                    type={showPassword ? "text" : "password"}
                    placeholder="Repeat your password"
                    autoComplete="new-password"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <UserPlus className="size-4" />
            )}
            Create my account
          </Button>
        </form>
      </Form>

      <p className="text-center text-xs leading-relaxed text-muted-foreground">
        By creating an account you agree to our{" "}
        <Link href="/about" className="font-medium text-primary hover:underline">
          community guidelines
        </Link>
        . You can keep your profile private at any time.
      </p>
    </div>
  );
}
