-- Add reservation_id columns and FKs for SpaAppointments and food_billings (Postgres-safe)

BEGIN;

-- 1) SpaAppointments: add column if missing
ALTER TABLE "SpaAppointments"
ADD COLUMN IF NOT EXISTS reservation_id integer;

-- Add FK if missing (Postgres does not support IF NOT EXISTS for constraints)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'spaappointments_reservation_id_fkey'
  ) THEN
    ALTER TABLE "SpaAppointments"
    ADD CONSTRAINT spaappointments_reservation_id_fkey
    FOREIGN KEY (reservation_id) REFERENCES "Reservations"("reservation_id");
  END IF;
END $$;

-- Helpful index
CREATE INDEX IF NOT EXISTS idx_spa_reservation_id ON "SpaAppointments"(reservation_id);

-- 2) food_billings: add column if missing
ALTER TABLE "food_billings"
ADD COLUMN IF NOT EXISTS reservation_id integer;

-- Add FK if missing
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'food_billings_reservation_id_fkey'
  ) THEN
    ALTER TABLE "food_billings"
    ADD CONSTRAINT food_billings_reservation_id_fkey
    FOREIGN KEY (reservation_id) REFERENCES "Reservations"("reservation_id");
  END IF;
END $$;

-- Helpful index
CREATE INDEX IF NOT EXISTS idx_food_reservation_id ON "food_billings"(reservation_id);

COMMIT;


