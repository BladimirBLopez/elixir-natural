"use client";
import { useEffect, useState } from "react";
import { DndContext, closestCenter, PointerSensor, KeyboardSensor, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, useSortable, arrayMove, verticalListSortingStrategy, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

function Fila({ item, i, lista, disabled, render }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: item.id, disabled });
  const asa = (
    <button type="button" ref={setActivatorNodeRef} {...attributes} {...listeners} style={{ touchAction: "none" }} aria-label="Arrastrar para ordenar" className="flex h-11 w-11 shrink-0 cursor-grab items-center justify-center rounded-lg border border-beige-dark bg-white text-xl text-forest">≡</button>
  );
  const estilo = { transform: CSS.Translate.toString(transform), transition, position: "relative", zIndex: isDragging ? 10 : undefined };
  return <div ref={setNodeRef} style={estilo} className={isDragging ? "opacity-80" : ""}>{render(item, i, asa, lista)}</div>;
}

export default function Ordenable({ id, items, disabled, onOrdenar, render }) {
  const [lista, setLista] = useState(items);
  useEffect(() => setLista(items), [items]);
  const sensores = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
  function soltar({ active, over }) {
    if (!over || active.id === over.id) return;
    const de = lista.findIndex((x) => x.id === active.id);
    const a = lista.findIndex((x) => x.id === over.id);
    const nueva = arrayMove(lista, de, a);
    setLista(nueva);
    onOrdenar(nueva.map((x) => x.id), () => setLista(items));
  }
  return (
    <DndContext id={id} sensors={sensores} collisionDetection={closestCenter} onDragEnd={soltar}>
      <SortableContext items={lista.map((x) => x.id)} strategy={verticalListSortingStrategy}>
        <div className="space-y-2">
          {lista.map((item, i) => <Fila key={item.id} item={item} i={i} lista={lista} disabled={disabled} render={render} />)}
        </div>
      </SortableContext>
    </DndContext>
  );
}
