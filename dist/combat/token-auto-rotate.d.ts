/**
 * Foundry v13+ auto-rotates tokens to face the movement direction.
 * DF uses portrait/pog art (not top-down), so that reads as a wrong 90°/180° flip.
 * Disable auto-rotate on every move; manual Ctrl+scroll rotation still works.
 */
/** Update option: keep an explicit `rotation` that is written together with x/y. */
export declare const MS_KEEP_ROTATION = "msKeepRotation";
/** Foundry TokenPreMovementOperation — only autoRotate / showRuler are writable. */
export declare function disableMovementAutoRotate(movement: {
    autoRotate?: boolean;
} | null | undefined): void;
/**
 * Drop a rotation that rides along with a position change (the auto-rotate
 * result). Rotation-only updates (Ctrl+scroll) and callers that pass
 * `MS_KEEP_ROTATION` keep their value.
 */
export declare function stripMovementRotation(changes: Record<string, unknown> | null | undefined, options: Record<string, unknown> | null | undefined): boolean;
export declare function registerTokenAutoRotateHooks(): void;
//# sourceMappingURL=token-auto-rotate.d.ts.map