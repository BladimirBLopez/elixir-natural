"use client";
import { useState } from "react";
import { Check, ShoppingBag } from "lucide-react";
import { useCart } from "../context/CartContext";

export default function AddToCartButton({ item }) {
  const { add, setOpen } = useCart();
  const [hecho, setHecho] = useState(false);
  function agregar() {
    add(item, 1);
    setHecho(true);
    setOpen(true);
    setTimeout(() => setHecho(false), 1500);
  }
  return (
    <button type="button" onClick={agregar} className="btn-primary min-h-[44px] w-full px-3 text-xs shadow-sm sm:text-sm">
      {hecho ? <Check size={16} /> : <ShoppingBag size={16} />}
      {hecho ? "Agregado" : "Agregar"}
    </button>
  );
}
