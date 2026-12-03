import { LoginHeroPanel } from "@/components/login/LoginHeroPanel";
import { LoginFormPanel } from "@/components/login/LoginFormPanel";
import { isLoginDestination } from "@/lib/auth/login-destination";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { next } = await searchParams;
  const tujuanSetelahMasuk = isLoginDestination(next) ? next : undefined;

  return (
    <div className="flex min-h-screen w-full flex-col md:flex-row">
      <LoginHeroPanel />
      <LoginFormPanel tujuanSetelahMasuk={tujuanSetelahMasuk} />
    </div>
  );
}
