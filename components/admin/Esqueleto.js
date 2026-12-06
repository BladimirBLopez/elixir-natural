export function Bloque({ className = "" }) {
  return <div className={"rounded-lg bg-beige " + className} />;
}

export function EsqueletoPagina({ tarjetas = 0, chips = 0, filas = 5 }) {
  return (
    <div className="animate-pulse space-y-5" role="status" aria-busy="true">
      <span className="sr-only">Cargando</span>
      <div className="space-y-2">
        <Bloque className="h-8 w-48" />
        <Bloque className="h-4 w-64 max-w-full" />
      </div>
      {chips > 0 && (
        <div className="flex gap-2 overflow-hidden">
          {Array.from({ length: chips }).map((_, i) => (
            <Bloque key={i} className="h-9 w-24 shrink-0 rounded-full" />
          ))}
        </div>
      )}
      {tarjetas > 0 && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {Array.from({ length: tarjetas }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-beige-dark bg-white p-4 shadow-sm">
              <Bloque className="h-3 w-20" />
              <Bloque className="mt-3 h-7 w-24" />
            </div>
          ))}
        </div>
      )}
      <div className="space-y-3">
        {Array.from({ length: filas }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 rounded-2xl border border-beige-dark bg-white p-4 shadow-sm">
            <Bloque className="h-10 w-10 shrink-0 rounded-xl" />
            <div className="min-w-0 flex-1 space-y-2">
              <Bloque className="h-4 w-2/3" />
              <Bloque className="h-3 w-1/3" />
            </div>
            <Bloque className="h-5 w-16" />
          </div>
        ))}
      </div>
    </div>
  );
}
