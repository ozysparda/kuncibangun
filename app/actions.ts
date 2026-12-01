"use server";

import { signIn, signOut } from "@/auth";
import { AuthError } from "next-auth";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "@/lib/constants";

export type LoginState = { error?: string };

export async function loginAction(_prevState: LoginState, formData: FormData): Promise<LoginState> {
  const demo = String(formData.get("demo") ?? "");
  let email = String(formData.get("email") ?? "").trim();
  let password = String(formData.get("password") ?? "");

  if (demo && demo in DEMO_ACCOUNTS) {
    email = DEMO_ACCOUNTS[demo as keyof typeof DEMO_ACCOUNTS].email;
    password = DEMO_PASSWORD;
  }

  if (!email || !password) {
    return { error: "Email dan kata sandi wajib diisi." };
  }

  try {
    await signIn("credentials", {
      email,
      password,
      redirectTo: demo === "admin" ? "/admin" : "/dashboard",
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Email atau kata sandi salah. Coba akun demo di bawah." };
    }
    throw error;
  }

  return {};
}

export async function logoutAction() {
  await signOut({ redirectTo: "/" });
}
