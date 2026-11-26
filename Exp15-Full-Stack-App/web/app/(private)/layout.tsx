import { AuthGate } from "@/components/auth-gate";
import { PrivateShell } from "@/components/private-shell";

export default function PrivateLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGate>
      <PrivateShell>{children}</PrivateShell>
    </AuthGate>
  );
}
