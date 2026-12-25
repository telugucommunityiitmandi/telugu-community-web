-- custom-migrations.sql
-- Generate an empty migration with:  npx drizzle-kit generate --custom --name=hardening
-- then paste everything below into the generated .sql file.
-- Keep the `--> statement-breakpoint` lines: drizzle's migrator splits statements on them.
-- Apply with `npm run db:migrate` against the DIRECT (non-pooled) URL, never at build time.

-- 1) audit_log is append-only (no UPDATE / DELETE / TRUNCATE, even for the app role).
--    Tamper-EVIDENT, not tamper-proof: a database owner can still drop these triggers,
--    which is why every row is also hash-chained (prev_hash -> row_hash).
CREATE OR REPLACE FUNCTION audit_log_block_mutation() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'audit_log is append-only';
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER audit_log_no_update_delete
BEFORE UPDATE OR DELETE ON audit_log
FOR EACH ROW EXECUTE FUNCTION audit_log_block_mutation();
--> statement-breakpoint
CREATE TRIGGER audit_log_no_truncate
BEFORE TRUNCATE ON audit_log
FOR EACH STATEMENT EXECUTE FUNCTION audit_log_block_mutation();
--> statement-breakpoint

-- 2) The hash-chain head starts as 64 zeros.
INSERT INTO audit_head (id, last_hash) VALUES (1, repeat('0', 64)) ON CONFLICT (id) DO NOTHING;
--> statement-breakpoint

-- 3) Complaints are never deletable and their text/channel/target never change.
CREATE OR REPLACE FUNCTION complaints_block_delete() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'complaints can never be deleted';
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER complaints_no_delete
BEFORE DELETE ON complaints
FOR EACH ROW EXECUTE FUNCTION complaints_block_delete();
--> statement-breakpoint
CREATE TRIGGER complaint_submitters_no_delete
BEFORE DELETE ON complaint_submitters
FOR EACH ROW EXECUTE FUNCTION complaints_block_delete();
--> statement-breakpoint
CREATE OR REPLACE FUNCTION complaints_block_content_change() RETURNS trigger AS $$
BEGIN
  IF NEW.body IS DISTINCT FROM OLD.body
     OR NEW.channel IS DISTINCT FROM OLD.channel
     OR NEW.target IS DISTINCT FROM OLD.target
     OR NEW.created_date IS DISTINCT FROM OLD.created_date
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'complaint content is immutable';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER complaints_content_immutable
BEFORE UPDATE ON complaints
FOR EACH ROW EXECUTE FUNCTION complaints_block_content_change();
--> statement-breakpoint

-- 4) Defence in depth for login: even if an app-level hook is bypassed, only the two
--    institute domains can exist in Better Auth's "user" table.
--    Adjust the pattern if your observed domains differ (see SETUP-CHECKLIST.md, Day-1 test).
ALTER TABLE "user"
  ADD CONSTRAINT user_email_institute_domain
  CHECK (lower(email) ~ '@(students[.])?iitmandi[.]ac[.]in$');
