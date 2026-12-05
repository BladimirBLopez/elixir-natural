alter table products add column if not exists featured boolean not null default false;

update products set featured = true where slug in ('kefir-de-leche','miel-natural','propoleo-en-spray');

update products set description = 'Kéfir de leche natural, fermentado artesanalmente. Rico en probióticos. Se conserva en refrigeración.' where slug = 'kefir-de-leche' and description = 'Kéfir de leche natural.';

update products set description = 'Miel pura de abeja, sin aditivos ni azúcares añadidos.' where slug = 'miel-natural' and description = 'Miel natural de abeja.';

update products set description = 'Propóleo natural en spray, práctico para el cuidado de la garganta.' where slug = 'propoleo-en-spray' and description = 'Propóleo en spray.';

update products set description = 'Café de calidad en presentación de 250 gramos, en grano o molido.' where slug = 'cafe' and description = 'Café en grano o molido.';

update products set description = 'Crema de miel suave y untable, de 200 gramos.' where slug = 'crema-de-miel' and description = 'Crema de miel.';
