/**
 * Types and Constants for Radial Menu
 */
/**
 * Inner segments configuration
 */
export const MS_INNER_SEGMENTS = [
    { id: 'movement', color: 0xffe066, label: 'Move' },
    { id: 'attack', color: 0xff6666, label: 'Atk' },
    { id: 'utility', color: 0x66aaff, label: 'MAN.' },
    // Active Buffs activate during Preparation (Stone Powers), not the radial menu.
];
/**
 * Radial menu dimensions
 */
export const MS_INNER_RADIUS = 60;
export const MS_OUTER_RING_INNER = 80; // Inner radius of outer ring (where wedges start)
export const MS_OUTER_RING_OUTER = 140; // Outer radius of outer ring (where wedges end)
/** World-space scale so the inner ring sits just outside the token at any grid / token size. */
export function radialMenuWorldScale(token) {
    const w = Number(token?.w ?? token?.width) || 0;
    const h = Number(token?.h ?? token?.height) || 0;
    const half = Math.max(w, h) / 2;
    if (!(half > 0))
        return 1;
    return Math.max(0.5, Math.min(4, (half + 10) / MS_INNER_RADIUS));
}
/**
 * Soft screen-size boost from Foundry canvas zoom (`canvas.stage.scale.x`).
 * Zoomed out (scale &lt; 1): enlarge the menu a notch so wedges stay clickable.
 * Zoomed in (scale &gt; 1): slight shrink so it does not dominate the view.
 * At scale 1 → 1 (unchanged baseline).
 */
export function radialMenuZoomCompensation(stageScale) {
    const z = Math.max(0.05, Number(stageScale) || 1);
    if (z >= 1) {
        // Mild dampening when zoomed in (cap at ~0.85).
        return Math.max(0.85, 1 / Math.sqrt(z));
    }
    // Zoomed out: grow slower than pure 1/z (sqrt) so it still tracks the map a bit.
    return Math.min(2.4, 1 / Math.sqrt(z));
}
/**
 * Check if grid is enabled on the current scene
 * @returns true if grid is enabled and not gridless
 */
export function hasGridEnabled() {
    return canvas.grid !== null && canvas.grid !== undefined && canvas.grid.type !== CONST.GRID_TYPES.GRIDLESS;
}
/**
 * Get the grid type of the current scene
 * @returns Grid type constant or null if no grid
 */
export function getGridType() {
    return canvas.grid?.type ?? null;
}
/**
 * Get grid type name as string
 * @returns Human-readable grid type name
 */
export function getGridTypeName() {
    const gridType = getGridType();
    if (gridType === null)
        return 'None';
    if (gridType === CONST.GRID_TYPES.GRIDLESS)
        return 'Gridless';
    if (gridType === CONST.GRID_TYPES.SQUARE)
        return 'Square';
    if (gridType === CONST.GRID_TYPES.HEXAGONAL)
        return 'Hexagonal';
    return `Unknown (${gridType})`;
}
//# sourceMappingURL=types.js.map