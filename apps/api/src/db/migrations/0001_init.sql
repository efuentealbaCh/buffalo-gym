-- 0001_init: esquema inicial de Buffalo Gym (PostgreSQL 18, 22 tablas).
-- Referencia: docs/architecture.md, seccion "Esquema inicial", y los ADR 0004, 0005, 0006, 0009, 0010 y 0011.
-- Las migraciones solo agregan cambios. No necesita extensiones: gen_random_uuid() es nativa.
-- El runner la ejecuta dentro de una transaccion: no uses CREATE INDEX CONCURRENTLY aqui.

-- ============================================================================
-- Cuentas, administracion y dispositivos
-- ============================================================================

CREATE TABLE users (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username             text NOT NULL UNIQUE CHECK (username ~ '^[a-z0-9._-]{3,30}$'),  -- se guarda en minusculas
  display_name         text NOT NULL CHECK (char_length(display_name) BETWEEN 1 AND 40),
  password_hash        text NOT NULL,                                                   -- argon2id
  role                 text NOT NULL CHECK (role IN ('owner','member')),
  status               text NOT NULL DEFAULT 'active' CHECK (status IN ('active','disabled')),
  must_change_password boolean NOT NULL DEFAULT false,
  adult_declared_at    timestamptz NOT NULL,                                            -- CA-49
  created_at           timestamptz NOT NULL DEFAULT now(),
  password_changed_at  timestamptz NOT NULL DEFAULT now(),
  disabled_at          timestamptz,
  CHECK ((status = 'disabled') = (disabled_at IS NOT NULL)),
  CHECK (NOT (role = 'owner' AND status = 'disabled'))
);
CREATE UNIQUE INDEX users_one_owner ON users ((true)) WHERE role = 'owner';            -- un solo dueno (I-6)

CREATE TABLE app_settings (                                                           -- fila unica
  id           boolean PRIMARY KEY DEFAULT true CHECK (id),
  max_accounts int NOT NULL DEFAULT 10 CHECK (max_accounts BETWEEN 1 AND 50),           -- tope configurable (CA-43)
  updated_at   timestamptz NOT NULL DEFAULT now(),
  updated_by   uuid REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE legal_acceptances (
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  document    text NOT NULL CHECK (document IN ('terms','privacy')),
  version     text NOT NULL CHECK (char_length(version) BETWEEN 1 AND 20),
  accepted_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, document, version)
);

CREATE TABLE invitations (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code_hash  bytea NOT NULL UNIQUE,                                                     -- SHA-256 de un codigo de 128 bits
  created_by uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  used_at    timestamptz,
  used_by    uuid REFERENCES users(id) ON DELETE SET NULL,
  revoked_at timestamptz,
  CHECK (expires_at > created_at),
  CHECK (used_at IS NULL OR revoked_at IS NULL),
  CHECK (used_by IS NULL OR used_at IS NOT NULL)
);
CREATE INDEX invitations_pending ON invitations (created_by) WHERE used_at IS NULL AND revoked_at IS NULL;

CREATE TABLE devices (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name           text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 40),
  form_factor    text NOT NULL CHECK (form_factor IN ('phone','tablet','desktop','unknown')),
  os             text NOT NULL CHECK (os IN ('android','ios','ipados','windows','macos','linux','chromeos','other')),
  os_major       int CHECK (os_major BETWEEN 0 AND 999),
  app_mode       text NOT NULL CHECK (app_mode IN ('browser','installed_pwa','desktop_app')),
  user_corrected boolean NOT NULL DEFAULT false,
  created_at     timestamptz NOT NULL DEFAULT now(),
  last_seen_at   timestamptz NOT NULL DEFAULT now(),
  last_push_at   timestamptz,
  last_pull_at   timestamptz,
  pending_count  int NOT NULL DEFAULT 0 CHECK (pending_count >= 0),
  UNIQUE (id, user_id)
);
CREATE INDEX devices_user ON devices (user_id);

CREATE TABLE auth_sessions (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  device_id    uuid NOT NULL UNIQUE,                                                    -- una sesion por dispositivo
  token_hash   bytea NOT NULL UNIQUE,                                                   -- SHA-256 del token de la cookie
  created_at   timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz NOT NULL DEFAULT now(),
  expires_at   timestamptz NOT NULL,
  FOREIGN KEY (device_id, user_id) REFERENCES devices (id, user_id) ON DELETE CASCADE   -- el dispositivo es del mismo usuario (I-2)
);
CREATE INDEX auth_sessions_user ON auth_sessions (user_id);

CREATE TABLE login_attempts (                                                         -- se purga lo que tenga mas de 1 dia
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  username_key text NOT NULL,
  ip           inet,
  attempted_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX login_attempts_user ON login_attempts (username_key, attempted_at);
CREATE INDEX login_attempts_ip   ON login_attempts (ip, attempted_at);

-- ============================================================================
-- Catalogo (comun a todos)
-- ============================================================================

CREATE TABLE catalog_sources (
  id               text PRIMARY KEY CHECK (id ~ '^[a-z0-9-]{2,30}$'),                   -- 'own'; en la fase 2 quiza 'repdb'
  name             text NOT NULL,
  license_name     text NOT NULL,
  license_url      text,
  attribution_text text NOT NULL,
  attribution_url  text,
  redistributable  boolean NOT NULL,
  source_version   text,
  last_imported_at timestamptz
);

CREATE TABLE catalog_versions (                                                       -- la version vigente es el mayor id
  id         int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  source_id  text NOT NULL REFERENCES catalog_sources(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  report     jsonb NOT NULL
);

CREATE TABLE catalog_exercises (                                                      -- nunca se borra; se retira
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),                       -- estable (CAT-07)
  source_id         text NOT NULL REFERENCES catalog_sources(id),
  source_key        text NOT NULL CHECK (source_key ~ '^[a-z0-9-]{2,100}$'),          -- slug de nombre_en
  name              text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 80),
  name_en           text CHECK (char_length(name_en) <= 80),
  aliases           text[] NOT NULL DEFAULT '{}' CHECK (cardinality(aliases) <= 20),
  body_part         text NOT NULL CHECK (body_part IN ('chest','back','shoulders','arms','legs','abs','full_body','cardio')),
  primary_muscle    text NOT NULL,                                                    -- codigo de taxonomy.ts (validado con zod)
  secondary_muscles text[] NOT NULL DEFAULT '{}',
  equipment         text[] NOT NULL CHECK (cardinality(equipment) >= 1),
  tracking_type     text NOT NULL CHECK (tracking_type IN ('weight_reps','reps','time','distance_time')),
  instructions      text[] NOT NULL DEFAULT '{}' CHECK (cardinality(instructions) = 0 OR cardinality(instructions) >= 3),
  is_core           boolean NOT NULL DEFAULT false,
  text_reviewed     boolean NOT NULL DEFAULT false,
  status            text NOT NULL DEFAULT 'published' CHECK (status IN ('published','retired')),
  replaced_by       uuid REFERENCES catalog_exercises(id),
  version_id        int NOT NULL REFERENCES catalog_versions(id),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  UNIQUE (source_id, source_key),
  CHECK (replaced_by IS NULL OR status = 'retired')
);

-- ============================================================================
-- Datos propios sincronizables (ADR 0006)
-- Columnas comunes /* sync */ en las 7 tablas: client_updated_at, created_at,
-- updated_at, deleted_at (lapida) y seq (lo asigna el trigger desde change_seq).
-- ============================================================================

CREATE SEQUENCE change_seq;

CREATE FUNCTION bg_touch_sync_row() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.seq := nextval('change_seq');
  NEW.updated_at := now();
  RETURN NEW;
END $$;

CREATE TABLE custom_exercises (
  id                uuid PRIMARY KEY,                                                 -- generado en el cliente
  user_id           uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name              text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  body_part         text NOT NULL CHECK (body_part IN ('chest','back','shoulders','arms','legs','abs','full_body','cardio')),
  primary_muscle    text NOT NULL,
  secondary_muscles text[] NOT NULL DEFAULT '{}',
  equipment         text[] NOT NULL CHECK (cardinality(equipment) >= 1),
  tracking_type     text NOT NULL CHECK (tracking_type IN ('weight_reps','reps','time','distance_time')),
  /* sync */
  client_updated_at timestamptz NOT NULL,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  deleted_at        timestamptz,
  seq               bigint NOT NULL,
  UNIQUE (id, user_id)
);

CREATE TABLE exercise_prefs (                                                         -- favorito, nota y alias (RP-02 a RP-04)
  user_id         uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  exercise_id     uuid NOT NULL,                                                      -- id de sincronizacion de esta entidad
  exercise_source text NOT NULL CHECK (exercise_source IN ('catalog','custom')),
  favorite        boolean NOT NULL DEFAULT false,
  note            text CHECK (char_length(note) <= 4000),                             -- la API aplica LIMIT_NOTE_CHARS (1000)
  aliases         text[] NOT NULL DEFAULT '{}' CHECK (cardinality(aliases) <= 10),
  /* sync */
  client_updated_at timestamptz NOT NULL,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  deleted_at        timestamptz,
  seq               bigint NOT NULL,
  PRIMARY KEY (user_id, exercise_id)
);

CREATE TABLE user_settings (                                                          -- una fila por usuario; su id de sincronizacion es user_id
  user_id        uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  weight_unit    text NOT NULL DEFAULT 'kg' CHECK (weight_unit IN ('kg','lb')),       -- CA-60
  theme          text NOT NULL DEFAULT 'dark' CHECK (theme IN ('dark','light','system')),  -- sistema de diseno, seccion 8
  equipment      text[] NOT NULL DEFAULT '{}',                                        -- "Mi gimnasio" (RP-01)
  my_gym_enabled boolean NOT NULL DEFAULT false,
  /* sync */
  client_updated_at timestamptz NOT NULL,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  deleted_at        timestamptz,
  seq               bigint NOT NULL
);

CREATE TABLE routines (                                                               -- se sincroniza como documento
  id       uuid PRIMARY KEY,
  user_id  uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name     text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 60),
  notes    text CHECK (char_length(notes) <= 4000),
  position int NOT NULL DEFAULT 0,
  items    jsonb NOT NULL DEFAULT '[]'
           CHECK (CASE WHEN jsonb_typeof(items) = 'array' THEN jsonb_array_length(items) <= 50 ELSE false END),
  /* sync */
  client_updated_at timestamptz NOT NULL,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  deleted_at        timestamptz,
  seq               bigint NOT NULL,
  UNIQUE (id, user_id)
);

CREATE TABLE workouts (
  id           uuid PRIMARY KEY,
  user_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  routine_id   uuid,                                                                  -- informativo, sin FK
  routine_name text CHECK (char_length(routine_name) <= 60),                          -- copia
  started_at   timestamptz NOT NULL,
  ended_at     timestamptz,
  status       text NOT NULL CHECK (status IN ('active','finished')),
  notes        text CHECK (char_length(notes) <= 4000),
  /* sync */
  client_updated_at timestamptz NOT NULL,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  deleted_at        timestamptz,
  seq               bigint NOT NULL,
  UNIQUE (id, user_id),
  CHECK (ended_at IS NULL OR ended_at >= started_at),
  CHECK (status = 'active' OR ended_at IS NOT NULL)
);
CREATE INDEX workouts_user_started ON workouts (user_id, started_at) WHERE deleted_at IS NULL;   -- constancia

CREATE TABLE workout_exercises (
  id              uuid PRIMARY KEY,
  user_id         uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  workout_id      uuid NOT NULL,
  position        int NOT NULL CHECK (position BETWEEN 0 AND 99),
  exercise_id     uuid NOT NULL,                                                      -- catalogo o propio; sin FK (I-8: lo valida la API)
  exercise_source text NOT NULL CHECK (exercise_source IN ('catalog','custom')),
  exercise_name   text NOT NULL,                                                      -- copia: el pasado no cambia (CA-17)
  tracking_type   text NOT NULL CHECK (tracking_type IN ('weight_reps','reps','time','distance_time')),
  rest_s          int CHECK (rest_s BETWEEN 0 AND 900),
  target          jsonb,
  /* sync */
  client_updated_at timestamptz NOT NULL,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  deleted_at        timestamptz,
  seq               bigint NOT NULL,
  UNIQUE (id, user_id),
  FOREIGN KEY (workout_id, user_id) REFERENCES workouts (id, user_id) ON DELETE CASCADE      -- I-2
);
CREATE INDEX workout_exercises_parent ON workout_exercises (workout_id, user_id);
CREATE INDEX workout_exercises_user_exercise ON workout_exercises (user_id, exercise_id) WHERE deleted_at IS NULL;  -- records y comparacion

CREATE TABLE workout_sets (                                                           -- una fila por serie (CA-30)
  id                  uuid PRIMARY KEY,
  user_id             uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  workout_exercise_id uuid NOT NULL,
  position            int NOT NULL CHECK (position BETWEEN 0 AND 99),
  is_warmup           boolean NOT NULL DEFAULT false,
  weight_value        numeric(6,2) CHECK (weight_value > 0),                          -- tal como se ingreso (ADR 0010)
  weight_unit         text CHECK (weight_unit IN ('kg','lb')),
  weight_kg           numeric GENERATED ALWAYS AS (
                        CASE weight_unit WHEN 'kg' THEN weight_value
                                         WHEN 'lb' THEN weight_value * 0.45359237 END) STORED,  -- exacto; STORED explicito (PG 18 usa VIRTUAL por defecto)
  reps                int CHECK (reps BETWEEN 0 AND 1000),
  duration_s          int CHECK (duration_s BETWEEN 0 AND 86400),
  distance_m          numeric(9,2) CHECK (distance_m BETWEEN 0 AND 1000000),
  done_at             timestamptz,                                                    -- solo las hechas cuentan para records
  /* sync */
  client_updated_at timestamptz NOT NULL,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  deleted_at        timestamptz,
  seq               bigint NOT NULL,
  UNIQUE (id, user_id),
  FOREIGN KEY (workout_exercise_id, user_id) REFERENCES workout_exercises (id, user_id) ON DELETE CASCADE,  -- I-2
  CHECK ((weight_value IS NULL) = (weight_unit IS NULL)),
  CHECK (weight_unit IS DISTINCT FROM 'kg' OR weight_value <= 1000),
  CHECK (weight_unit IS DISTINCT FROM 'lb' OR (weight_value <= 2204.6 AND weight_value = trunc(weight_value, 1)))
);
CREATE INDEX workout_sets_parent ON workout_sets (workout_exercise_id, user_id);

-- Trigger de sincronizacion e indice (user_id, seq) en las 7 tablas.
CREATE TRIGGER custom_exercises_touch BEFORE INSERT OR UPDATE ON custom_exercises FOR EACH ROW EXECUTE FUNCTION bg_touch_sync_row();
CREATE TRIGGER exercise_prefs_touch   BEFORE INSERT OR UPDATE ON exercise_prefs   FOR EACH ROW EXECUTE FUNCTION bg_touch_sync_row();
CREATE TRIGGER user_settings_touch    BEFORE INSERT OR UPDATE ON user_settings    FOR EACH ROW EXECUTE FUNCTION bg_touch_sync_row();
CREATE TRIGGER routines_touch         BEFORE INSERT OR UPDATE ON routines         FOR EACH ROW EXECUTE FUNCTION bg_touch_sync_row();
CREATE TRIGGER workouts_touch         BEFORE INSERT OR UPDATE ON workouts         FOR EACH ROW EXECUTE FUNCTION bg_touch_sync_row();
CREATE TRIGGER workout_exercises_touch BEFORE INSERT OR UPDATE ON workout_exercises FOR EACH ROW EXECUTE FUNCTION bg_touch_sync_row();
CREATE TRIGGER workout_sets_touch     BEFORE INSERT OR UPDATE ON workout_sets     FOR EACH ROW EXECUTE FUNCTION bg_touch_sync_row();

CREATE INDEX custom_exercises_user_seq  ON custom_exercises  (user_id, seq);
CREATE INDEX exercise_prefs_user_seq    ON exercise_prefs    (user_id, seq);
CREATE INDEX user_settings_user_seq     ON user_settings     (user_id, seq);
CREATE INDEX routines_user_seq          ON routines          (user_id, seq);
CREATE INDEX workouts_user_seq          ON workouts          (user_id, seq);
CREATE INDEX workout_exercises_user_seq ON workout_exercises (user_id, seq);
CREATE INDEX workout_sets_user_seq      ON workout_sets      (user_id, seq);

CREATE TABLE applied_mutations (                                                      -- idempotencia del push; se purga a los 30 dias
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  mutation_id uuid NOT NULL,
  status      text NOT NULL CHECK (status IN ('applied','stale','rejected')),
  code        text,                                                                   -- motivo si fue rechazada (se repite al reintentar)
  applied_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, mutation_id)
);
CREATE INDEX applied_mutations_age ON applied_mutations (applied_at);

-- ============================================================================
-- Compartir entre personas (ADR 0009)
-- ============================================================================

CREATE TABLE connections (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_a       uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_b       uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  requested_by uuid NOT NULL,
  status       text NOT NULL CHECK (status IN ('pending','active')),
  created_at   timestamptz NOT NULL DEFAULT now(),
  accepted_at  timestamptz,
  CHECK (user_a < user_b),                                                            -- par ordenado: una conexion por par
  CHECK (requested_by = user_a OR requested_by = user_b),
  CHECK ((status = 'active') = (accepted_at IS NOT NULL)),
  UNIQUE (user_a, user_b),
  UNIQUE (id, user_a, user_b, status)                                                 -- destino de las FK de permisos
);
CREATE INDEX connections_user_b ON connections (user_b);

CREATE TABLE share_grants (                                                           -- que concede owner_id en la conexion
  connection_id     uuid NOT NULL,
  user_a            uuid NOT NULL,
  user_b            uuid NOT NULL,
  connection_status text NOT NULL DEFAULT 'active' CHECK (connection_status = 'active'),
  owner_id          uuid NOT NULL,
  category          text NOT NULL CHECK (category IN ('records','consistency')),
  granted_at        timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (connection_id, owner_id, category),
  FOREIGN KEY (connection_id, user_a, user_b, connection_status)
    REFERENCES connections (id, user_a, user_b, status) ON DELETE CASCADE,            -- solo en conexiones activas y del mismo par (I-4, I-5)
  CHECK (owner_id = user_a OR owner_id = user_b)
);

CREATE TABLE share_hidden_exercises (                                                 -- ejercicios del catalogo que owner_id oculta
  connection_id     uuid NOT NULL,
  user_a            uuid NOT NULL,
  user_b            uuid NOT NULL,
  connection_status text NOT NULL DEFAULT 'active' CHECK (connection_status = 'active'),
  owner_id          uuid NOT NULL,
  exercise_id       uuid NOT NULL REFERENCES catalog_exercises(id),
  hidden_at         timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (connection_id, owner_id, exercise_id),
  FOREIGN KEY (connection_id, user_a, user_b, connection_status)
    REFERENCES connections (id, user_a, user_b, status) ON DELETE CASCADE,
  CHECK (owner_id = user_a OR owner_id = user_b)
);

CREATE TABLE share_events (                                                           -- registro de consentimiento, solo insercion (mas seen_at)
  id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id        uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,                -- dueno del registro
  counterpart_id uuid REFERENCES users(id) ON DELETE SET NULL,                        -- "una persona" si se borro
  event          text NOT NULL CHECK (event IN ('connection_requested','connection_accepted','connection_declined',
                   'connection_cancelled','connection_revoked','connection_ended','grant_added','grant_removed',
                   'exercise_hidden','exercise_shown')),
  category       text CHECK (category IN ('records','consistency')),
  exercise_id    uuid,
  created_at     timestamptz NOT NULL DEFAULT now(),
  seen_at        timestamptz                                                          -- avisos de connection_ended
);
CREATE INDEX share_events_user ON share_events (user_id, created_at);
