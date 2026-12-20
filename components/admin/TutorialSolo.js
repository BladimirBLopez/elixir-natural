"use client";
import { usePathname } from "next/navigation";
import TutorialFlotante from "./TutorialFlotante";


export default function TutorialSolo() {
  const ruta = usePathname() || "";
  // Siempre montado para que el recorrido siga al cambiar de pantalla; el boton solo sale en Inicio
  return <TutorialFlotante conBoton={ruta === "/admin" || ruta === "/admin/"} />;
}
