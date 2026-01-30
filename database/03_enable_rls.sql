-- ==============================================
-- ENABLE ROW-LEVEL SECURITY (RLS) FOR ALL TABLES
-- ==============================================
-- Assumes helper functions:
--   app_current_hotel_id(), app_current_user_role(), can_access_hotel_data(int)

BEGIN;

-- Users
ALTER TABLE "Users" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS users_select ON "Users";
CREATE POLICY users_select ON "Users" FOR SELECT USING (
  app_current_user_role() = 'ADMIN' OR hotel_id = app_current_hotel_id()
);
DROP POLICY IF EXISTS users_insert ON "Users";
CREATE POLICY users_insert ON "Users" FOR INSERT WITH CHECK (
  app_current_user_role() = 'ADMIN' OR hotel_id = app_current_hotel_id()
);
DROP POLICY IF EXISTS users_update ON "Users";
CREATE POLICY users_update ON "Users" FOR UPDATE USING (
  app_current_user_role() = 'ADMIN' OR hotel_id = app_current_hotel_id()
) WITH CHECK (
  app_current_user_role() = 'ADMIN' OR hotel_id = app_current_hotel_id()
);

-- Guests
ALTER TABLE "Guests" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS guests_select ON "Guests";
CREATE POLICY guests_select ON "Guests" FOR SELECT USING (
  app_current_user_role() = 'ADMIN' OR hotel_id = app_current_hotel_id()
);
DROP POLICY IF EXISTS guests_insert ON "Guests";
CREATE POLICY guests_insert ON "Guests" FOR INSERT WITH CHECK (
  app_current_user_role() = 'ADMIN' OR hotel_id = app_current_hotel_id()
);
DROP POLICY IF EXISTS guests_update ON "Guests";
CREATE POLICY guests_update ON "Guests" FOR UPDATE USING (
  app_current_user_role() = 'ADMIN' OR hotel_id = app_current_hotel_id()
) WITH CHECK (
  app_current_user_role() = 'ADMIN' OR hotel_id = app_current_hotel_id()
);

-- Reservations
ALTER TABLE "Reservations" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS reservations_select ON "Reservations";
CREATE POLICY reservations_select ON "Reservations" FOR SELECT USING (
  app_current_user_role() = 'ADMIN' OR hotel_id = app_current_hotel_id()
);
DROP POLICY IF EXISTS reservations_insert ON "Reservations";
CREATE POLICY reservations_insert ON "Reservations" FOR INSERT WITH CHECK (
  app_current_user_role() = 'ADMIN' OR hotel_id = app_current_hotel_id()
);
DROP POLICY IF EXISTS reservations_update ON "Reservations";
CREATE POLICY reservations_update ON "Reservations" FOR UPDATE USING (
  app_current_user_role() = 'ADMIN' OR hotel_id = app_current_hotel_id()
) WITH CHECK (
  app_current_user_role() = 'ADMIN' OR hotel_id = app_current_hotel_id()
);

-- Customers
ALTER TABLE "customers" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS customers_select ON "customers";
CREATE POLICY customers_select ON "customers" FOR SELECT USING (
  app_current_user_role() = 'ADMIN' OR hotel_id = app_current_hotel_id()
);
DROP POLICY IF EXISTS customers_insert ON "customers";
CREATE POLICY customers_insert ON "customers" FOR INSERT WITH CHECK (
  app_current_user_role() = 'ADMIN' OR hotel_id = app_current_hotel_id()
);
DROP POLICY IF EXISTS customers_update ON "customers";
CREATE POLICY customers_update ON "customers" FOR UPDATE USING (
  app_current_user_role() = 'ADMIN' OR hotel_id = app_current_hotel_id()
) WITH CHECK (
  app_current_user_role() = 'ADMIN' OR hotel_id = app_current_hotel_id()
);

-- customermenu
ALTER TABLE "customermenu" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS customermenu_select ON "customermenu";
CREATE POLICY customermenu_select ON "customermenu" FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM "customers" c
    WHERE c."id" = "customermenu"."customer_id"
      AND (app_current_user_role() = 'ADMIN' OR c.hotel_id = app_current_hotel_id())
  )
);
DROP POLICY IF EXISTS customermenu_insert ON "customermenu";
CREATE POLICY customermenu_insert ON "customermenu" FOR INSERT WITH CHECK (
  EXISTS (
    SELECT 1 FROM "customers" c
    WHERE c."id" = "customermenu"."customer_id"
      AND (app_current_user_role() = 'ADMIN' OR c.hotel_id = app_current_hotel_id())
  )
);
DROP POLICY IF EXISTS customermenu_update ON "customermenu";
CREATE POLICY customermenu_update ON "customermenu" FOR UPDATE USING (
  EXISTS (
    SELECT 1 FROM "customers" c
    WHERE c."id" = "customermenu"."customer_id"
      AND (app_current_user_role() = 'ADMIN' OR c.hotel_id = app_current_hotel_id())
  )
) WITH CHECK (
  EXISTS (
    SELECT 1 FROM "customers" c
    WHERE c."id" = "customermenu"."customer_id"
      AND (app_current_user_role() = 'ADMIN' OR c.hotel_id = app_current_hotel_id())
  )
);

-- SpaAppointments
ALTER TABLE "SpaAppointments" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS sa_select ON "SpaAppointments";
CREATE POLICY sa_select ON "SpaAppointments" FOR SELECT USING (
  app_current_user_role() = 'ADMIN' OR hotel_id = app_current_hotel_id()
);
DROP POLICY IF EXISTS sa_insert ON "SpaAppointments";
CREATE POLICY sa_insert ON "SpaAppointments" FOR INSERT WITH CHECK (
  app_current_user_role() = 'ADMIN' OR hotel_id = app_current_hotel_id()
);
DROP POLICY IF EXISTS sa_update ON "SpaAppointments";
CREATE POLICY sa_update ON "SpaAppointments" FOR UPDATE USING (
  app_current_user_role() = 'ADMIN' OR hotel_id = app_current_hotel_id()
) WITH CHECK (
  app_current_user_role() = 'ADMIN' OR hotel_id = app_current_hotel_id()
);

-- spa_billings
ALTER TABLE "spa_billings" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS spa_b_select ON "spa_billings";
CREATE POLICY spa_b_select ON "spa_billings" FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM "customers" c
    WHERE c."id" = "spa_billings"."customer_id"
      AND (app_current_user_role() = 'ADMIN' OR c.hotel_id = app_current_hotel_id())
  )
);
DROP POLICY IF EXISTS spa_b_insert ON "spa_billings";
CREATE POLICY spa_b_insert ON "spa_billings" FOR INSERT WITH CHECK (
  EXISTS (
    SELECT 1 FROM "customers" c
    WHERE c."id" = "spa_billings"."customer_id"
      AND (app_current_user_role() = 'ADMIN' OR c.hotel_id = app_current_hotel_id())
  )
);
DROP POLICY IF EXISTS spa_b_update ON "spa_billings";
CREATE POLICY spa_b_update ON "spa_billings" FOR UPDATE USING (
  EXISTS (
    SELECT 1 FROM "customers" c
    WHERE c."id" = "spa_billings"."customer_id"
      AND (app_current_user_role() = 'ADMIN' OR c.hotel_id = app_current_hotel_id())
  )
) WITH CHECK (
  EXISTS (
    SELECT 1 FROM "customers" c
    WHERE c."id" = "spa_billings"."customer_id"
      AND (app_current_user_role() = 'ADMIN' OR c.hotel_id = app_current_hotel_id())
  )
);

-- food_billings
ALTER TABLE "food_billings" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS food_b_select ON "food_billings";
CREATE POLICY food_b_select ON "food_billings" FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM "customers" c
    WHERE c."id" = "food_billings"."customer_id"
      AND (app_current_user_role() = 'ADMIN' OR c.hotel_id = app_current_hotel_id())
  )
);
DROP POLICY IF EXISTS food_b_insert ON "food_billings";
CREATE POLICY food_b_insert ON "food_billings" FOR INSERT WITH CHECK (
  EXISTS (
    SELECT 1 FROM "customers" c
    WHERE c."id" = "food_billings"."customer_id"
      AND (app_current_user_role() = 'ADMIN' OR c.hotel_id = app_current_hotel_id())
  )
);
DROP POLICY IF EXISTS food_b_update ON "food_billings";
CREATE POLICY food_b_update ON "food_billings" FOR UPDATE USING (
  EXISTS (
    SELECT 1 FROM "customers" c
    WHERE c."id" = "food_billings"."customer_id"
      AND (app_current_user_role() = 'ADMIN' OR c.hotel_id = app_current_hotel_id())
  )
) WITH CHECK (
  EXISTS (
    SELECT 1 FROM "customers" c
    WHERE c."id" = "food_billings"."customer_id"
      AND (app_current_user_role() = 'ADMIN' OR c.hotel_id = app_current_hotel_id())
  )
);

-- billings
ALTER TABLE "billings" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS billings_select ON "billings";
CREATE POLICY billings_select ON "billings" FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM "Reservations" r
    WHERE r."reservation_id" = "billings"."reservation_id"
      AND (app_current_user_role() = 'ADMIN' OR r.hotel_id = app_current_hotel_id())
  )
);
DROP POLICY IF EXISTS billings_insert ON "billings";
CREATE POLICY billings_insert ON "billings" FOR INSERT WITH CHECK (
  EXISTS (
    SELECT 1 FROM "Reservations" r
    WHERE r."reservation_id" = "billings"."reservation_id"
      AND (app_current_user_role() = 'ADMIN' OR r.hotel_id = app_current_hotel_id())
  )
);
DROP POLICY IF EXISTS billings_update ON "billings";
CREATE POLICY billings_update ON "billings" FOR UPDATE USING (
  EXISTS (
    SELECT 1 FROM "Reservations" r
    WHERE r."reservation_id" = "billings"."reservation_id"
      AND (app_current_user_role() = 'ADMIN' OR r.hotel_id = app_current_hotel_id())
  )
) WITH CHECK (
  EXISTS (
    SELECT 1 FROM "Reservations" r
    WHERE r."reservation_id" = "billings"."reservation_id"
      AND (app_current_user_role() = 'ADMIN' OR r.hotel_id = app_current_hotel_id())
  )
);

-- rooms
ALTER TABLE "rooms" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS rooms_select ON "rooms";
CREATE POLICY rooms_select ON "rooms" FOR SELECT USING (
  app_current_user_role() = 'ADMIN' OR hotel_id = app_current_hotel_id()
);
DROP POLICY IF EXISTS rooms_insert ON "rooms";
CREATE POLICY rooms_insert ON "rooms" FOR INSERT WITH CHECK (
  app_current_user_role() = 'ADMIN' OR hotel_id = app_current_hotel_id()
);
DROP POLICY IF EXISTS rooms_update ON "rooms";
CREATE POLICY rooms_update ON "rooms" FOR UPDATE USING (
  app_current_user_role() = 'ADMIN' OR hotel_id = app_current_hotel_id()
) WITH CHECK (
  app_current_user_role() = 'ADMIN' OR hotel_id = app_current_hotel_id()
);

-- hotel_menu
ALTER TABLE "hotel_menu" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS hm_select ON "hotel_menu";
CREATE POLICY hm_select ON "hotel_menu" FOR SELECT USING (
  app_current_user_role() = 'ADMIN' OR hotel_id = app_current_hotel_id()
);
DROP POLICY IF EXISTS hm_insert ON "hotel_menu";
CREATE POLICY hm_insert ON "hotel_menu" FOR INSERT WITH CHECK (
  app_current_user_role() = 'ADMIN' OR hotel_id = app_current_hotel_id()
);
DROP POLICY IF EXISTS hm_update ON "hotel_menu";
CREATE POLICY hm_update ON "hotel_menu" FOR UPDATE USING (
  app_current_user_role() = 'ADMIN' OR hotel_id = app_current_hotel_id()
) WITH CHECK (
  app_current_user_role() = 'ADMIN' OR hotel_id = app_current_hotel_id()
);

-- SpaServices
ALTER TABLE "SpaServices" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS ss_select ON "SpaServices";
CREATE POLICY ss_select ON "SpaServices" FOR SELECT USING (
  app_current_user_role() = 'ADMIN' OR hotel_id = app_current_hotel_id()
);
DROP POLICY IF EXISTS ss_insert ON "SpaServices";
CREATE POLICY ss_insert ON "SpaServices" FOR INSERT WITH CHECK (
  app_current_user_role() = 'ADMIN' OR hotel_id = app_current_hotel_id()
);
DROP POLICY IF EXISTS ss_update ON "SpaServices";
CREATE POLICY ss_update ON "SpaServices" FOR UPDATE USING (
  app_current_user_role() = 'ADMIN' OR hotel_id = app_current_hotel_id()
) WITH CHECK (
  app_current_user_role() = 'ADMIN' OR hotel_id = app_current_hotel_id()
);

-- Employee
ALTER TABLE "Employee" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS emp_select ON "Employee";
CREATE POLICY emp_select ON "Employee" FOR SELECT USING (
  app_current_user_role() = 'ADMIN' OR hotel_id = app_current_hotel_id()
);
DROP POLICY IF EXISTS emp_insert ON "Employee";
CREATE POLICY emp_insert ON "Employee" FOR INSERT WITH CHECK (
  app_current_user_role() = 'ADMIN' OR hotel_id = app_current_hotel_id()
);
DROP POLICY IF EXISTS emp_update ON "Employee";
CREATE POLICY emp_update ON "Employee" FOR UPDATE USING (
  app_current_user_role() = 'ADMIN' OR hotel_id = app_current_hotel_id()
) WITH CHECK (
  app_current_user_role() = 'ADMIN' OR hotel_id = app_current_hotel_id()
);

COMMIT;


