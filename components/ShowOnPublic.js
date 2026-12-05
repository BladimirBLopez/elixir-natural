"use client";
import { usePathname } from "next/navigation";

export default function ShowOnPublic({ children }) {
  const path = usePathname() || "";
  if (path.startsWith("/admin")) return null;
  return <>{children}</>;
}
