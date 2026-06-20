"use client";
import { useAuth } from "@/context/AuthContext";
import { useRouter, usePathname } from "next/navigation";
import { useEffect } from "react";

export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, isAdmin, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading) {
      if (!user || !isAdmin) {
        if (pathname !== "/login") {
          router.replace("/login");
        }
      } else if (user && isAdmin) {
        if (pathname === "/login" || pathname === "/") {
          router.replace("/dashboard");
        }
      }
    }
  }, [user, isAdmin, loading, router, pathname]);

  if (loading) {
    return (
      <div style={{ display: 'flex', height: '100vh', justifyContent: 'center', alignItems: 'center', color: 'var(--color-primary)' }}>
        <div style={{ fontWeight: 'bold', fontSize: '1.2rem' }}>Loading QuickMeds Admin...</div>
      </div>
    );
  }

  // Prevent flashing protected content to unauthenticated users
  if (!user && pathname !== "/login") return null;

  return <>{children}</>;
}
