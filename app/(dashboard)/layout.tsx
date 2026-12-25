import Sidebar from "@/components/dashboard/Sidebar";
import { auth } from "@/auth";
import { redirect } from "next/navigation";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  return (
    <div className="lg:flex min-h-dvh bg-gray-950">
      <Sidebar />
      <main className="flex-1 min-w-0 pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-0">
        {process.env.MAIL_MODE === "preview" && (
          <p className="bg-indigo-950 text-indigo-100 px-4 lg:px-8 py-2 text-xs sm:text-sm">Local preview · Campaigns save .eml files on this computer. No emails are sent.</p>
        )}
        <div className="p-4 sm:p-6 lg:p-8">{children}</div>
      </main>
    </div>
  );
}
