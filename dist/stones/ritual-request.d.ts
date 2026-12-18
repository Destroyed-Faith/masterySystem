/**
 * Player → GM Ritual request. The player declares only their side (Ritual,
 * method, Attribute, Raise count, Speed / Seal mode, optional Profession);
 * the GM sets the Task Level / situational TN and judges the Profession,
 * then hands it back so the player places Stones and rolls.
 * Stored on the actor flag (the player owns the actor — no socket needed).
 */
export declare const RITUAL_REQUEST_FLAG = "ritualRequest";
export type RitualRequestStatus = 'pending' | 'approved' | 'declined';
export interface RitualRequest {
    id: string;
    ritualId: string;
    userId: string;
    status: RitualRequestStatus;
    approach: string;
    attributeKey: string;
    declaredRaises: number;
    speed: boolean;
    sealOpen: boolean;
    specKey: string;
    specName: string;
    specRank: number;
    professionWhy: string;
    declareTrainingCrit: boolean;
    selectedMemoryIds: string[];
    /** GM answer. */
    taskLevel?: number;
    gmMod?: number;
    professionApproved?: boolean;
    gmNote?: string;
}
export declare function readRitualRequest(actor: any): RitualRequest | null;
export declare function submitRitualRequest(actor: any, draft: Omit<RitualRequest, 'id' | 'userId' | 'status' | 'taskLevel' | 'gmMod' | 'professionApproved' | 'gmNote'>): Promise<void>;
export declare function clearRitualRequest(actor: any): Promise<void>;
/** GM pop-up: set Task Level / situational TN, judge the Profession, approve or decline. */
export declare function reviewRitualRequest(actor: any): Promise<void>;
export declare function registerRitualRequestHooks(): void;
/** GM login: review requests sent while no GM was connected. */
export declare function reviewPendingRitualRequests(): Promise<void>;
//# sourceMappingURL=ritual-request.d.ts.map