/**
 * Trap Delivery runtime: throw, draw, trigger on movement, combat-end cleanup.
 *
 * Traps live on their owner's Actor flags (`flags.mastery-system.traps`) so a
 * player can lay and clear their own Traps without Scene permissions. Every
 * client draws the Traps it may see; the trigger is resolved by exactly one
 * client (the owner's player viewing the scene, else the GM viewing it).
 */
import { type TrapRecord } from './trap-rules.js';
interface OwnedTrap {
    owner: any;
    trap: TrapRecord;
}
export declare function readActorTraps(actor: any): TrapRecord[];
/** All Traps on a scene with their owners. */
export declare function collectSceneTraps(scene: any): OwnedTrap[];
/** Redraw every Trap of the viewed scene that this user may see. */
export declare function refreshTrapLayer(): void;
/**
 * Interactive Trap throw for a Trap-delivery Active: highlight empty hexes up
 * to MR m, click to place. In a running combat this spends the Attack Action;
 * outside of combat the Trap is laid hidden (battlefield preparation).
 */
export declare function startTrapThrow(token: any, option: any): Promise<boolean>;
/** End of combat: every Trap on that combat's scene disappears (GM). */
export declare function clearTrapsForCombat(combat: any): Promise<number>;
/** GM / owner list of Traps on the viewed scene: reveal (Detection Check) or remove. */
export declare function openTrapListDialog(): Promise<void>;
/** Hooks: draw on canvas / flag changes, trigger on movement, clear at combat end. */
export declare function registerTrapRuntime(): void;
export {};
//# sourceMappingURL=trap-runtime.d.ts.map