import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";

export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <div className="fixed right-4 top-4 z-50">
        <LanguageSwitcher className="rounded-[3px] border border-black bg-white px-2 py-1 text-xs font-semibold" />
      </div>
      {children}
    </>
  );
}
