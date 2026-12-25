CREATE TYPE "public"."academic_year" AS ENUM('Y1', 'Y2', 'Y3', 'Y4', 'PG');--> statement-breakpoint
CREATE TYPE "public"."actor_role" AS ENUM('student', 'admin', 'advisor');--> statement-breakpoint
CREATE TYPE "public"."alumni_status" AS ENUM('pending', 'approved', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."alumni_tag" AS ENUM('internships', 'ms_phd', 'consulting', 'core_bio_tech', 'startups', 'other');--> statement-breakpoint
CREATE TYPE "public"."audit_action" AS ENUM('create', 'update', 'soft_delete', 'restore', 'generate', 'publish', 'unpublish', 'export');--> statement-breakpoint
CREATE TYPE "public"."audit_entity" AS ENUM('festival', 'event', 'registration', 'team', 'result', 'volunteer', 'complaint', 'committee', 'alumni', 'export');--> statement-breakpoint
CREATE TYPE "public"."committee_role" AS ENUM('admin', 'advisor');--> statement-breakpoint
CREATE TYPE "public"."complaint_channel" AS ENUM('confidential', 'anonymous');--> statement-breakpoint
CREATE TYPE "public"."complaint_route" AS ENUM('core_admins', 'advisor_only');--> statement-breakpoint
CREATE TYPE "public"."complaint_status" AS ENUM('new', 'reviewing', 'resolved', 'dismissed');--> statement-breakpoint
CREATE TYPE "public"."complaint_target" AS ENUM('event_or_festival', 'volunteers_or_logistics', 'general', 'core_member');--> statement-breakpoint
CREATE TYPE "public"."event_category" AS ENUM('game', 'competition', 'puja', 'food', 'cultural', 'workshop', 'other');--> statement-breakpoint
CREATE TYPE "public"."manual_status" AS ENUM('cancelled', 'delayed', 'rescheduled');--> statement-breakpoint
CREATE TYPE "public"."payment_status" AS ENUM('not_required', 'awaiting_utr', 'pending_verification', 'verified', 'rejected', 'refund_pending', 'refunded');--> statement-breakpoint
CREATE TYPE "public"."programme" AS ENUM('ug', 'pg', 'unknown');--> statement-breakpoint
CREATE TYPE "public"."registration_mode" AS ENUM('none', 'external', 'individual', 'core_teams', 'self_teams');--> statement-breakpoint
CREATE TYPE "public"."registration_status" AS ENUM('active', 'withdrawn');--> statement-breakpoint
CREATE TYPE "public"."team_kind" AS ENUM('core', 'self');--> statement-breakpoint
CREATE TYPE "public"."term_kind" AS ENUM('odd', 'even');--> statement-breakpoint
CREATE TYPE "public"."volunteer_area" AS ENUM('decoration', 'food', 'games', 'registration_desk', 'any');--> statement-breakpoint
CREATE TYPE "public"."window_override" AS ENUM('auto', 'open', 'closed');--> statement-breakpoint
CREATE TYPE "public"."year_source" AS ENUM('parsed', 'manual');--> statement-breakpoint
CREATE TABLE "alumni_profiles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"batch" text NOT NULL,
	"org" text NOT NULL,
	"linkedin_url" text,
	"can_help_with" "alumni_tag"[] NOT NULL,
	"status" "alumni_status" DEFAULT 'pending' NOT NULL,
	"submitted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"consent_given_at" timestamp with time zone NOT NULL,
	"reviewed_at" timestamp with time zone,
	"reviewed_by_id" text,
	CONSTRAINT "alumni_has_tags" CHECK (cardinality("alumni_profiles"."can_help_with") >= 1),
	CONSTRAINT "alumni_linkedin_format" CHECK ("alumni_profiles"."linkedin_url" IS NULL OR "alumni_profiles"."linkedin_url" ~ '^https://([a-z]{2,3}[.])?linkedin[.]com/in/')
);
--> statement-breakpoint
CREATE TABLE "audit_head" (
	"id" smallint PRIMARY KEY DEFAULT 1 NOT NULL,
	"last_hash" text NOT NULL,
	"last_entry_id" bigint,
	CONSTRAINT "audit_head_singleton" CHECK ("audit_head"."id" = 1)
);
--> statement-breakpoint
CREATE TABLE "audit_log" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "audit_log_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	"actor_id" text NOT NULL,
	"actor_name" text NOT NULL,
	"actor_role" "actor_role" NOT NULL,
	"entity" "audit_entity" NOT NULL,
	"entity_id" text NOT NULL,
	"entity_label" text,
	"action" "audit_action" NOT NULL,
	"field" text,
	"old_value" text,
	"new_value" text,
	"prev_hash" text NOT NULL,
	"row_hash" text NOT NULL,
	CONSTRAINT "audit_value_len" CHECK (char_length(coalesce("audit_log"."old_value", '')) <= 200 AND char_length(coalesce("audit_log"."new_value", '')) <= 200)
);
--> statement-breakpoint
CREATE TABLE "committee_members" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_key" text NOT NULL,
	"role" "committee_role" NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"added_at" timestamp with time zone DEFAULT now() NOT NULL,
	"added_by_id" text,
	"added_by_name" text,
	CONSTRAINT "committee_email_key_is_lower" CHECK ("committee_members"."email_key" = lower("committee_members"."email_key"))
);
--> statement-breakpoint
CREATE TABLE "community_members" (
	"user_id" text PRIMARY KEY NOT NULL,
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL,
	"left_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "complaint_submitters" (
	"complaint_id" uuid PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "complaints" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"channel" "complaint_channel" NOT NULL,
	"target" "complaint_target" NOT NULL,
	"body" text NOT NULL,
	"status" "complaint_status" DEFAULT 'new' NOT NULL,
	"route" "complaint_route" NOT NULL,
	"created_date" date DEFAULT (timezone('Asia/Kolkata', now()))::date NOT NULL,
	"created_at" timestamp with time zone,
	"read_at" timestamp with time zone,
	"read_by_id" text,
	"read_by_name" text,
	"read_by_role" "actor_role",
	"case_code_hash" text,
	CONSTRAINT "complaints_body_len_backstop" CHECK (char_length("complaints"."body") BETWEEN 20 AND 9000),
	CONSTRAINT "complaints_core_member_routes_to_advisor" CHECK (("complaints"."target" = 'core_member') = ("complaints"."route" = 'advisor_only')),
	CONSTRAINT "complaints_timestamp_by_channel" CHECK (("complaints"."channel" = 'anonymous' AND "complaints"."created_at" IS NULL) OR ("complaints"."channel" = 'confidential' AND "complaints"."created_at" IS NOT NULL)),
	CONSTRAINT "complaints_read_pair" CHECK (("complaints"."read_at" IS NULL) = ("complaints"."read_by_id" IS NULL))
);
--> statement-breakpoint
CREATE TABLE "events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"festival_id" uuid NOT NULL,
	"title_en" text NOT NULL,
	"title_te" text,
	"description_en" text NOT NULL,
	"description_te" text,
	"category" "event_category" NOT NULL,
	"venue_en" text NOT NULL,
	"venue_te" text,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"rules_en" text,
	"rules_te" text,
	"eligibility_en" text,
	"eligibility_te" text,
	"manual_status" "manual_status",
	"status_note_en" text,
	"status_note_te" text,
	"override_starts_at" timestamp with time zone,
	"override_ends_at" timestamp with time zone,
	"registration_mode" "registration_mode" DEFAULT 'none' NOT NULL,
	"external_url" text,
	"reg_opens_at" timestamp with time zone,
	"reg_closes_at" timestamp with time zone,
	"reg_override" "window_override" DEFAULT 'auto' NOT NULL,
	"max_capacity" integer,
	"min_team_size" smallint,
	"max_team_size" smallint,
	"payment_amount_inr" integer,
	"payee_name" text,
	"payee_upi_id" text,
	"seat_hold_hours" integer DEFAULT 24 NOT NULL,
	"deleted_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by_id" text NOT NULL,
	"updated_by_name" text NOT NULL,
	"updated_by_role" "actor_role" NOT NULL,
	CONSTRAINT "events_dates_ok" CHECK ("events"."ends_at" > "events"."starts_at"),
	CONSTRAINT "events_override_times_ok" CHECK (("events"."override_starts_at" IS NULL) = ("events"."override_ends_at" IS NULL) AND ("events"."override_starts_at" IS NULL OR "events"."override_ends_at" > "events"."override_starts_at")),
	CONSTRAINT "events_external_needs_https_url" CHECK ("events"."registration_mode" <> 'external' OR COALESCE("events"."external_url" ~ '^https://', false)),
	CONSTRAINT "events_windowed_modes_need_window" CHECK ("events"."registration_mode" IN ('none', 'external') OR ("events"."reg_opens_at" IS NOT NULL AND "events"."reg_closes_at" IS NOT NULL AND "events"."reg_closes_at" > "events"."reg_opens_at")),
	CONSTRAINT "events_self_team_sizes_ok" CHECK ("events"."registration_mode" <> 'self_teams' OR ("events"."min_team_size" IS NOT NULL AND "events"."max_team_size" IS NOT NULL AND "events"."min_team_size" >= 1 AND "events"."max_team_size" >= "events"."min_team_size")),
	CONSTRAINT "events_capacity_positive" CHECK ("events"."max_capacity" IS NULL OR "events"."max_capacity" > 0),
	CONSTRAINT "events_payment_only_for_tracked_modes" CHECK ("events"."payment_amount_inr" IS NULL OR "events"."registration_mode" IN ('individual', 'core_teams', 'self_teams')),
	CONSTRAINT "events_payment_complete" CHECK ("events"."payment_amount_inr" IS NULL OR ("events"."payment_amount_inr" > 0 AND "events"."payee_upi_id" IS NOT NULL AND "events"."payee_name" IS NOT NULL AND "events"."seat_hold_hours" > 0)),
	CONSTRAINT "events_payee_upi_format" CHECK ("events"."payee_upi_id" IS NULL OR "events"."payee_upi_id" ~ '^[A-Za-z0-9._-]{2,64}@[A-Za-z0-9]{2,32}$')
);
--> statement-breakpoint
CREATE TABLE "festivals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"term_id" uuid NOT NULL,
	"name_en" text NOT NULL,
	"name_te" text,
	"tagline_en" text,
	"tagline_te" text,
	"description_en" text NOT NULL,
	"description_te" text,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"gallery_url" text,
	"volunteer_opens_at" timestamp with time zone NOT NULL,
	"volunteer_closes_at" timestamp with time zone NOT NULL,
	"volunteer_override" "window_override" DEFAULT 'auto' NOT NULL,
	"deleted_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by_id" text NOT NULL,
	"updated_by_name" text NOT NULL,
	"updated_by_role" "actor_role" NOT NULL,
	CONSTRAINT "festivals_dates_ok" CHECK ("festivals"."ends_at" >= "festivals"."starts_at"),
	CONSTRAINT "festivals_volunteer_window_ok" CHECK ("festivals"."volunteer_closes_at" > "festivals"."volunteer_opens_at"),
	CONSTRAINT "festivals_gallery_https" CHECK ("festivals"."gallery_url" IS NULL OR "festivals"."gallery_url" ~ '^https://')
);
--> statement-breakpoint
CREATE TABLE "registrations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"user_name" text NOT NULL,
	"user_email" text NOT NULL,
	"year" "academic_year" NOT NULL,
	"skill" smallint,
	"player_role" text,
	"team_id" uuid,
	"short_code" text NOT NULL,
	"status" "registration_status" DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"withdrawn_at" timestamp with time zone,
	"withdrawn_by_id" text,
	"withdrawn_by_name" text,
	"withdrawn_by_role" "actor_role",
	"payment_status" "payment_status" DEFAULT 'not_required' NOT NULL,
	"payment_amount_inr" integer,
	"payee_upi_id" text,
	"utr" text,
	"payment_submitted_at" timestamp with time zone,
	"payment_verified_at" timestamp with time zone,
	"payment_verified_by_id" text,
	"payment_verified_by_name" text,
	"payment_verified_by_role" "actor_role",
	"checked_in_at" timestamp with time zone,
	"checked_in_by_id" text,
	"checked_in_by_name" text,
	"checked_in_by_role" "actor_role",
	CONSTRAINT "registrations_utr_format" CHECK ("registrations"."utr" IS NULL OR "registrations"."utr" ~ '^[0-9]{12}$'),
	CONSTRAINT "registrations_skill_range" CHECK ("registrations"."skill" IS NULL OR "registrations"."skill" BETWEEN 1 AND 3),
	CONSTRAINT "registrations_payment_fields_complete" CHECK ("registrations"."payment_status" = 'not_required' OR ("registrations"."payment_amount_inr" IS NOT NULL AND "registrations"."payee_upi_id" IS NOT NULL)),
	CONSTRAINT "registrations_submitted_needs_utr" CHECK ("registrations"."payment_status" NOT IN ('pending_verification', 'verified') OR "registrations"."utr" IS NOT NULL),
	CONSTRAINT "registrations_withdrawn_pair" CHECK (("registrations"."status" = 'withdrawn') = ("registrations"."withdrawn_at" IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "result_placements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid NOT NULL,
	"rank" integer NOT NULL,
	"label" text NOT NULL,
	"score" text,
	CONSTRAINT "result_placements_rank_ok" CHECK ("result_placements"."rank" >= 1)
);
--> statement-breakpoint
CREATE TABLE "results" (
	"event_id" uuid PRIMARY KEY NOT NULL,
	"published" boolean DEFAULT false NOT NULL,
	"summary_en" text,
	"summary_te" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by_id" text NOT NULL,
	"updated_by_name" text NOT NULL,
	"updated_by_role" "actor_role" NOT NULL
);
--> statement-breakpoint
CREATE TABLE "student_profiles" (
	"user_id" text PRIMARY KEY NOT NULL,
	"roll_number" text,
	"admission_year" smallint,
	"programme" "programme" DEFAULT 'unknown' NOT NULL,
	"year_source" "year_source" DEFAULT 'parsed' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "student_profiles_admission_year_range" CHECK ("student_profiles"."admission_year" IS NULL OR "student_profiles"."admission_year" BETWEEN 2000 AND 2100)
);
--> statement-breakpoint
CREATE TABLE "team_members" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"team_id" uuid NOT NULL,
	"event_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"year" "academic_year" NOT NULL,
	"skill" smallint,
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL,
	"removed_at" timestamp with time zone,
	CONSTRAINT "team_members_skill_range" CHECK ("team_members"."skill" IS NULL OR "team_members"."skill" BETWEEN 1 AND 3)
);
--> statement-breakpoint
CREATE TABLE "team_sets" (
	"event_id" uuid PRIMARY KEY NOT NULL,
	"seed" bigint,
	"generated_at" timestamp with time zone,
	"generated_by_id" text,
	"generated_by_name" text,
	"published" boolean DEFAULT false NOT NULL,
	"published_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "teams" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid NOT NULL,
	"name" text NOT NULL,
	"name_key" text NOT NULL,
	"kind" "team_kind" NOT NULL,
	"captain_user_id" text,
	"join_code" text,
	"join_code_locked" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "teams_self_needs_captain_and_code" CHECK ("teams"."kind" = 'core' OR ("teams"."captain_user_id" IS NOT NULL AND "teams"."join_code" IS NOT NULL)),
	CONSTRAINT "teams_join_code_format" CHECK ("teams"."join_code" IS NULL OR "teams"."join_code" ~ '^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$')
);
--> statement-breakpoint
CREATE TABLE "terms" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"label" text NOT NULL,
	"academic_year" text NOT NULL,
	"kind" "term_kind" NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	CONSTRAINT "terms_dates_ok" CHECK ("terms"."ends_at" > "terms"."starts_at")
);
--> statement-breakpoint
CREATE TABLE "volunteer_signups" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"festival_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"user_name" text NOT NULL,
	"user_email" text NOT NULL,
	"area" "volunteer_area" DEFAULT 'any' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"withdrawn_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "account" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp,
	"refresh_token_expires_at" timestamp,
	"scope" text,
	"password" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "community_members" ADD CONSTRAINT "community_members_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "complaint_submitters" ADD CONSTRAINT "complaint_submitters_complaint_id_complaints_id_fk" FOREIGN KEY ("complaint_id") REFERENCES "public"."complaints"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "complaint_submitters" ADD CONSTRAINT "complaint_submitters_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_festival_id_festivals_id_fk" FOREIGN KEY ("festival_id") REFERENCES "public"."festivals"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "festivals" ADD CONSTRAINT "festivals_term_id_terms_id_fk" FOREIGN KEY ("term_id") REFERENCES "public"."terms"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registrations" ADD CONSTRAINT "registrations_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registrations" ADD CONSTRAINT "registrations_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registrations" ADD CONSTRAINT "registrations_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "result_placements" ADD CONSTRAINT "result_placements_event_id_results_event_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."results"("event_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "results" ADD CONSTRAINT "results_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_profiles" ADD CONSTRAINT "student_profiles_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_members" ADD CONSTRAINT "team_members_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_members" ADD CONSTRAINT "team_members_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_members" ADD CONSTRAINT "team_members_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_sets" ADD CONSTRAINT "team_sets_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "teams" ADD CONSTRAINT "teams_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "teams" ADD CONSTRAINT "teams_captain_user_id_user_id_fk" FOREIGN KEY ("captain_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "volunteer_signups" ADD CONSTRAINT "volunteer_signups_festival_id_festivals_id_fk" FOREIGN KEY ("festival_id") REFERENCES "public"."festivals"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "volunteer_signups" ADD CONSTRAINT "volunteer_signups_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "alumni_status_idx" ON "alumni_profiles" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "audit_row_hash_unique" ON "audit_log" USING btree ("row_hash");--> statement-breakpoint
CREATE INDEX "audit_entity_at_idx" ON "audit_log" USING btree ("entity","at");--> statement-breakpoint
CREATE INDEX "audit_at_idx" ON "audit_log" USING btree ("at");--> statement-breakpoint
CREATE UNIQUE INDEX "committee_email_key_unique" ON "committee_members" USING btree ("email_key");--> statement-breakpoint
CREATE INDEX "committee_role_active_idx" ON "committee_members" USING btree ("role","active");--> statement-breakpoint
CREATE INDEX "community_active_idx" ON "community_members" USING btree ("left_at");--> statement-breakpoint
CREATE INDEX "complaints_route_status_idx" ON "complaints" USING btree ("route","status");--> statement-breakpoint
CREATE INDEX "complaints_created_date_idx" ON "complaints" USING btree ("created_date");--> statement-breakpoint
CREATE UNIQUE INDEX "complaints_case_code_unique" ON "complaints" USING btree ("case_code_hash") WHERE "complaints"."case_code_hash" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "events_festival_idx" ON "events" USING btree ("festival_id");--> statement-breakpoint
CREATE INDEX "events_starts_idx" ON "events" USING btree ("starts_at");--> statement-breakpoint
CREATE UNIQUE INDEX "festivals_slug_unique" ON "festivals" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "festivals_term_idx" ON "festivals" USING btree ("term_id");--> statement-breakpoint
CREATE UNIQUE INDEX "registrations_one_active_per_user" ON "registrations" USING btree ("event_id","user_id") WHERE "registrations"."status" = 'active';--> statement-breakpoint
CREATE UNIQUE INDEX "registrations_utr_unique_per_payee" ON "registrations" USING btree ("payee_upi_id","utr") WHERE "registrations"."utr" IS NOT NULL AND "registrations"."payment_status" <> 'rejected';--> statement-breakpoint
CREATE UNIQUE INDEX "registrations_short_code_unique" ON "registrations" USING btree ("short_code");--> statement-breakpoint
CREATE INDEX "registrations_event_status_idx" ON "registrations" USING btree ("event_id","status");--> statement-breakpoint
CREATE INDEX "registrations_user_idx" ON "registrations" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "registrations_team_idx" ON "registrations" USING btree ("team_id");--> statement-breakpoint
CREATE INDEX "result_placements_event_idx" ON "result_placements" USING btree ("event_id");--> statement-breakpoint
CREATE INDEX "team_members_team_idx" ON "team_members" USING btree ("team_id");--> statement-breakpoint
CREATE UNIQUE INDEX "team_members_one_active_team_per_event" ON "team_members" USING btree ("event_id","user_id") WHERE "team_members"."removed_at" IS NULL;--> statement-breakpoint
CREATE INDEX "teams_event_idx" ON "teams" USING btree ("event_id");--> statement-breakpoint
CREATE UNIQUE INDEX "teams_name_unique_per_event" ON "teams" USING btree ("event_id","name_key");--> statement-breakpoint
CREATE UNIQUE INDEX "teams_join_code_unique_per_event" ON "teams" USING btree ("event_id","join_code") WHERE "teams"."join_code" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "terms_year_kind_unique" ON "terms" USING btree ("academic_year","kind");--> statement-breakpoint
CREATE UNIQUE INDEX "volunteer_one_active_per_festival" ON "volunteer_signups" USING btree ("festival_id","user_id") WHERE "volunteer_signups"."withdrawn_at" IS NULL;--> statement-breakpoint
CREATE INDEX "volunteer_festival_idx" ON "volunteer_signups" USING btree ("festival_id");--> statement-breakpoint
CREATE INDEX "account_userId_idx" ON "account" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "session_userId_idx" ON "session" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "verification_identifier_idx" ON "verification" USING btree ("identifier");