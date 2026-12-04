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

CREATE TABLE IF NOT EXISTS compradores (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  documento TEXT NOT NULL UNIQUE CHECK (char_length(btrim(documento)) > 0),
  correo TEXT NOT NULL CHECK (char_length(btrim(correo)) > 0),
  celular TEXT NOT NULL CHECK (char_length(btrim(celular)) > 0),
  tipo_publico VARCHAR(20) NOT NULL CHECK (tipo_publico IN ('ESTUDIANTE', 'EGRESADO', 'AMBOS', 'EXTERNO')),
  consentimiento_datos BOOLEAN NOT NULL CHECK (consentimiento_datos = TRUE)
);

CREATE TABLE IF NOT EXISTS reservas (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  codigo VARCHAR(64) NOT NULL UNIQUE CHECK (char_length(btrim(codigo)) > 0),
  evento_id INTEGER NOT NULL REFERENCES eventos(id) ON DELETE CASCADE,
  localidad_id INTEGER NOT NULL REFERENCES localidades(id) ON DELETE CASCADE,
  comprador_id INTEGER NOT NULL REFERENCES compradores(id) ON DELETE RESTRICT,
  cantidad_boletas INTEGER NOT NULL CHECK (cantidad_boletas BETWEEN 1 AND 4),
  valor_total_cop INTEGER NOT NULL CHECK (valor_total_cop >= 0),
  descuento_aplicado_cop INTEGER NOT NULL DEFAULT 0 CHECK (descuento_aplicado_cop >= 0),
  fecha_creacion TIMESTAMPTZ NOT NULL,
  expira_en TIMESTAMPTZ NOT NULL,
  estado VARCHAR(20) NOT NULL CHECK (estado IN ('vigente', 'pagada', 'vencida', 'cancelada'))
);

CREATE INDEX IF NOT EXISTS idx_reservas_localidad_estado_expira
  ON reservas (localidad_id, estado, expira_en);

CREATE INDEX IF NOT EXISTS idx_reservas_evento_comprador_estado
  ON reservas (evento_id, comprador_id, estado);

CREATE INDEX IF NOT EXISTS idx_reservas_evento_estado_expira
  ON reservas (evento_id, estado, expira_en);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'chk_reservas_expira_posterior'
  ) THEN
    ALTER TABLE reservas
      ADD CONSTRAINT chk_reservas_expira_posterior
      CHECK (expira_en > fecha_creacion);
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS pagos (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  reserva_id INTEGER NOT NULL REFERENCES reservas(id) ON DELETE RESTRICT,
  pasarela_id TEXT NOT NULL CHECK (char_length(btrim(pasarela_id)) > 0),
  referencia_externa TEXT CHECK (
    referencia_externa IS NULL OR char_length(btrim(referencia_externa)) > 0
  ),
  monto_cop INTEGER NOT NULL CHECK (monto_cop > 0),
  estado VARCHAR(20) NOT NULL CHECK (
    estado IN ('pendiente', 'aprobado', 'rechazado', 'reembolsado')
  ),
  fecha_registro TIMESTAMPTZ NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_unico_pago_pendiente_reserva
  ON pagos (reserva_id)
  WHERE estado = 'pendiente';

CREATE UNIQUE INDEX IF NOT EXISTS idx_unico_pago_pasarela_referencia
  ON pagos (pasarela_id, referencia_externa)
  WHERE referencia_externa IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_pagos_reserva_estado
  ON pagos (reserva_id, estado, fecha_registro);

CREATE TABLE IF NOT EXISTS boletas (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  reserva_id INTEGER NOT NULL REFERENCES reservas(id) ON DELETE RESTRICT,
  codigo_unico TEXT NOT NULL UNIQUE CHECK (char_length(btrim(codigo_unico)) > 0),
  precio_pagado_cop INTEGER NOT NULL CHECK (precio_pagado_cop > 0),
  es_tarifa_preferencial BOOLEAN NOT NULL,
  estado VARCHAR(20) NOT NULL CHECK (estado IN ('emitida', 'anulada'))
);

CREATE INDEX IF NOT EXISTS idx_boletas_reserva_estado
  ON boletas (reserva_id, estado);
