/**
 * Mastery System – Adventure Complete (grant Memory slot)
 * Macro type MUST be "script". GM only.
 */
/* ===== execute (Script macro body) ===== */
(async () => {
  if (!game?.user?.isGM) {
    ui.notifications?.error?.('Adventure Complete: GM only.');
    return;
  }
  const chars = [...(game.actors ?? [])].filter((a) => a.type === 'character');
  if (!chars.length) {
    ui.notifications?.warn?.('No player characters in this world.');
    return;
  }
  const opts = chars
    .map(
      (a) =>
        `<label style="display:block;margin:2px 0;"><input type="checkbox" name="pc" value="${a.id}" checked /> ${foundry.utils.escapeHTML(a.name)}</label>`,
    )
    .join('');

  const selected = await new Promise((resolve) => {
    new Dialog({
      title: 'Abenteuer abgeschlossen / Adventure Complete',
      content:
        '<p>Grant each selected PC <strong>one</strong> pending Adventure Memory slot. The player may then create exactly one new Memory.</p>' +
        `<form style="max-height:240px;overflow:auto;margin-top:8px;">${opts}</form>`,
      buttons: {
        ok: {
          label: 'Grant',
          callback: (html) => {
            const root = html?.[0] ?? html;
            const ids = [...root.querySelectorAll('input[name="pc"]:checked')].map(
              (el) => el.value,
            );
            resolve(ids);
          },
        },
        cancel: { label: 'Cancel', callback: () => resolve([]) },
      },
      default: 'ok',
      close: () => resolve([]),
    }).render(true);
  });

  if (!selected.length) return;
  const result = await game.masterySystem.adventureCompleteGrantMemory(selected);
  ui.notifications?.info?.(
    `Adventure Memory slots granted: ${result.granted} · skipped: ${result.skipped}`,
  );
})();
