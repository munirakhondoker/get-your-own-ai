import { AuthForm } from "@/components/AuthForm";
import { getSupabaseEnv } from "@/lib/supabase/env";

export default function SignupPage() {
  const { isConfigured } = getSupabaseEnv();

  return (
    <main className="flex min-h-screen flex-col justify-center bg-paper">
      <AuthForm mode="signup" isSupabaseConfigured={isConfigured} />
    </main>
  );
}
