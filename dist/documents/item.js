/**
 * Extended Item document for Mastery System
 */
import { migratePowerData, migrateArtifactPower, isOldPowerStructure } from '../utils/power-migration.js';
import { splitWeaponSpecialList } from '../utils/weapon-specials.js';
export class MasteryItem extends Item {
    /**
     * Augment the basic item data with additional dynamic data
     */
    prepareData() {
        super.prepareData();
        // Add any item-specific derived data here
        if (this.type === 'power') {
            this.preparePowerData();
        }
        else if (this.type === 'artifact') {
            this.prepareArtifactData();
        }
        const sys = this.system;
        if (this.type === 'weapon' || this.type === 'artifact') {
            if (Array.isArray(sys?.specials))
                sys.specials = splitWeaponSpecialList(sys.specials);
            if (Array.isArray(sys?.artifactWeapon?.specials)) {
                sys.artifactWeapon.specials = splitWeaponSpecialList(sys.artifactWeapon.specials);
            }
        }
    }
    /**
     * Prepare Power specific data
     */
    preparePowerData() {
        const system = this.system;
        // Ensure tags is an array
        if (!Array.isArray(system.tags)) {
            system.tags = [];
        }
        // Ensure specials is an array
        if (!Array.isArray(system.specials)) {
            system.specials = [];
        }
        // Migrate old power structure to new structure
        if (system.powerType && !system.category) {
            const migrated = migratePowerData(system);
            Object.assign(system, migrated);
        }
        // Keep category aligned with powerType / catalog templateId so combat
        // Passive Select and the Powers tab agree (GM sheet edits often set only powerType).
        const pt = String(system.powerType || '').trim().toLowerCase();
        const tid = String(system.templateId || '').trim().toLowerCase();
        if (pt === 'passive' || tid.startsWith('passive-')) {
            system.category = 'passive';
            if (pt !== 'passive')
                system.powerType = 'passive';
        }
        else if (pt === 'reaction') {
            system.category = 'reaction';
        }
        else if (pt === 'movement') {
            system.category = 'movement';
        }
        else if (pt === 'buff' || pt === 'activebuff' || pt === 'active-buff') {
            system.category = 'activeBuff';
            system.powerType = 'buff';
        }
    }
    /**
     * Prepare Artifact specific data
     */
    prepareArtifactData() {
        const system = this.system;
        // Migrate old artifact powers to new structure
        if (system.powers && Array.isArray(system.powers)) {
            system.powers = system.powers.map((power) => {
                if (isOldPowerStructure(power)) {
                    return migrateArtifactPower(power);
                }
                return power;
            });
        }
    }
    /**
     * Check if this item can be used by an actor
     */
    canUse(actor) {
        const system = this.system;
        // Check mastery rank requirement
        if (system.requirements?.masteryRank) {
            const actorSystem = actor.system;
            const masteryRank = actorSystem.mastery?.rank || 0;
            if (masteryRank < system.requirements.masteryRank) {
                return false;
            }
        }
        // TODO: Check other requirements (stones, prerequisites, etc.)
        return true;
    }
    /**
     * Get the attribute to roll for this power
     */
    getRollAttribute() {
        const system = this.system;
        return system.roll?.attribute || 'might';
    }
    /**
     * Get the damage formula for this power
     */
    getDamageFormula() {
        const system = this.system;
        return system.roll?.damage || '';
    }
    /**
     * Get the healing formula for this power
     */
    getHealingFormula() {
        const system = this.system;
        return system.roll?.healing || '';
    }
    /**
     * Get the target number for this power
     */
    getTargetNumber() {
        const system = this.system;
        return system.roll?.tn || 0;
    }
    /**
     * Check if this power requires an action
     */
    requiresAction() {
        const system = this.system;
        return system.cost?.action || false;
    }
    /**
     * Check if this power requires movement
     */
    requiresMovement() {
        const system = this.system;
        return system.cost?.movement || false;
    }
    /**
     * Check if this power requires a reaction
     */
    requiresReaction() {
        const system = this.system;
        return system.cost?.reaction || false;
    }
    /**
     * Get stone cost for this power
     */
    getStoneCost() {
        const system = this.system;
        return system.cost?.stones || 0;
    }
    /**
     * Get charge cost for this power
     */
    getChargeCost() {
        const system = this.system;
        return system.cost?.charges || 0;
    }
    /**
     * Check if this is a spell
     */
    isSpell() {
        const system = this.system;
        return system.tags?.includes('spell') || false;
    }
    /**
     * Check if this is a charged power
     */
    isCharged() {
        const system = this.system;
        return system.tags?.includes('charged') || false;
    }
}
//# sourceMappingURL=item.js.map