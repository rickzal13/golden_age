import {
  DOMAIN_LABELS,
  MEDICAL_TYPE_LABELS,
  type MedicalRecordType,
  calculateAgeMonths,
} from "@golden-age/shared";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { getDb } from "../../lib/db";
import { children, growthRecords, telegramBindings, users } from "../../lib/db/schema";
import { type ChatMessage, type ToolDefinition, chatCompletion } from "../../lib/llm";
import { getUserFeatureAccess } from "../ai-access/ai-access.service";
import { resolveFamilyOwnerIds } from "../family/family.service";
import type { CreateGrowthInput } from "../growth/growth.schema";
import { createGrowthRecord } from "../growth/growth.service";
import { createMedicalRecord, getMedicalHistoryOverview } from "../medical/medical.service";
import { getMilestonesOverview, updateMilestoneRecord } from "../milestones/milestones.service";
import { getNutritionOverview } from "../nutrition/nutrition.service";
import { getTelegramPlaySuggestion } from "../play/play.service";
import { listVaccinations, updateVaccination } from "../vaccinations/vaccinations.service";

const SYSTEM_PROMPT = [
  "Kamu adalah asisten AI untuk Golden Age, aplikasi pemantauan tumbuh kembang anak.",
  "Jawab pertanyaan pengguna HANYA berdasarkan data milik pengguna itu sendiri yang diambil lewat tool yang tersedia.",
  "Jangan mengarang data. Jika data tidak tersedia atau tool tidak bisa menjawab, katakan dengan jujur.",
  "Jawab dengan Bahasa Indonesia yang ramah, ringkas, dan jelas.",
  "Sebut nama anak yang dimaksud saat menjawab.",
].join(" ");

const TOOL_DEFS: ToolDefinition[] = [
  {
    type: "function",
    function: {
      name: "listChildren",
      description: "Daftar semua anak milik pengguna beserta usia dan jenis kelamin.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "getChildSummary",
      description:
        "Ringkasan tumbuh kembang seorang anak: berat/tinggi terakhir, status imunisasi, dan progres milestone.",
      parameters: {
        type: "object",
        properties: { childName: { type: "string", description: "Nama anak" } },
        required: ["childName"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "getGrowthHistory",
      description:
        "Riwayat pengukuran pertumbuhan (berat, tinggi, atau lingkar kepala) seorang anak.",
      parameters: {
        type: "object",
        properties: {
          childName: { type: "string", description: "Nama anak" },
          type: {
            type: "string",
            enum: ["weight", "height", "head_circumference"],
            description: "Jenis pengukuran",
          },
        },
        required: ["childName", "type"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "getVaccinationStatus",
      description: "Status imunisasi seorang anak: dosis yang sudah, belum, atau terlambat.",
      parameters: {
        type: "object",
        properties: { childName: { type: "string", description: "Nama anak" } },
        required: ["childName"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "getMilestoneStatus",
      description: "Progres milestone perkembangan seorang anak per domain.",
      parameters: {
        type: "object",
        properties: { childName: { type: "string", description: "Nama anak" } },
        required: ["childName"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "getNutritionLogs",
      description: "Catatan nutrisi/makan seorang anak pada hari ini.",
      parameters: {
        type: "object",
        properties: { childName: { type: "string", description: "Nama anak" } },
        required: ["childName"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "getMedicalHistory",
      description: "Riwayat medis seorang anak: kunjungan, diagnosis, alergi, dan kontrol ulang.",
      parameters: {
        type: "object",
        properties: { childName: { type: "string", description: "Nama anak" } },
        required: ["childName"],
      },
    },
  },
];

export function todayJakarta(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

async function listOwnedChildren(userId: string) {
  const ownerIds = await resolveFamilyOwnerIds(userId);
  return getDb()
    .select()
    .from(children)
    .where(and(inArray(children.parentId, ownerIds), eq(children.status, "active")))
    .orderBy(children.createdAt);
}

async function resolveChild(userId: string, name: string) {
  const kids = await listOwnedChildren(userId);
  const normalized = name.trim().toLowerCase();
  if (!normalized) return null;
  return (
    kids.find((k) => k.name.toLowerCase() === normalized) ??
    kids.find((k) => k.name.toLowerCase().includes(normalized)) ??
    null
  );
}

function ageMonthsOf(dateOfBirth: string): number {
  return calculateAgeMonths(new Date(dateOfBirth));
}

async function listChildrenTool(userId: string): Promise<string> {
  const kids = await listOwnedChildren(userId);
  if (!kids.length) return JSON.stringify({ children: [], note: "Belum ada anak terdaftar." });
  return JSON.stringify({
    children: kids.map((k) => ({
      name: k.name,
      ageMonths: ageMonthsOf(k.dateOfBirth),
      gender: k.gender,
    })),
  });
}

async function growthHistoryTool(userId: string, childName: string, type: string): Promise<string> {
  const child = await resolveChild(userId, childName);
  if (!child) return JSON.stringify({ error: `Anak "${childName}" tidak ditemukan.` });

  const records = await getDb()
    .select({
      value: growthRecords.value,
      measurementDate: growthRecords.measurementDate,
      statusColor: growthRecords.statusColor,
      percentile: growthRecords.percentile,
    })
    .from(growthRecords)
    .where(and(eq(growthRecords.childId, child.id), eq(growthRecords.type, type)))
    .orderBy(desc(growthRecords.measurementDate))
    .limit(10);

  return JSON.stringify({
    child: child.name,
    type,
    records: records.map((r) => ({
      date: r.measurementDate,
      value: Number(r.value),
      percentile: r.percentile ? Number(r.percentile) : null,
      statusColor: r.statusColor,
    })),
  });
}

async function vaccinationTool(userId: string, childName: string): Promise<string> {
  const child = await resolveChild(userId, childName);
  if (!child) return JSON.stringify({ error: `Anak "${childName}" tidak ditemukan.` });

  const overview = await listVaccinations(child.id, userId);
  const pending = overview.doses.filter((d) => d.status === "pending");
  const overdue = pending.filter((d) => d.overdue);

  return JSON.stringify({
    child: child.name,
    available: overview.available,
    progress: overview.summary,
    overdue: overdue.map(
      (d) => `${d.vaccineName} dosis ${d.doseNumber} (jatuh tempo ${d.dueDate})`,
    ),
    upcoming: pending
      .filter((d) => !d.overdue)
      .slice(0, 5)
      .map((d) => `${d.vaccineName} dosis ${d.doseNumber} (${d.dueDate})`),
  });
}

async function milestoneTool(userId: string, childName: string): Promise<string> {
  const child = await resolveChild(userId, childName);
  if (!child) return JSON.stringify({ error: `Anak "${childName}" tidak ditemukan.` });

  const overview = await getMilestonesOverview(child.id, userId);
  return JSON.stringify({
    child: child.name,
    ageMonths: overview.childAgeMonths,
    overall: overview.summary,
    currentAgeRange: overview.currentAgeRange,
  });
}

async function nutritionTool(userId: string, childName: string): Promise<string> {
  const child = await resolveChild(userId, childName);
  if (!child) return JSON.stringify({ error: `Anak "${childName}" tidak ditemukan.` });

  const overview = await getNutritionOverview(child.id, userId);
  return JSON.stringify({
    child: child.name,
    date: overview.selectedDate,
    dailySummary: overview.dailySummary,
    logs: overview.logs.map((l) => ({
      loggedAt: l.loggedAt,
      feedingType: l.feedingType,
      foodName: l.foodName,
      volumeMl: l.volumeMl,
      hasReaction: l.hasReaction,
    })),
  });
}

async function medicalTool(userId: string, childName: string): Promise<string> {
  const child = await resolveChild(userId, childName);
  if (!child) return JSON.stringify({ error: `Anak "${childName}" tidak ditemukan.` });

  const overview = await getMedicalHistoryOverview(child.id, userId);
  return JSON.stringify({
    child: child.name,
    summary: overview.summary,
    activeAllergies: overview.activeAllergies.map((a) => a.title),
    records: overview.records.slice(0, 10).map((r) => ({
      type: r.recordType,
      title: r.title,
      date: r.recordDate,
      followUpDate: r.followUpDate,
      diagnosis: r.diagnosis,
    })),
  });
}

async function summaryTool(userId: string, childName: string): Promise<string> {
  const child = await resolveChild(userId, childName);
  if (!child) return JSON.stringify({ error: `Anak "${childName}" tidak ditemukan.` });

  const [vaccination, milestone] = await Promise.all([
    listVaccinations(child.id, userId),
    getMilestonesOverview(child.id, userId),
  ]);

  const latestGrowth = await getDb()
    .select({
      type: growthRecords.type,
      value: growthRecords.value,
      measurementDate: growthRecords.measurementDate,
    })
    .from(growthRecords)
    .where(eq(growthRecords.childId, child.id))
    .orderBy(asc(growthRecords.measurementDate));

  const latestByType = new Map<string, { value: number; date: string }>();
  for (const r of latestGrowth) {
    latestByType.set(r.type, { value: Number(r.value), date: r.measurementDate });
  }

  return JSON.stringify({
    child: child.name,
    ageMonths: ageMonthsOf(child.dateOfBirth),
    growth: Object.fromEntries(latestByType.entries()),
    vaccination: vaccination.summary,
    milestone: {
      totalAchieved: milestone.summary.totalAchieved,
      totalMilestones: milestone.summary.totalMilestones,
      overallPercentage: milestone.summary.overallPercentage,
    },
  });
}

async function executeTool(
  name: string,
  args: Record<string, unknown>,
  userId: string,
): Promise<string> {
  const childName = typeof args.childName === "string" ? args.childName : "";
  const type = typeof args.type === "string" ? args.type : "weight";

  switch (name) {
    case "listChildren":
      return listChildrenTool(userId);
    case "getChildSummary":
      return summaryTool(userId, childName);
    case "getGrowthHistory":
      return growthHistoryTool(userId, childName, type);
    case "getVaccinationStatus":
      return vaccinationTool(userId, childName);
    case "getMilestoneStatus":
      return milestoneTool(userId, childName);
    case "getNutritionLogs":
      return nutritionTool(userId, childName);
    case "getMedicalHistory":
      return medicalTool(userId, childName);
    default:
      return JSON.stringify({ error: `Tool tidak dikenal: ${name}` });
  }
}

async function answerQuestion(userId: string, question: string): Promise<string> {
  const messages: ChatMessage[] = [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user", content: question },
  ];

  for (let i = 0; i < 5; i++) {
    const result = await chatCompletion(messages, TOOL_DEFS);

    if (!result.toolCalls.length) {
      return result.content || "Maaf, saya tidak bisa menjawab pertanyaan itu.";
    }

    messages.push({
      role: "assistant",
      content: result.content,
      tool_calls: result.toolCalls,
    });

    for (const call of result.toolCalls) {
      let args: Record<string, unknown> = {};
      try {
        args = JSON.parse(call.function.arguments || "{}") as Record<string, unknown>;
      } catch {
        args = {};
      }

      let toolResult: string;
      try {
        toolResult = await executeTool(call.function.name, args, userId);
      } catch (err) {
        toolResult = JSON.stringify({
          error: err instanceof Error ? err.message : "Tool execution failed",
        });
      }

      messages.push({ role: "tool", tool_call_id: call.id, content: toolResult });
    }
  }

  return "Maaf, sepertinya ada masalah saat memproses pertanyaan kamu.";
}

async function getSelectedChild(userId: string, chatId: string) {
  const db = getDb();
  const [binding] = await db
    .select({ selectedChildId: telegramBindings.selectedChildId })
    .from(telegramBindings)
    .where(and(eq(telegramBindings.userId, userId), eq(telegramBindings.chatId, chatId)))
    .limit(1);

  if (binding?.selectedChildId) {
    const ownerIds = await resolveFamilyOwnerIds(userId);
    const [child] = await db
      .select()
      .from(children)
      .where(
        and(
          eq(children.id, binding.selectedChildId),
          inArray(children.parentId, ownerIds),
          eq(children.status, "active"),
        ),
      )
      .limit(1);
    if (child) return child;
  }

  const kids = await listOwnedChildren(userId);
  return kids.length === 1 ? kids[0] : null;
}

const GROWTH_LABELS: Record<string, string> = {
  weight: "Weight",
  height: "Height",
  head_circumference: "Head circumference",
};

async function selectChild(userId: string, chatId: string, name: string): Promise<string> {
  const child = await resolveChild(userId, name);
  if (!child) {
    return "Child not found. Make sure the name matches, or type /help for help.";
  }
  await getDb()
    .update(telegramBindings)
    .set({ selectedChildId: child.id, updatedAt: new Date() })
    .where(and(eq(telegramBindings.userId, userId), eq(telegramBindings.chatId, chatId)));
  return `Active child now: ${child.name}.`;
}

async function logGrowth(
  userId: string,
  chatId: string,
  type: CreateGrowthInput["type"],
  rawValue: string,
  unit: string,
): Promise<string> {
  const value = Number(rawValue.replace(",", "."));
  if (!Number.isFinite(value) || value <= 0) {
    return "Invalid number format. Example: /weight 8.2";
  }
  const child = await getSelectedChild(userId, chatId);
  if (!child) {
    return "Select a child first with /child <name>. If you have more than one child, specify the name.";
  }

  await createGrowthRecord(userId, {
    childId: child.id,
    type,
    value,
    unit,
    measurementDate: todayJakarta(),
    notes: null,
  });

  return `${GROWTH_LABELS[type] ?? type} for ${child.name} recorded: ${value} ${unit} (${todayJakarta()}).`;
}

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : "Something went wrong, please try again.";
}

function isCalendarDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

async function vaccineCommand(userId: string, chatId: string, arg: string): Promise<string> {
  const child = await getSelectedChild(userId, chatId);
  if (!child) return "Select a child first with /child <name>.";

  const overview = await listVaccinations(child.id, userId);
  const pending = overview.doses.filter((d) => d.status === "pending");

  if (arg) {
    const parts = arg.split(/\s+/);
    const index = Number.parseInt(parts[0] ?? "", 10);
    if (!Number.isInteger(index) || index < 1 || index > pending.length) {
      return `Invalid number. Use /vaccine to see the list (1-${pending.length}).`;
    }
    const dose = pending[index - 1];
    const date = parts[1] ?? todayJakarta();
    if (!isCalendarDate(date)) {
      return "Invalid date format. Use YYYY-MM-DD, example: /vaccine 2 2026-12-20";
    }
    try {
      await updateVaccination(child.id, dose.id, userId, {
        administeredDate: date,
        location: null,
        notes: null,
      });
    } catch (err) {
      return errorMessage(err);
    }
    return `${dose.vaccineName} dose ${dose.doseNumber} recorded as administered on ${date}.`;
  }

  const lines = [
    `Vaccinations for ${child.name}: ${overview.summary.completed}/${overview.summary.total} done (${overview.summary.progressPercent}%).`,
  ];
  if (!pending.length) {
    lines.push("All doses are complete. Great!");
  } else {
    lines.push("Pending doses:");
    for (let i = 0; i < pending.length; i++) {
      const d = pending[i];
      const mark = d.overdue ? "OVERDUE" : `due ${d.dueDate}`;
      lines.push(`${i + 1}. ${d.vaccineName} dose ${d.doseNumber} — ${mark}`);
    }
    lines.push("", "To mark as given: /vaccine <number> [date]");
  }
  return lines.join("\n");
}

async function milestoneCommand(userId: string, chatId: string, arg: string): Promise<string> {
  const child = await getSelectedChild(userId, chatId);
  if (!child) return "Select a child first with /child <name>.";

  const overview = await getMilestonesOverview(child.id, userId);
  const currentGroup = overview.ageGroups.find((g) => g.ageRange === overview.currentAgeRange);
  const pending = (currentGroup?.milestones ?? []).filter((m) => !m.achieved);

  if (arg) {
    const parts = arg.split(/\s+/);
    const index = Number.parseInt(parts[0] ?? "", 10);
    if (!Number.isInteger(index) || index < 1 || index > pending.length) {
      return `Invalid number. Use /milestone to see the list (1-${pending.length}).`;
    }
    const milestone = pending[index - 1];
    const date = parts[1] ?? todayJakarta();
    if (!isCalendarDate(date)) {
      return "Invalid date format. Use YYYY-MM-DD, example: /milestone 2 2026-12-18";
    }
    try {
      await updateMilestoneRecord(child.id, milestone.id, userId, {
        achieved: true,
        achievedDate: date,
        notes: null,
      });
    } catch (err) {
      return errorMessage(err);
    }
    return `Milestone "${milestone.title}" recorded as achieved (${date}).`;
  }

  const lines = [
    `Milestones for ${child.name} — age ${overview.childAgeMonths} months (${currentGroup?.label ?? ""}):`,
  ];
  if (!pending.length) {
    lines.push("All milestones in this range are achieved. Great!");
  } else {
    for (let i = 0; i < pending.length; i++) {
      const m = pending[i];
      lines.push(`${i + 1}. ${m.title} (${DOMAIN_LABELS[m.domain]})`);
    }
    lines.push("", "To mark as achieved: /milestone <number> [date]");
  }
  return lines.join("\n");
}

const MEDICAL_TYPE_ALIASES: Record<string, MedicalRecordType> = {
  sick: "illness",
  illness: "illness",
  doctor: "doctor_visit",
  visit: "doctor_visit",
  doctor_visit: "doctor_visit",
  medicine: "medication",
  medication: "medication",
  allergy: "allergy",
  hospital: "hospitalization",
  hospitalization: "hospitalization",
};

async function medicalCommand(userId: string, chatId: string, arg: string): Promise<string> {
  const child = await getSelectedChild(userId, chatId);
  if (!child) return "Select a child first with /child <name>.";

  const parts = arg.split(/\s+/);
  const typeKey = (parts[0] ?? "").toLowerCase();

  if (!typeKey) {
    return [
      "Format: /medical <type> <title> [date]",
      "",
      "Types:",
      "• sick — Illness / complaint",
      "• doctor — Doctor visit",
      "• medicine — Medication / prescription",
      "• allergy — Medical allergy",
      "• hospital — Hospitalization / ER",
      "",
      "Example: /medical doctor Routine checkup 2026-12-18",
    ].join("\n");
  }

  const recordType = MEDICAL_TYPE_ALIASES[typeKey];
  if (!recordType) {
    return `Type "${typeKey}" is not recognized. Type /medical for the list of types.`;
  }

  const rest = parts.slice(1);
  let date = todayJakarta();
  if (rest.length && isCalendarDate(rest[rest.length - 1] ?? "")) {
    date = rest.pop() as string;
  }
  const title = rest.join(" ").trim();
  if (!title) {
    return "A title is required. Example: /medical doctor Routine checkup";
  }

  try {
    await createMedicalRecord(child.id, userId, {
      recordType,
      title,
      recordDate: date,
      severity: "mild",
    });
  } catch (err) {
    return errorMessage(err);
  }

  return `Medical record "${title}" (${MEDICAL_TYPE_LABELS[recordType]}) recorded on ${date}.`;
}

const STATUS_COLOR_LABELS: Record<string, string> = {
  green: "Healthy",
  yellow: "Needs attention",
  red: "Below range",
};

const STATUS_UNITS: Record<string, string> = {
  weight: "kg",
  height: "cm",
  head_circumference: "cm",
};

async function statusCommand(userId: string, chatId: string): Promise<string> {
  const child = await getSelectedChild(userId, chatId);
  if (!child) return "Select a child first with /child <name>.";

  const [milestone, latestGrowth] = await Promise.all([
    getMilestonesOverview(child.id, userId),
    getDb()
      .select({
        type: growthRecords.type,
        value: growthRecords.value,
        measurementDate: growthRecords.measurementDate,
        statusColor: growthRecords.statusColor,
      })
      .from(growthRecords)
      .where(eq(growthRecords.childId, child.id))
      .orderBy(asc(growthRecords.measurementDate)),
  ]);

  const latestByType = new Map<
    string,
    { value: number; date: string; statusColor: string | null }
  >();
  for (const r of latestGrowth) {
    latestByType.set(r.type, {
      value: Number(r.value),
      date: r.measurementDate,
      statusColor: r.statusColor,
    });
  }

  const lines = [`Status for ${child.name}:`, ""];

  lines.push("Growth:");
  const growthTypes = ["weight", "height", "head_circumference"] as const;
  let hasGrowth = false;
  for (const type of growthTypes) {
    const latest = latestByType.get(type);
    if (!latest) continue;
    hasGrowth = true;
    const unit = STATUS_UNITS[type] ?? "";
    const status = latest.statusColor ? STATUS_COLOR_LABELS[latest.statusColor] : null;
    lines.push(
      `• ${GROWTH_LABELS[type]}: ${latest.value} ${unit} (${latest.date})${status ? ` — ${status}` : ""}`,
    );
  }
  if (!hasGrowth) lines.push("No records yet.");

  lines.push("");

  lines.push(
    `Milestones: ${milestone.summary.totalAchieved}/${milestone.summary.totalMilestones} achieved (${milestone.summary.overallPercentage}%) — age ${milestone.childAgeMonths} months`,
  );

  const currentGroup = milestone.ageGroups.find((g) => g.ageRange === milestone.currentAgeRange);
  if (currentGroup?.milestones.length) {
    lines.push("");
    lines.push(
      `Milestones this period (${currentGroup.minMonths}-${currentGroup.maxMonths} months):`,
    );
    const sorted = [...currentGroup.milestones].sort((a, b) => a.orderIndex - b.orderIndex);
    for (const m of sorted) {
      lines.push(`${m.achieved ? "✅" : "⬜"} ${m.title}`);
    }
  }

  return lines.join("\n");
}

const HELP_TEXT = [
  "Available commands:",
  "/child <name> — select a child",
  "/status — show latest growth & milestones",
  "/weight 8.2 — record weight (kg)",
  "/height 75 — record height (cm)",
  "/head 45 — record head circumference (cm)",
  "/vaccine — vaccination status & mark as given",
  "/milestone — view & mark milestones achieved",
  "/play — get a 10-minute daily play idea for your child",
  "/medical doctor Routine checkup — record medical history",
  "/help — show this message",
  "",
  'You can also ask questions freely, e.g. "What is Aisyah\'s latest weight?"',
].join("\n");

async function handleCommand(userId: string, chatId: string, text: string): Promise<string> {
  const trimmed = text.trim();
  const spaceIndex = trimmed.indexOf(" ");
  const cmd = (spaceIndex === -1 ? trimmed : trimmed.slice(0, spaceIndex)).toLowerCase();
  const arg = spaceIndex === -1 ? "" : trimmed.slice(spaceIndex + 1).trim();

  switch (cmd) {
    case "/child":
      return selectChild(userId, chatId, arg);
    case "/status":
      return statusCommand(userId, chatId);
    case "/weight":
      return logGrowth(userId, chatId, "weight", arg, "kg");
    case "/height":
      return logGrowth(userId, chatId, "height", arg, "cm");
    case "/head":
      return logGrowth(userId, chatId, "head_circumference", arg, "cm");
    case "/vaccine":
      return vaccineCommand(userId, chatId, arg);
    case "/milestone":
      return milestoneCommand(userId, chatId, arg);
    case "/play": {
      const child = await getSelectedChild(userId, chatId);
      if (!child) return "Select a child first with /child <name>.";
      return getTelegramPlaySuggestion(child.id, userId);
    }
    case "/medical":
      return medicalCommand(userId, chatId, arg);
    case "/help":
      return HELP_TEXT;
    default:
      return "Command not recognized. Type /help for the list of commands.";
  }
}

export async function getUserIdByChatId(chatId: string): Promise<string | null> {
  const [binding] = await getDb()
    .select({ userId: telegramBindings.userId })
    .from(telegramBindings)
    .where(eq(telegramBindings.chatId, chatId))
    .limit(1);
  return binding?.userId ?? null;
}

export async function handleIncomingMessage(chatId: string, text: string): Promise<string> {
  const userId = await getUserIdByChatId(chatId);
  if (!userId) {
    return "Your account is not connected yet. Connect it via the web app under Settings → Notifications.";
  }

  const trimmed = text.trim();
  if (trimmed.startsWith("/")) {
    return handleCommand(userId, chatId, trimmed);
  }

  const [userRow] = await getDb()
    .select({ email: users.email })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!userRow) {
    return "Account not found. Please reconnect your Telegram account in the web app.";
  }

  const access = await getUserFeatureAccess(userId, userRow.email, "telegram_ai");
  if (!access.allowed) {
    return access.status === "pending"
      ? "Fitur Asisten AI Telegram Anda sedang menunggu persetujuan Super Admin. Sementara itu, perintah seperti /status, /weight, /height, /vaccine, /milestone, dan /play tetap bisa digunakan."
      : "Fitur Asisten AI Telegram memerlukan persetujuan Super Admin. Silakan ajukan akses di aplikasi web menu Profile → Akses Fitur AI. Perintah slash seperti /status, /weight, /height, /vaccine, /milestone, dan /play tetap aktif.";
  }

  return answerQuestion(userId, trimmed);
}
