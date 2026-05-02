import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin-auth";
import { LogoutButton } from "./logout-button";

export default async function ProtectedAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!(await isAdmin())) {
    redirect("/admin/login");
  }

  return (
    <div className="flex flex-col flex-1">
      <div className="flex items-center justify-between px-6 py-3 border-b border-separator">
        <span className="text-sm font-semibold uppercase tracking-widest text-muted">
          Admin
        </span>
        <LogoutButton />
      </div>
      {children}
    </div>
  );
}
