-- Esquema relacional idempotente para eventos culturales y localidades (ADR-004, CU-01)

CREATE TABLE IF NOT EXISTS eventos (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nombre TEXT NOT NULL CHECK (char_length(btrim(nombre)) > 0),
  fecha VARCHAR(10) NOT NULL CHECK (fecha ~ '^\d{4}-\d{2}-\d{2}$'),
  hora_inicio VARCHAR(5) NOT NULL CHECK (hora_inicio ~ '^\d{2}:\d{2}$'),
  lugar TEXT NOT NULL CHECK (char_length(btrim(lugar)) > 0),
  estado VARCHAR(20) NOT NULL CHECK (estado IN ('borrador', 'publicado', 'cancelado'))
);

CREATE TABLE IF NOT EXISTS localidades (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  evento_id INTEGER NOT NULL REFERENCES eventos(id) ON DELETE CASCADE,
  nombre TEXT NOT NULL CHECK (char_length(btrim(nombre)) > 0),
  aforo INTEGER NOT NULL CHECK (aforo > 0),
  precio_cop INTEGER NOT NULL CHECK (precio_cop > 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_localidades_evento_nombre_unico
  ON localidades (evento_id, lower(btrim(nombre)));

CREATE INDEX IF NOT EXISTS idx_localidades_evento_id
  ON localidades (evento_id, id);

CREATE INDEX IF NOT EXISTS idx_eventos_estado_fecha
  ON eventos (estado, fecha, hora_inicio, id);
