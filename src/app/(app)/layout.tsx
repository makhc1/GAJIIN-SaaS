import { AppShell } from "@/components/app-shell";
import { AiAgent } from "@/components/ai-agent";

/**
 * Layout seluruh halaman dalam aplikasi (owner/admin):
 * navbar + navigasi mobile + floating gajiin AI Agent.
 */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell>
      {children}
      <AiAgent />
    </AppShell>
  );
}
