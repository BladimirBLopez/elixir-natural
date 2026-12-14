export function miniatura(url, px = 160) {
  if (!url) return null;
  if (url.includes("res.cloudinary.com") && url.includes("/image/upload/")) {
    return url.replace("/image/upload/", "/image/upload/f_auto,q_auto,w_" + px + ",h_" + px + ",c_fill/");
  }
  return url;
}

export function Foto({ url, nombre, tam = "h-12 w-12" }) {
  const src = miniatura(url);
  return (
    <span className={"flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-beige-dark bg-beige " + tam}>
      {src ? (
        <img src={src} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
      ) : (
        <span className="font-serif text-lg text-honey-dark/70">{String(nombre || "?").charAt(0).toUpperCase()}</span>
      )}
    </span>
  );
}
