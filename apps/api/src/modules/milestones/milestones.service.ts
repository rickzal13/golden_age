import {
  AGE_RANGE_DETAILS,
  type AgeRangeKey,
  type ChildMilestoneItem,
  DOMAIN_LABELS,
  type DomainProgress,
  type MilestoneDomain,
  type MilestonesOverview,
  type UpdateMilestoneInput,
  ageRangeKeys,
  calculateAgeMonths,
  getAgeRangeForMonths,
  milestoneDomains,
} from "@golden-age/shared";
import { and, asc, eq } from "drizzle-orm";
import { getDb } from "../../lib/db";
import { childMilestoneRecords, developmentalMilestones } from "../../lib/db/schema";
import { NotFoundError } from "../../lib/errors";
import { getChild } from "../children/children.service";

export async function getMilestonesOverview(
  childId: string,
  parentId: string,
): Promise<MilestonesOverview> {
  const child = await getChild(childId, parentId);
  const childAgeMonths = calculateAgeMonths(new Date(child.dateOfBirth));
  const currentAgeRange = getAgeRangeForMonths(childAgeMonths);

  const db = getDb();
  const rows = await db
    .select({
      milestone: developmentalMilestones,
      record: childMilestoneRecords,
    })
    .from(developmentalMilestones)
    .leftJoin(
      childMilestoneRecords,
      and(
        eq(childMilestoneRecords.milestoneId, developmentalMilestones.id),
        eq(childMilestoneRecords.childId, childId),
      ),
    )
    .orderBy(asc(developmentalMilestones.ageStartMonths), asc(developmentalMilestones.orderIndex));

  const allItems: ChildMilestoneItem[] = rows.map(({ milestone: m, record: r }) => ({
    id: m.id,
    code: m.code,
    ageRange: m.ageRange as AgeRangeKey,
    ageStartMonths: m.ageStartMonths,
    ageEndMonths: m.ageEndMonths,
    domain: m.domain as MilestoneDomain,
    title: m.title,
    description: m.description,
    orderIndex: m.orderIndex,
    achieved: r?.achieved ?? false,
    achievedDate: r?.achievedDate ?? null,
    notes: r?.notes ?? null,
  }));

  // Group by age ranges
  const ageGroups = ageRangeKeys.map((key) => {
    const details = AGE_RANGE_DETAILS[key];
    const groupItems = allItems.filter((item) => item.ageRange === key);
    const achievedCount = groupItems.filter((item) => item.achieved).length;
    const totalCount = groupItems.length;
    const percentage = totalCount > 0 ? Math.round((achievedCount / totalCount) * 100) : 0;

    return {
      ageRange: key,
      label: details.label,
      minMonths: details.minMonths,
      maxMonths: details.maxMonths,
      isCurrentAge: key === currentAgeRange,
      totalCount,
      achievedCount,
      percentage,
      milestones: groupItems,
    };
  });

  // Calculate domain progress
  const byDomain = {} as Record<MilestoneDomain, DomainProgress>;
  for (const domain of milestoneDomains) {
    const domainItems = allItems.filter((item) => item.domain === domain);
    const achieved = domainItems.filter((item) => item.achieved).length;
    const total = domainItems.length;
    byDomain[domain] = {
      domain,
      label: DOMAIN_LABELS[domain],
      achieved,
      total,
      percentage: total > 0 ? Math.round((achieved / total) * 100) : 0,
    };
  }

  const totalMilestones = allItems.length;
  const totalAchieved = allItems.filter((item) => item.achieved).length;
  const overallPercentage =
    totalMilestones > 0 ? Math.round((totalAchieved / totalMilestones) * 100) : 0;

  return {
    childAgeMonths,
    currentAgeRange,
    summary: {
      totalMilestones,
      totalAchieved,
      overallPercentage,
      byDomain,
    },
    ageGroups,
  };
}

export async function updateMilestoneRecord(
  childId: string,
  milestoneId: string,
  parentId: string,
  input: UpdateMilestoneInput,
): Promise<MilestonesOverview> {
  await getChild(childId, parentId);

  const db = getDb();
  const [milestone] = await db
    .select()
    .from(developmentalMilestones)
    .where(eq(developmentalMilestones.id, milestoneId));

  if (!milestone) {
    throw new NotFoundError("Milestone not found");
  }

  await db
    .insert(childMilestoneRecords)
    .values({
      childId,
      milestoneId,
      achieved: input.achieved,
      achievedDate: input.achievedDate ?? null,
      notes: input.notes ?? null,
      createdBy: parentId,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [childMilestoneRecords.childId, childMilestoneRecords.milestoneId],
      set: {
        achieved: input.achieved,
        achievedDate: input.achievedDate ?? null,
        notes: input.notes ?? null,
        updatedAt: new Date(),
      },
    });

  return getMilestonesOverview(childId, parentId);
}
