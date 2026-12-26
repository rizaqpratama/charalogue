import { LogoMark } from "@/components/app/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8">
          <LogoMark className="mb-4 size-9" />
          <p className="text-lg font-semibold tracking-tight">Charalogue</p>
          <p className="text-sm text-muted-foreground">Every character has an identity. Keep it consistent.</p>
        </div>
        {children}
      </div>
    </main>
  );
}
