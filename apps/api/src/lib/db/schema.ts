import {
  boolean,
  date,
  decimal,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

// ── Enums ──

export const userRoleEnum = pgEnum("user_role", [
  "parent",
  "doctor",
  "midwife",
  "clinic_admin",
  "system_admin",
]);

export const subscriptionTierEnum = pgEnum("subscription_tier", ["free", "premium", "enterprise"]);

export const genderEnum = pgEnum("gender", ["male", "female"]);

export const childStatusEnum = pgEnum("child_status", ["active", "archived"]);

// ── Users ──

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  phone: varchar("phone", { length: 20 }).unique(),
  passwordHash: text("password_hash"),
  fullName: varchar("full_name", { length: 255 }).notNull(),
  role: userRoleEnum("role").notNull().default("parent"),
  avatarUrl: text("avatar_url"),
  emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
  phoneVerifiedAt: timestamp("phone_verified_at", { withTimezone: true }),
  languagePreference: varchar("language_preference", { length: 10 }).notNull().default("en"),
  countryCode: varchar("country_code", { length: 2 }).notNull().default("ID"),
  timezone: varchar("timezone", { length: 50 }).notNull().default("Asia/Jakarta"),
  notificationPreferences: jsonb("notification_preferences").default({}),
  subscriptionTier: subscriptionTierEnum("subscription_tier").notNull().default("free"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

// ── Refresh Tokens ──

export const refreshTokens = pgTable("refresh_tokens", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  tokenHash: varchar("token_hash", { length: 255 }).notNull().unique(),
  deviceInfo: jsonb("device_info").default({}),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
  revokedBy: varchar("revoked_by", { length: 50 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── Children ──

export const children = pgTable("children", {
  id: uuid("id").defaultRandom().primaryKey(),
  parentId: uuid("parent_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 255 }).notNull(),
  dateOfBirth: date("date_of_birth").notNull(),
  gender: genderEnum("gender").notNull(),
  photoUrl: text("photo_url"),
  birthWeightG: integer("birth_weight_g"),
  birthLengthCm: numeric("birth_length_cm", { precision: 5, scale: 2 }),
  birthBloodType: varchar("birth_blood_type", { length: 5 }),
  birthNotes: text("birth_notes"),
  countryCode: varchar("country_code", { length: 2 }).notNull().default("ID"),
  status: childStatusEnum("status").notNull().default("active"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── Growth Records ──

export const measurementTypeEnum = pgEnum("measurement_type", [
  "weight",
  "height",
  "head_circumference",
]);

export const statusColorEnum = pgEnum("status_color", ["green", "yellow", "red"]);

export const growthRecords = pgTable("growth_records", {
  id: uuid("id").defaultRandom().primaryKey(),
  childId: uuid("child_id")
    .notNull()
    .references(() => children.id, { onDelete: "cascade" }),
  type: measurementTypeEnum("type").notNull(),
  value: decimal("value", { precision: 8, scale: 3 }).notNull(),
  unit: varchar("unit", { length: 10 }).notNull(),
  measurementDate: date("measurement_date").notNull(),
  correctedAgeDays: integer("corrected_age_days").notNull(),
  correctedAgeMonths: integer("corrected_age_months").notNull(),
  zScore: decimal("z_score", { precision: 6, scale: 3 }),
  percentile: decimal("percentile", { precision: 6, scale: 3 }),
  statusColor: statusColorEnum("status_color"),
  notes: text("notes"),
  createdBy: uuid("created_by")
    .notNull()
    .references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── WHO Measurement Reference ──

export const measurementReference = pgTable("measurement_reference", {
  id: uuid("id").defaultRandom().primaryKey(),
  chartType: varchar("chart_type", { length: 10 }).notNull(),
  gender: genderEnum("gender").notNull(),
  ageMonths: integer("age_months").notNull(),
  L: decimal("L", { precision: 10, scale: 6 }).notNull(),
  M: decimal("M", { precision: 10, scale: 6 }).notNull(),
  S: decimal("S", { precision: 10, scale: 6 }).notNull(),
});

export const vaccineSchedules = pgTable("vaccine_schedules", {
  id: uuid("id").defaultRandom().primaryKey(),
  code: text("code").notNull().unique(),
  countryCode: text("country_code").notNull(),
  version: text("version").notNull(),
  vaccineName: text("vaccine_name").notNull(),
  doseNumber: integer("dose_number").notNull(),
  ageMonths: integer("age_months").notNull(),
  source: text("source").notNull(),
});
export const vaccinationRecords = pgTable(
  "vaccination_records",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    childId: uuid("child_id")
      .notNull()
      .references(() => children.id, { onDelete: "cascade" }),
    vaccineScheduleId: uuid("vaccine_schedule_id")
      .notNull()
      .references(() => vaccineSchedules.id),
    administeredDate: date("administered_date"),
    location: varchar("location", { length: 255 }),
    notes: text("notes"),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("vaccination_child_schedule_unique").on(t.childId, t.vaccineScheduleId)],
);

export const vaccinationAefiRecords = pgTable(
  "vaccination_aefi_records",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    vaccinationRecordId: uuid("vaccination_record_id")
      .notNull()
      .references(() => vaccinationRecords.id, { onDelete: "cascade" }),
    symptoms: jsonb("symptoms").$type<string[]>().notNull().default([]),
    temperatureCelsius: decimal("temperature_c", { precision: 4, scale: 1 }),
    severity: varchar("severity", { length: 20 }).notNull().default("mild"),
    onsetHours: integer("onset_hours"),
    careGiven: text("care_given"),
    notes: text("notes"),
    reportedAt: timestamp("reported_at", { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("vaccination_aefi_record_unique").on(t.vaccinationRecordId)],
);

// ── Developmental Milestones ──

export const developmentalMilestones = pgTable("developmental_milestones", {
  id: uuid("id").defaultRandom().primaryKey(),
  code: text("code").notNull().unique(),
  ageRange: text("age_range").notNull(),
  ageStartMonths: integer("age_start_months").notNull(),
  ageEndMonths: integer("age_end_months").notNull(),
  domain: text("domain").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  orderIndex: integer("order_index").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const childMilestoneRecords = pgTable(
  "child_milestone_records",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    childId: uuid("child_id")
      .notNull()
      .references(() => children.id, { onDelete: "cascade" }),
    milestoneId: uuid("milestone_id")
      .notNull()
      .references(() => developmentalMilestones.id, { onDelete: "cascade" }),
    achieved: boolean("achieved").notNull().default(false),
    achievedDate: date("achieved_date"),
    notes: text("notes"),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("child_milestone_record_unique").on(t.childId, t.milestoneId)],
);

// ── KPSP Developmental Screening ──

export const kpspQuestions = pgTable(
  "kpsp_questions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ageMonths: integer("age_months").notNull(),
    questionNumber: integer("question_number").notNull(),
    domain: text("domain").notNull(),
    questionText: text("question_text").notNull(),
    instructionText: text("instruction_text"),
  },
  (t) => [uniqueIndex("kpsp_question_age_num_unique").on(t.ageMonths, t.questionNumber)],
);

export const kpspScreenings = pgTable("kpsp_screenings", {
  id: uuid("id").defaultRandom().primaryKey(),
  childId: uuid("child_id")
    .notNull()
    .references(() => children.id, { onDelete: "cascade" }),
  ageMonths: integer("age_months").notNull(),
  screeningDate: date("screening_date").notNull(),
  answers: jsonb("answers").$type<boolean[]>().notNull(),
  yesCount: integer("yes_count").notNull(),
  totalQuestions: integer("total_questions").notNull(),
  interpretation: varchar("interpretation", { length: 20 }).notNull(),
  notes: text("notes"),
  createdBy: uuid("created_by")
    .notNull()
    .references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── Nutrition & MPASI Logs ──

export const nutritionLogs = pgTable("nutrition_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  childId: uuid("child_id")
    .notNull()
    .references(() => children.id, { onDelete: "cascade" }),
  logDate: date("log_date").notNull(),
  loggedAt: varchar("logged_at", { length: 5 }).notNull().default("08:00"),
  feedingType: varchar("feeding_type", { length: 20 }).notNull(),
  mealSlot: varchar("meal_slot", { length: 20 }),
  foodName: varchar("food_name", { length: 255 }),
  texture: varchar("texture", { length: 20 }),
  portion: varchar("portion", { length: 20 }),
  foodGroups: jsonb("food_groups").$type<string[]>().notNull().default([]),
  volumeMl: integer("volume_ml"),
  durationMinutes: integer("duration_minutes"),
  breastSide: varchar("breast_side", { length: 10 }),
  hasReaction: boolean("has_reaction").notNull().default(false),
  reactionNotes: varchar("reaction_notes", { length: 500 }),
  notes: text("notes"),
  createdBy: uuid("created_by")
    .notNull()
    .references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── Medical History ──

export const medicalRecords = pgTable("medical_records", {
  id: uuid("id").defaultRandom().primaryKey(),
  childId: uuid("child_id")
    .notNull()
    .references(() => children.id, { onDelete: "cascade" }),
  recordType: varchar("record_type", { length: 30 }).notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  recordDate: date("record_date").notNull(),
  endDate: date("end_date"),
  severity: varchar("severity", { length: 20 }).notNull().default("mild"),
  allergyStatus: varchar("allergy_status", { length: 20 }),
  symptoms: text("symptoms"),
  diagnosis: varchar("diagnosis", { length: 255 }),
  treatment: text("treatment"),
  doctorName: varchar("doctor_name", { length: 255 }),
  facilityName: varchar("facility_name", { length: 255 }),
  followUpDate: date("follow_up_date"),
  notes: text("notes"),
  createdBy: uuid("created_by")
    .notNull()
    .references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── Telegram Bindings ──

export const telegramBindings = pgTable("telegram_bindings", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  chatId: varchar("chat_id", { length: 64 }).unique(),
  username: varchar("username", { length: 64 }),
  connectToken: varchar("connect_token", { length: 64 }),
  connectTokenExpiresAt: timestamp("connect_token_expires_at", { withTimezone: true }),
  selectedChildId: uuid("selected_child_id").references(() => children.id, {
    onDelete: "set null",
  }),
  connectedAt: timestamp("connected_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── Notification Logs ──

export const notificationLogs = pgTable("notification_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  childId: uuid("child_id").references(() => children.id, { onDelete: "cascade" }),
  type: varchar("type", { length: 30 }).notNull(),
  dedupeKey: varchar("dedupe_key", { length: 255 }).unique(),
  message: text("message").notNull(),
  status: varchar("status", { length: 20 }).notNull().default("sent"),
  error: text("error"),
  sentAt: timestamp("sent_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── OAuth Accounts ──

export const oauthAccounts = pgTable(
  "oauth_accounts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    provider: varchar("provider", { length: 50 }).notNull(),
    providerAccountId: varchar("provider_account_id", { length: 255 }).notNull(),
    email: varchar("email", { length: 255 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    providerAccountUnique: uniqueIndex("oauth_accounts_provider_account_unique").on(
      table.provider,
      table.providerAccountId,
    ),
    userProviderUnique: uniqueIndex("oauth_accounts_user_provider_unique").on(
      table.userId,
      table.provider,
    ),
  }),
);

// ── Play & Learn ──

export const playActivities = pgTable("play_activities", {
  id: uuid("id").defaultRandom().primaryKey(),
  code: varchar("code", { length: 64 }).notNull().unique(),
  ageRange: varchar("age_range", { length: 16 }).notNull(),
  domain: varchar("domain", { length: 32 }).notNull(),
  titleId: varchar("title_id", { length: 200 }).notNull(),
  titleEn: varchar("title_en", { length: 200 }).notNull(),
  summaryId: text("summary_id").notNull(),
  summaryEn: text("summary_en").notNull(),
  stepsId: jsonb("steps_id").$type<string[]>().notNull().default([]),
  stepsEn: jsonb("steps_en").$type<string[]>().notNull().default([]),
  materialsId: varchar("materials_id", { length: 255 }).notNull(),
  materialsEn: varchar("materials_en", { length: 255 }).notNull(),
  whyItMattersId: text("why_it_matters_id").notNull(),
  whyItMattersEn: text("why_it_matters_en").notNull(),
  durationMinutes: integer("duration_minutes").notNull().default(10),
  milestoneCodes: jsonb("milestone_codes").$type<string[]>().notNull().default([]),
  skillTags: jsonb("skill_tags").$type<string[]>().notNull().default([]),
  mode: varchar("mode", { length: 20 }).notNull().default("offline"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const playLogs = pgTable("play_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  childId: uuid("child_id")
    .notNull()
    .references(() => children.id, { onDelete: "cascade" }),
  activityId: uuid("activity_id").references(() => playActivities.id, { onDelete: "set null" }),
  customTitle: varchar("custom_title", { length: 200 }).notNull(),
  domain: varchar("domain", { length: 32 }).notNull(),
  skillTag: varchar("skill_tag", { length: 32 }),
  patienceRating: smallint("patience_rating"),
  missionCode: varchar("mission_code", { length: 64 }),
  reaction: varchar("reaction", { length: 20 }).notNull(),
  notes: text("notes"),
  durationMinutes: integer("duration_minutes").notNull().default(10),
  playedAt: timestamp("played_at", { withTimezone: true }).notNull().defaultNow(),
  createdBy: uuid("created_by")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const stimulationCheckins = pgTable("stimulation_checkins", {
  id: uuid("id").defaultRandom().primaryKey(),
  childId: uuid("child_id")
    .notNull()
    .references(() => children.id, { onDelete: "cascade" }),
  parentId: uuid("parent_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  responses: jsonb("responses").$type<Array<{ questionCode: string; score: number }>>().notNull(),
  prioritySkills: jsonb("priority_skills").$type<string[]>().notNull().default([]),
  hasBiologicalFlag: boolean("has_biological_flag").notNull().default(false),
  hasOverstimulationFlag: boolean("has_overstimulation_flag").notNull().default(false),
  notes: text("notes"),
  checkedAt: date("checked_at").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const childPlayPreferences = pgTable("child_play_preferences", {
  childId: uuid("child_id")
    .primaryKey()
    .references(() => children.id, { onDelete: "cascade" }),
  dailyTelegramPlay: boolean("daily_telegram_play").notNull().default(false),
  screenTimeLimitMinutes: integer("screen_time_limit_minutes").notNull().default(10),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── Custom Family Play Bank (Fase 2 & 3) ──

export const customSoundItems = pgTable("custom_sound_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  category: varchar("category", { length: 32 }).notNull(),
  labelId: varchar("label_id", { length: 80 }).notNull(),
  labelEn: varchar("label_en", { length: 80 }).notNull(),
  soundCueId: varchar("sound_cue_id", { length: 160 }).notNull(),
  soundCueEn: varchar("sound_cue_en", { length: 160 }).notNull(),
  funFactId: text("fun_fact_id").notNull(),
  funFactEn: text("fun_fact_en").notNull(),
  imageUrl: text("image_url"),
  audioUrl: text("audio_url"),
  iconKey: varchar("icon_key", { length: 32 }).notNull().default("music"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const customStories = pgTable("custom_stories", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  ageLabelId: varchar("age_label_id", { length: 40 }).notNull().default("2–5 Tahun"),
  ageLabelEn: varchar("age_label_en", { length: 40 }).notNull().default("2–5 Years"),
  domain: varchar("domain", { length: 32 }).notNull().default("language"),
  titleId: varchar("title_id", { length: 160 }).notNull(),
  titleEn: varchar("title_en", { length: 160 }).notNull(),
  summaryId: text("summary_id").notNull(),
  summaryEn: text("summary_en").notNull(),
  pages: jsonb("pages").notNull(),
  discussionId: text("discussion_id").notNull(),
  discussionEn: text("discussion_en").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── AI Feature Access Approval (Super Admin Gate) ──

export const userAiAccess = pgTable(
  "user_ai_access",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    feature: varchar("feature", { length: 32 }).notNull(),
    status: varchar("status", { length: 20 }).notNull().default("none"),
    requestNote: text("request_note"),
    adminNote: text("admin_note"),
    requestedAt: timestamp("requested_at", { withTimezone: true }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    reviewedBy: uuid("reviewed_by").references(() => users.id, { onDelete: "set null" }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    userFeatureUnique: uniqueIndex("user_ai_access_user_feature_uidx").on(
      table.userId,
      table.feature,
    ),
  }),
);

// ── Family Member Sharing ──

export const familyMembers = pgTable(
  "family_members",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ownerUserId: uuid("owner_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    memberEmail: varchar("member_email", { length: 255 }).notNull(),
    memberUserId: uuid("member_user_id").references(() => users.id, { onDelete: "set null" }),
    relationLabel: varchar("relation_label", { length: 60 }),
    status: varchar("status", { length: 20 }).notNull().default("invited"),
    invitedAt: timestamp("invited_at", { withTimezone: true }).notNull().defaultNow(),
    joinedAt: timestamp("joined_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    memberEmailUnique: uniqueIndex("family_members_member_email_uidx").on(table.memberEmail),
  }),
);
