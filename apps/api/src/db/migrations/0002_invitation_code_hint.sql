-- 0002_invitation_code_hint: ultimos caracteres del codigo de invitacion, para mostrarlo recortado al dueño.
-- Solo agrega: una columna nullable sin valor por defecto (no reescribe la tabla ni toca filas existentes).
-- El codigo completo nunca se guarda, solo su hash (code_hash). Las invitaciones anteriores quedan con NULL.
-- Coincide con el contrato compartido: codeHint es un texto de 1 a 8 caracteres.

ALTER TABLE invitations
  ADD COLUMN code_hint text CHECK (char_length(code_hint) BETWEEN 1 AND 8);
