import { AppChrome } from "@/components/app-chrome";
import { ToastProvider } from "@/components/ui/toast";
import { requireSession } from "@/lib/session";

export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await requireSession();

  return (
    <ToastProvider>
      <AppChrome>{children}</AppChrome>
    </ToastProvider>
  );
}
