-- Migración 002: variantes de producto + protección contra duplicados
--
-- IMPORTANTE — LEE ANTES DE APLICAR EN UN SISTEMA CON DATOS REALES:
-- Esta migración crea un índice único que impedirá tener dos productos
-- ACTIVOS con el mismo nombre (ignorando mayúsculas/minúsculas y espacios)
-- y la misma variante. Si en tu base de datos actual ya existen productos
-- duplicados por error (ej: "hercampuri" y "Hercampuri" como dos filas
-- activas distintas), el CREATE UNIQUE INDEX de más abajo fallará.
--
-- Por eso, antes de correr esta migración, ejecuta:
--   docker compose exec backend node scripts/find-duplicates.js
-- y resuelve cualquier duplicado que aparezca (edita el nombre o
-- desactiva el producto sobrante) antes de continuar.

-- 1) Nueva columna: variante/presentación del producto
--    (ej: "Entera", "Polvo", "Trozada", "Cápsulas", "Extracto").
--    Todos los productos existentes quedan como "Entera" por defecto.
ALTER TABLE products ADD COLUMN IF NOT EXISTS variant VARCHAR(50) NOT NULL DEFAULT 'Entera';

-- 2) Protección contra duplicados: mismo nombre normalizado (sin mayúsculas
--    ni espacios de más) + misma variante, solo entre productos activos.
--    Así "Hercampuri" y "hercampuri" (misma variante) quedan bloqueados como
--    duplicado, pero "Hercampuri" (Entera) y "Hercampuri" (Polvo) sí se
--    permiten porque son variantes distintas del mismo producto.
CREATE UNIQUE INDEX IF NOT EXISTS ux_products_name_variant_active
  ON products (regexp_replace(lower(trim(name)), '\s+', ' ', 'g'), lower(trim(variant)))
  WHERE active = true;
