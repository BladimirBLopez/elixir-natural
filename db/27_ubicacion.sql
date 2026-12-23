-- Punto GPS que el cliente agrega si quiere ("latitud,longitud"). Solo agrega. Se puede ejecutar mas de una vez.
alter table orders add column if not exists ubicacion text;
