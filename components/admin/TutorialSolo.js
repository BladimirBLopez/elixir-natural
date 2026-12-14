"use client";
import { usePathname } from "next/navigation";
import TutorialFlotante from "./TutorialFlotante";

const FORMULARIO = /^\/admin\/(productos\/(nuevo|\d+)|venta-rapida)\/?$/;

export default function TutorialSolo() {
  const ruta = usePathname() || "";
  if (FORMULARIO.test(ruta)) return null;
  return <TutorialFlotante />;
}
