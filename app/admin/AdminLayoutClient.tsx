"use client";

import AdminLayout from "@/components/layout/AdminLayout";
import { usePathname } from "next/navigation";
import { logoutAdmin } from "@/app/admin/actions/auth";
import SignOutButton from "@/components/admin/SignOutButton";
import { AdminProfileProvider } from "@/components/admin/AdminProfileContext";

export default function AdminLayoutClient({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const isAuthPage =
    pathname === "/admin/login" ||
    pathname === "/admin/forgot-password" ||
    pathname === "/admin/reset-password";

  if (isAuthPage) {
    return <>{children}</>;
  }

  return (
    <AdminProfileProvider>
      <AdminLayout
        headerAction={
          <form action={logoutAdmin}>
            <SignOutButton />
          </form>
        }
      >
        {children}
      </AdminLayout>
    </AdminProfileProvider>
  );
}

