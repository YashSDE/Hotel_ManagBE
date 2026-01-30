-- Add reservation_id column to CustomerMenu table
-- This script adds the reservation_id column to link menu items to specific reservations

DO $$
BEGIN
    -- Add reservation_id to CustomerMenu if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'customermenu' AND column_name = 'reservation_id') THEN
        ALTER TABLE "customermenu" ADD COLUMN reservation_id integer;
    END IF;

    -- Add FK constraint for CustomerMenu if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'customermenu_reservation_id_fkey') THEN
        ALTER TABLE "customermenu" ADD CONSTRAINT customermenu_reservation_id_fkey FOREIGN KEY (reservation_id) REFERENCES "Reservations"("reservation_id");
    END IF;
END
$$;

-- Optional index for performance
CREATE INDEX IF NOT EXISTS idx_customer_menu_reservation_id ON "customermenu"(reservation_id);

-- Add comment to the column
COMMENT ON COLUMN "customermenu"."reservation_id" IS 'Links menu item to specific reservation for billing context';
