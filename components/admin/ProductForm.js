"use client";
import { useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const schema = z.object({
  name: z.string().min(2, "Nombre muy corto"),
  slug: z.string().min(2, "Slug muy corto").regex(/^[a-z0-9-]+$/, "Solo minusculas, numeros y guiones"),
  categorySlug: z.string().min(1, "Elige categoria"),
  description: z.string().min(5, "Descripcion muy corta"),
  coldChain: z.boolean(),
  featured: z.boolean(),
  active: z.boolean(),
  variants: z
    .array(
      z.object({
        label: z.string().min(1, "Falta presentacion"),
        sku: z.string().min(1, "Falta SKU"),
        price: z.coerce.number().positive("Precio mayor a 0"),
      })
    )
    .min(1, "Agrega al menos una presentacion"),
});

const input = "w-full rounded-lg border border-beige-dark bg-white px-3 py-2 text-sm text-coffee";

function Err({ e }) {
  return e ? <p className="mt-1 text-xs text-red-600">{e.message}</p> : null;
}

export default function ProductForm({ product, categories }) {
  const [msg, setMsg] = useState("");
  const { register, handleSubmit, control, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: product
      ? {
          name: product.name,
          slug: product.slug,
          categorySlug: product.categorySlug,
          description: product.description,
          coldChain: !!product.coldChain,
          featured: !!product.featured,
          active: true,
          variants: product.variants.map((v) => ({ label: v.label, sku: v.sku, price: v.price })),
        }
      : {
          name: "", slug: "", categorySlug: "", description: "",
          coldChain: false, featured: false, active: true,
          variants: [{ label: "", sku: "", price: "" }],
        },
  });
  const { fields, append, remove } = useFieldArray({ control, name: "variants" });

  const onSubmit = () => {
    setMsg("Datos validos. NO FUNCIONAL: no se guardo nada.");
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="max-w-2xl space-y-4">
      <div>
        <label className="text-xs text-coffee">Nombre</label>
        <input className={input} {...register("name")} />
        <Err e={errors.name} />
      </div>
      <div>
        <label className="text-xs text-coffee">Slug (direccion)</label>
        <input className={input} {...register("slug")} />
        <Err e={errors.slug} />
      </div>
      <div>
        <label className="text-xs text-coffee">Categoria</label>
        <select className={input} {...register("categorySlug")}>
          <option value="">Elegir...</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>{c.name}</option>
          ))}
        </select>
        <Err e={errors.categorySlug} />
      </div>
      <div>
        <label className="text-xs text-coffee">Descripcion</label>
        <textarea rows={3} className={input} {...register("description")} />
        <Err e={errors.description} />
      </div>

      <div className="flex flex-wrap gap-4 text-sm text-coffee">
        <label className="flex items-center gap-2"><input type="checkbox" {...register("coldChain")} /> Cadena de frio</label>
        <label className="flex items-center gap-2"><input type="checkbox" {...register("featured")} /> Destacado</label>
        <label className="flex items-center gap-2"><input type="checkbox" {...register("active")} /> Activo (DEMO)</label>
      </div>

      <div className="space-y-3">
        <p className="text-sm font-semibold text-forest">Presentaciones y precios</p>
        {fields.map((f, i) => (
          <div key={f.id} className="rounded-lg bg-white p-3 shadow-sm">
            <div className="grid grid-cols-3 gap-2">
              <div>
                <input placeholder="Presentacion" className={input} {...register("variants." + i + ".label")} />
                <Err e={errors.variants?.[i]?.label} />
              </div>
              <div>
                <input placeholder="SKU" className={input} {...register("variants." + i + ".sku")} />
                <Err e={errors.variants?.[i]?.sku} />
              </div>
              <div>
                <input placeholder="Bs" inputMode="decimal" className={input} {...register("variants." + i + ".price")} />
                <Err e={errors.variants?.[i]?.price} />
              </div>
            </div>
            {fields.length > 1 && (
              <button type="button" onClick={() => remove(i)} className="mt-2 text-xs text-red-600">Quitar</button>
            )}
          </div>
        ))}
        <Err e={errors.variants?.root || (errors.variants && !Array.isArray(errors.variants) ? errors.variants : null)} />
        <button
          type="button"
          onClick={() => append({ label: "", sku: "", price: "" })}
          className="text-sm text-honey-dark"
        >
          + Agregar presentacion
        </button>
      </div>

      <button type="submit" className="rounded-lg bg-forest px-5 py-2.5 text-sm text-cream">
        Guardar (NO FUNCIONAL)
      </button>
      {msg && <p className="rounded bg-honey/20 px-3 py-2 text-sm text-coffee">{msg}</p>}
    </form>
  );
}
