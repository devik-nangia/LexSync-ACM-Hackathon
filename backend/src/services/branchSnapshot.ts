import { prisma } from '../lib/prisma';

/**
 * Copy the latest head from sourceBranch onto targetBranch for every clause — but only when
 * targetBranch has no versions yet (brand-new branch). Used by branch switch and offline sync
 * so a new branch always inherits existing clause heads before offline edits apply.
 */
export async function cloneBranchSnapshot(
  contractId: string,
  sourceBranch: string,
  targetBranch: string,
  authorId: string
) {
  if (sourceBranch === targetBranch) return;

  const targetVersionCount = await prisma.clauseVersion.count({
    where: { clause: { contractId }, branchName: targetBranch },
  });
  if (targetVersionCount > 0) return;

  const rowsOnSource = await prisma.clauseVersion.findMany({
    where: { clause: { contractId }, branchName: sourceBranch },
    orderBy: [{ clauseId: 'asc' }, { versionNumber: 'desc' }],
  });
  const seenClause = new Set<string>();
  const sourceVersions = rowsOnSource.filter((v) => {
    if (seenClause.has(v.clauseId)) return false;
    seenClause.add(v.clauseId);
    return true;
  });

  if (sourceVersions.length === 0) return;

  await prisma.$transaction(
    sourceVersions.map((version) =>
      prisma.clauseVersion.create({
        data: {
          clauseId: version.clauseId,
          branchName: targetBranch,
          versionNumber: 1,
          content: version.content,
          contentHash: version.contentHash,
          authorId,
          intentTag: version.intentTag,
          intentNote: `Branched from ${sourceBranch}`,
        },
      })
    )
  );
}
