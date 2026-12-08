-- 0003_user_sync_seq: contador de cambios POR USUARIO para el cursor de /sync/pull (ADR 0013, hallazgo S-04).
-- Antes, seq salia de la secuencia global change_seq: los huecos entre los seq propios dejaban ver cuando
-- y cuanto escribian los demas. Ahora cada usuario tiene su contador en user_sync_state.
-- Aditiva: crea una tabla, reemplaza el cuerpo de la funcion del trigger y renumera seq de las 7 tablas.
-- change_seq se conserva sin uso: una migracion correctiva puede volver a ella (ADR 0013, "Reversion").
-- Corre dentro de la transaccion unica del runner: sin CONCURRENTLY.

CREATE TABLE user_sync_state (                                                        -- un contador de cambios por usuario
  user_id  uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  last_seq bigint NOT NULL CHECK (last_seq >= 0)                                      -- ultimo seq emitido para ese usuario
);

-- 1. Mapa determinista: por usuario, seq nuevo = M + 1..N en el orden del seq global actual, donde M es el
--    mayor seq global que ya tenia el usuario. Todo cursor legitimo anterior es <= M, asi que queda por
--    debajo de TODAS las filas renumeradas: cada dispositivo las vuelve a bajar una vez y no se salta ninguna.
CREATE TEMP TABLE bg_seq_map ON COMMIT DROP AS
WITH r AS (
  SELECT user_id, seq FROM custom_exercises
  UNION ALL SELECT user_id, seq FROM exercise_prefs
  UNION ALL SELECT user_id, seq FROM user_settings
  UNION ALL SELECT user_id, seq FROM routines
  UNION ALL SELECT user_id, seq FROM workouts
  UNION ALL SELECT user_id, seq FROM workout_exercises
  UNION ALL SELECT user_id, seq FROM workout_sets
)
SELECT user_id, seq AS old_seq,
       max(seq) OVER (PARTITION BY user_id) + row_number() OVER (PARTITION BY user_id ORDER BY seq) AS new_seq
FROM r;

-- El seq global es unico entre las 7 tablas (una sola secuencia). Si no lo fuera, el mapa seria ambiguo: se aborta.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM bg_seq_map GROUP BY old_seq HAVING count(*) > 1) THEN
    RAISE EXCEPTION '0003: seq repetido entre filas sincronizables; no se puede renumerar de forma determinista';
  END IF;
END $$;

-- 2. Renumerar sin disparar el trigger (si no, el trigger pisaria seq y updated_at).
ALTER TABLE custom_exercises  DISABLE TRIGGER custom_exercises_touch;
ALTER TABLE exercise_prefs    DISABLE TRIGGER exercise_prefs_touch;
ALTER TABLE user_settings     DISABLE TRIGGER user_settings_touch;
ALTER TABLE routines          DISABLE TRIGGER routines_touch;
ALTER TABLE workouts          DISABLE TRIGGER workouts_touch;
ALTER TABLE workout_exercises DISABLE TRIGGER workout_exercises_touch;
ALTER TABLE workout_sets      DISABLE TRIGGER workout_sets_touch;

UPDATE custom_exercises  t SET seq = m.new_seq FROM bg_seq_map m WHERE m.user_id = t.user_id AND m.old_seq = t.seq;
UPDATE exercise_prefs    t SET seq = m.new_seq FROM bg_seq_map m WHERE m.user_id = t.user_id AND m.old_seq = t.seq;
UPDATE user_settings     t SET seq = m.new_seq FROM bg_seq_map m WHERE m.user_id = t.user_id AND m.old_seq = t.seq;
UPDATE routines          t SET seq = m.new_seq FROM bg_seq_map m WHERE m.user_id = t.user_id AND m.old_seq = t.seq;
UPDATE workouts          t SET seq = m.new_seq FROM bg_seq_map m WHERE m.user_id = t.user_id AND m.old_seq = t.seq;
UPDATE workout_exercises t SET seq = m.new_seq FROM bg_seq_map m WHERE m.user_id = t.user_id AND m.old_seq = t.seq;
UPDATE workout_sets      t SET seq = m.new_seq FROM bg_seq_map m WHERE m.user_id = t.user_id AND m.old_seq = t.seq;

ALTER TABLE custom_exercises  ENABLE TRIGGER custom_exercises_touch;
ALTER TABLE exercise_prefs    ENABLE TRIGGER exercise_prefs_touch;
ALTER TABLE user_settings     ENABLE TRIGGER user_settings_touch;
ALTER TABLE routines          ENABLE TRIGGER routines_touch;
ALTER TABLE workouts          ENABLE TRIGGER workouts_touch;
ALTER TABLE workout_exercises ENABLE TRIGGER workout_exercises_touch;
ALTER TABLE workout_sets      ENABLE TRIGGER workout_sets_touch;

-- Guarda: toda fila quedo con exactamente el seq que le asigno el mapa (ninguna se salto ni se renumero dos veces).
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM (
      SELECT user_id, seq FROM custom_exercises
      UNION ALL SELECT user_id, seq FROM exercise_prefs
      UNION ALL SELECT user_id, seq FROM user_settings
      UNION ALL SELECT user_id, seq FROM routines
      UNION ALL SELECT user_id, seq FROM workouts
      UNION ALL SELECT user_id, seq FROM workout_exercises
      UNION ALL SELECT user_id, seq FROM workout_sets
    ) r
    LEFT JOIN bg_seq_map m ON m.user_id = r.user_id AND m.new_seq = r.seq
    WHERE m.user_id IS NULL
  ) THEN
    RAISE EXCEPTION '0003: hay filas sincronizables que no quedaron renumeradas';
  END IF;
END $$;

-- 3. Estado inicial de cada contador: el mayor seq renumerado del usuario. Quien no tiene filas no tiene
--    fila aqui: su primer cambio la crea con 1, y el pull lo trata como 0.
INSERT INTO user_sync_state (user_id, last_seq)
SELECT user_id, max(new_seq) FROM bg_seq_map GROUP BY user_id;

-- 4. El trigger toma el siguiente valor del contador del usuario (UPSERT ... RETURNING). El candado de la
--    fila de user_sync_state dura hasta el COMMIT: dos escrituras del mismo usuario se serializan aunque
--    alguien olvidara el candado advisory, y un savepoint revertido devuelve tambien su incremento.
CREATE OR REPLACE FUNCTION bg_touch_sync_row() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.user_id IS DISTINCT FROM OLD.user_id THEN
    RAISE EXCEPTION 'una fila sincronizable no cambia de usuario' USING ERRCODE = 'check_violation';
  END IF;
  INSERT INTO user_sync_state AS s (user_id, last_seq) VALUES (NEW.user_id, 1)
  ON CONFLICT (user_id) DO UPDATE SET last_seq = s.last_seq + 1
  RETURNING s.last_seq INTO NEW.seq;
  NEW.updated_at := now();
  RETURN NEW;
END $$;

COMMENT ON SEQUENCE change_seq IS 'Sin uso desde 0003 (ADR 0013). Se conserva para poder revertir con una migracion correctiva.';
