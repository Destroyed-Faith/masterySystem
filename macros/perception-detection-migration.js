/**
 * Mastery System – Perception → Detection migration (Core v0.9.9.8)
 * ---------------------------------------------------------------------------
 * Macro type MUST be "script". GM only.
 *
 * Dry-run first: lists every PC Perception Spec removal, Banked XP refund
 * (XP above free Rank 2), and NPC/Summon Perception→Detection renames.
 * Apply only after confirm. Idempotent — second run skips migrated actors.
 *
 * WARNING: Back up the world before applying.
 */
/* ===== execute (Script macro body) ===== */
(async () => {
  if (!game?.user?.isGM) {
    ui.notifications?.error?.('Perception → Detection migration: GM only.');
    return;
  }

  const base = `/systems/${game.system.id}/dist`;
  const mod = await import(`${base}/migrations/perception-detection-migration.js`);
  const actors = mod.collectWorldActorsForPerceptionMigration();
  const dry = mod.planPerceptionDetectionMigration(actors, { dryRun: true });
  const report = mod.formatPerceptionDetectionReport(dry);

  const preview = report
    .split('\n')
    .slice(0, 40)
    .map((l) => `<div>${foundry.utils.escapeHTML(l)}</div>`)
    .join('');

  const confirmed = await Dialog.confirm({
    title: 'Perception → Detection migration',
    content:
      '<p><strong>Back up this world before applying.</strong></p>' +
      `<p>Pending actors: <strong>${dry.actorsTouched}</strong>. ` +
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
      journalData(report, `Perception→Detection dry-run ${new Date().toISOString().slice(0, 19)}`),
    );
    ui.notifications?.info?.('Dry-run report written to a Journal Entry. No actors changed.');
    return;
  }

  const applied = await mod.applyPerceptionDetectionMigration(actors);
  const appliedReport = mod.formatPerceptionDetectionReport(applied);
  await JournalEntry.create(
    journalData(appliedReport, `Perception→Detection applied ${new Date().toISOString().slice(0, 19)}`),
  );
  ui.notifications?.info?.(
    `Migration applied. ${applied.actorsTouched} actors updated. Banked XP refunded: ${applied.totalBankedXpRefund}.`,
  );
})();
