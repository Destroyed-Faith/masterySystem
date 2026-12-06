/**
 * Mastery System – Memories + Perception XP migration (Core v0.9.9.8 / 06b)
 * ---------------------------------------------------------------------------
 * Macro type MUST be "script". GM only.
 *
 * Dry-run first: seeds Background Story Memories; refunds Perception XP only
 * when safe (never double-credits Prompt 1 refunds). Apply after confirm.
 * Idempotent — second run skips actors with memoriesV0998Migrated.
 *
 * WARNING: Back up the world before applying.
 */
/* ===== execute (Script macro body) ===== */
(async () => {
  if (!game?.user?.isGM) {
    ui.notifications?.error?.('Memories + Perception XP migration: GM only.');
    return;
  }

  const base = `/systems/${game.system.id}/dist`;
  const mod = await import(`${base}/migrations/memories-perception-xp-migration.js`);
  const actors = mod.collectWorldCharactersForMemoriesMigration();
  const dry = mod.planMemoriesPerceptionXpMigration(actors, { dryRun: true });
  const report = mod.formatMemoriesPerceptionXpReport(dry);

  const preview = report
    .split('\n')
    .slice(0, 50)
    .map((l) => `<div>${foundry.utils.escapeHTML(l)}</div>`)
    .join('');

  const confirmed = await Dialog.confirm({
    title: 'Memories + Perception XP migration',
    content:
      '<p><strong>Back up this world before applying.</strong></p>' +
      `<p>Pending characters: <strong>${dry.actorsTouched}</strong>. ` +
      `Total Banked XP refund: <strong>${dry.totalBankedXpRefund}</strong>.</p>` +
      `<div style="max-height:280px;overflow:auto;font-family:monospace;font-size:11px;border:1px solid #444;padding:6px;margin-top:8px;">${preview}</div>` +
      '<p>Cancel keeps the dry-run report only. OK applies the migration.</p>',
    defaultYes: false,
  });

  const journalData = (content, name) => ({
    name,
    pages: [
      {
        name: 'Report',
        type: 'text',
        text: { format: 1, content: `<pre>${foundry.utils.escapeHTML(content)}</pre>` },
      },
    ],
  });

  if (!confirmed) {
    await JournalEntry.create(
      journalData(report, `Memories+PerceptionXP dry-run ${new Date().toISOString().slice(0, 19)}`),
    );
    ui.notifications?.info?.('Dry-run report written to a Journal Entry. No actors changed.');
    return;
  }

  const applied = await mod.applyMemoriesPerceptionXpMigration(actors);
  const appliedReport = mod.formatMemoriesPerceptionXpReport(applied);
  await JournalEntry.create(
    journalData(appliedReport, `Memories+PerceptionXP applied ${new Date().toISOString().slice(0, 19)}`),
  );
  ui.notifications?.info?.(
    `Migration applied. ${applied.actorsTouched} characters updated. Banked XP refunded: ${applied.totalBankedXpRefund}.`,
  );
})();
