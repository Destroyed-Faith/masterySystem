import{init_mastery_localize,masteryLocalize}from"./chunk-SNSBEHLM.js";import{init_rules}from"./chunk-BESUFSZS.js";import"./chunk-JEGGTDMC.js";import"./chunk-CPRLTPI6.js";import"./chunk-CODHLV5A.js";import"./chunk-IRLGPRIB.js";import{actorAlreadyContributed,clearActiveChallenge,isChallengeComplete,readActiveChallenge,startActiveChallenge,typicalTargetOptions}from"./chunk-FDXQHM52.js";import{baseTnPresets,planSkillCheckDraft,resolveSkillForDraft,taskLevelFromBaseTn}from"./chunk-JUVZGFZN.js";import{SPEC_ATTRIBUTE_KEYS}from"./chunk-THXXI2OW.js";import"./chunk-Z2PAWEWC.js";import"./chunk-A7YKJAUP.js";import"./chunk-5Y3IJAJD.js";import"./chunk-SQ4DW3IU.js";import{getSkillCritUsesRemaining,skillAdvantageLabel}from"./chunk-I2333ZHF.js";import"./chunk-ZT3NTAA7.js";import{CHALLENGE_PROGRESS_RAISE_THRESHOLD,MAX_CHALLENGE_SUCCESSES_PER_CONTRIBUTION}from"./chunk-35XCF33S.js";import"./chunk-LZ5PC3HI.js";import{__esm,__name}from"./chunk-IKRHDPD7.js";function isGmUser(){return!!globalThis.game?.user?.isGM}function formatActiveChallengeLine(state){if(!state)return masteryLocalize("MASTERY.df2026.skillCheck.noActiveChallenge","No active Challenge.");let done=isChallengeComplete(state)?" \xB7 complete":"";return`Progress ${state.accumulated} / ${state.target} \u2014 ${state.objective}${done}`}function expectedChallengeSuccesses(paidRaises){return Math.max(0,Math.floor(Number(paidRaises)||0))>=CHALLENGE_PROGRESS_RAISE_THRESHOLD?MAX_CHALLENGE_SUCCESSES_PER_CONTRIBUTION:1}function attributeKeysForSkill(){return SPEC_ATTRIBUTE_KEYS}function escapeHtml(value){return String(value??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}function cap(s){return s.charAt(0).toUpperCase()+s.slice(1)}function rootOf(html){return html?html instanceof HTMLElement?html:html[0]instanceof HTMLElement?html[0]:null:null}function taskLevelHint(baseTn){let level=taskLevelFromBaseTn(baseTn);return`${{1:"Trivial",2:"Easy",3:"Moderate",4:"Challenging",5:"Hard",6:"Very Hard",7:"Heroic",8:"Legendary"}[level]??`Task Level ${level}`} \xB7 Task Level ${level}`}function skillLabel(system,ref){let r=resolveSkillForDraft(system,ref);return ref.kind==="untrained"?"Untrained":`${r.name} \xB7 Rank ${r.rank}`}function parseSkillRef(raw){let v=String(raw||"").trim();return v==="perception"?{kind:"perception"}:v==="untrained"||!v?{kind:"untrained"}:v.startsWith("npc-situational:")?{kind:"npc-situational",id:v.slice(16)}:v.startsWith("specialization:")?{kind:"specialization",id:v.slice(15)}:{kind:"specialization",id:v}}function skillOptionValue(ref){return ref.kind==="specialization"?`specialization:${ref.id}`:ref.kind==="npc-situational"?`npc-situational:${ref.id}`:ref.kind}async function promptSkillCheckRollDialog(opts){let Dialog=globalThis.Dialog;if(!Dialog)return null;let actor=opts.actor,system=actor?.system??{},source=opts.source,lockGmFields=opts.lockGmFields??source.kind==="gm-request",isComparative=!!opts.comparative||source.mode==="comparative",npcSit=opts.npcSituational,ctxSkill=npcSit?{kind:"npc-situational",id:npcSit.skillId}:source.skill,ctxAttr=String(source.attributeKey||""),ctxBase=Math.max(0,Math.floor(Number(source.baseTn)||0)),ctxTask=String(source.taskDescription||""),allowed=opts.allowedSkills?.length?opts.allowedSkills:source.kind==="gm-request"&&source.allowedSkills?.length?source.allowedSkills:null,attrVal=__name(k=>Math.max(0,Math.floor(Number(system?.attributes?.[k]?.value)||0)),"attrVal"),sourceTag=npcSit?masteryLocalize("MASTERY.df2026.skillCheck.sourceNpc","NPC SITUATIONAL"):source.kind==="gm-request"?masteryLocalize("MASTERY.df2026.skillCheck.sourceGm","GM REQUEST \xB7 VERIFIED"):masteryLocalize("MASTERY.df2026.skillCheck.sourceVerbal","GM-ANNOUNCED (local record)"),tnAuthority=isComparative?masteryLocalize("MASTERY.df2026.skillCheck.comparativeTag","COMPARATIVE \xB7 NO TASK TN"):masteryLocalize("MASTERY.df2026.skillCheck.tnLocked","SET BY GM"),focusAttrs=attributeKeysForSkill(),detection=!!opts.detectionCheck,perceptionFocusHint=detection?masteryLocalize("MASTERY.df2026.skillCheck.detectionAttribute","Detection Check: pick the fitting Attribute for how you notice this."):masteryLocalize("MASTERY.df2026.skillCheck.gmAnnouncedAttr","GM-vorgegeben / vom SL genannt \u2014 not a player choice."),attrBlock=npcSit?"":lockGmFields?`<div class="md-group">
        <label class="md-label">${masteryLocalize("MASTERY.df2026.skillCheck.attribute","Attribute")}</label>
        <div class="md-attr-display ms-sc-readonly">${escapeHtml(cap(ctxAttr||"\u2014"))}${ctxAttr?` (${attrVal(ctxAttr)})`:""}</div>
        <input type="hidden" name="attribute" value="${escapeHtml(ctxAttr)}" />
      </div>`:`<div class="md-group">
        <label class="md-label">${masteryLocalize("MASTERY.df2026.skillCheck.attribute","Attribute")}</label>
        <select name="attribute" class="md-select ms-sc-attr">
          <option value="">${escapeHtml(masteryLocalize("MASTERY.df2026.skillCheck.pickGmAttribute","\u2014 record GM Attribute \u2014"))}</option>
          ${focusAttrs.map(k=>`<option value="${k}" ${k===ctxAttr?"selected":""}>${cap(k)} (${attrVal(k)})</option>`).join("")}
        </select>
        <small class="md-sublabel">${perceptionFocusHint}</small>
      </div>`,paidLabel=npcSit?masteryLocalize("MASTERY.df2026.skillCheck.paidRaisesNpc","Paid Raises (optional)"):masteryLocalize("MASTERY.df2026.skillCheck.paidRaisesPlayer","Paid Raises (your decision)"),paidHint=npcSit?masteryLocalize("MASTERY.df2026.skillCheck.paidRaisesNpcHint","Optional. Each Paid Raise adds +4 to Final TN. No Rank cap. Leave at 0 to roll vs Base TN only. Rank 0 = no Raises."):masteryLocalize("MASTERY.df2026.skillCheck.paidRaisesPlayerHint","Optional. Each Paid Raise adds +4 to Final TN (uncapped). Skill Rank grants Advantage / Crit instead of Free Raises."),mrForNpc=Math.max(1,Math.floor(Number(system?.mastery?.rank)||1)),skillReadOnly=npcSit?`<div class="md-attr-display ms-sc-readonly">${escapeHtml(npcSit.skillName)} \xB7 Rank ${npcSit.skillRank} \xB7 Pool ${npcSit.poolDice}k${Math.min(npcSit.poolDice,mrForNpc)}</div>
       <input type="hidden" name="skill" value="${escapeHtml(skillOptionValue(ctxSkill))}" />`:lockGmFields&&!allowed?`<div class="md-attr-display ms-sc-readonly">${escapeHtml(skillLabel(system,ctxSkill))}</div>
         <input type="hidden" name="skill" value="${escapeHtml(skillOptionValue(ctxSkill))}" />`:allowed&&allowed.length>1?`<select name="skill" class="md-select ms-sc-skill">
            ${allowed.map(s=>{let sel=skillOptionValue(s)===skillOptionValue(ctxSkill)?"selected":"";return`<option value="${escapeHtml(skillOptionValue(s))}" ${sel}>${escapeHtml(skillLabel(system,s))}</option>`}).join("")}
          </select>
          <small class="md-sublabel">${masteryLocalize("MASTERY.df2026.skillCheck.gmApprovedSet","Limited to GM-approved methods for this task.")}</small>`:`<div class="md-attr-display ms-sc-readonly">${escapeHtml(skillLabel(system,ctxSkill))}</div>
           <input type="hidden" name="skill" value="${escapeHtml(skillOptionValue(ctxSkill))}" />
           <small class="md-sublabel">${masteryLocalize("MASTERY.df2026.skillCheck.sheetSkillContext","Sheet entry context \u2014 Skill is fixed; GM defines Attribute and TN.")}</small>`,baseReadOnly=lockGmFields?`<input type="number" name="baseTn" class="md-input ms-sc-base" value="${ctxBase}" disabled />
       <input type="hidden" name="baseTnLocked" value="${ctxBase}" />
       <small class="md-sublabel">${masteryLocalize("MASTERY.df2026.skillCheck.baseTnLockedHint","Base TN is fixed by the GM. Paid Raises only raise your personal Final TN.")}</small>`:`<select name="baseTn" class="md-select ms-sc-base" title="${escapeHtml(masteryLocalize("MASTERY.df2026.skillCheck.baseTn","Base Target Number (TN)"))}">
         <option value="">${escapeHtml(masteryLocalize("MASTERY.df2026.skillCheck.pickGmTn","\u2014 record GM Base TN \u2014"))}</option>
         ${baseTnPresets().map(tn=>{let level=taskLevelFromBaseTn(tn),short=taskLevelHint(tn).split(" \xB7 ")[0]||taskLevelHint(tn);return`<option value="${tn}" title="${escapeHtml(taskLevelHint(tn))}" ${tn===ctxBase&&ctxBase>0?"selected":""}>${tn} \xB7 ${escapeHtml(short)} (TL${level})</option>`}).join("")}
         <option value="custom">Custom\u2026</option>
       </select>
       <input type="number" name="baseTnCustom" class="md-input ms-sc-base-custom" min="0" step="1" value="" style="display:none;margin-top:6px" />
       <small class="md-sublabel">${masteryLocalize("MASTERY.df2026.skillCheck.gmAnnouncedTn","GM-vorgegeben / vom SL genannt \u2014 do not invent a favourable TN.")}</small>`,taskField=lockGmFields?`<div class="md-attr-display ms-sc-readonly">${escapeHtml(ctxTask||"\u2014")}</div>
       <input type="hidden" name="task" value="${escapeHtml(ctxTask)}" />`:`<input type="text" name="task" class="md-input" value="${escapeHtml(ctxTask)}" maxlength="200" placeholder="${escapeHtml(masteryLocalize("MASTERY.df2026.skillCheck.taskPlaceholder","Record the task the GM announced\u2026"))}" />
       <small class="md-sublabel">${masteryLocalize("MASTERY.df2026.skillCheck.gmAnnouncedTask","GM-vorgegeben / vom SL genannt.")}</small>`,tnBlock=isComparative?`<div class="md-group">
        <p class="md-sublabel">${masteryLocalize("MASTERY.df2026.skillCheck.comparativeHint","Comparative check: your total is compared directly to the opposing roll. No Task TN. No Paid Raises.")}</p>
        <input type="hidden" name="baseTn" value="0" />
        <input type="hidden" name="baseTnLocked" value="0" />
      </div>`:`<div class="md-group">
        <label class="md-label">${masteryLocalize("MASTERY.df2026.skillCheck.baseTn","Base Target Number (TN)")}</label>
        ${baseReadOnly}
      </div>`,paidBlock=isComparative?'<input type="hidden" name="paid" value="0" />':`<div class="md-group ms-sc-paid-group">
        <label class="md-label">${escapeHtml(paidLabel)}</label>
        <select name="paid" class="md-select ms-sc-paid"></select>
        <small class="md-sublabel">${escapeHtml(paidHint)}</small>
        <small class="md-sublabel ms-sc-paid-ladder"></small>
      </div>
      <details class="ms-sc-help">
        <summary>${masteryLocalize("MASTERY.df2026.skillCheck.whatRaisesDo","\u24D8 What can Raises do?")}</summary>
        <ul>
          <li><b>Scope:</b> more of the same result</li>
          <li><b>Speed:</b> finish faster</li>
          <li><b>Quality:</b> higher quality</li>
          <li><b>Efficiency:</b> less waste or effort</li>
          <li><b>Insight:</b> one extra fitting clue</li>
          <li><b>Safety:</b> mitigate a foreseeable complication</li>
        </ul>
        <p class="md-sublabel">${masteryLocalize("MASTERY.df2026.skillCheck.effectsAfterSuccess","Concrete effects are assigned on the chat card after success.")}</p>
      </details>`,initialChallenge=isComparative?null:readActiveChallenge(),actorIdForChallenge=String(actor?.id??""),alreadyContributed=!!initialChallenge&&actorAlreadyContributed(initialChallenge,actorIdForChallenge),gmControls=isGmUser(),targetOpts=typicalTargetOptions().map(o=>`<option value="${o.value}">${escapeHtml(o.label)}</option>`).join(""),challengeBlock=isComparative?'<input type="hidden" name="challengeContribution" value="0" />':`<div class="ms-sc-challenge-panel">
        <div class="md-group">
          <label class="md-label">
            <input type="checkbox" name="challengeContribution" class="ms-sc-challenge-check" ${alreadyContributed?"disabled":""} />
            ${masteryLocalize("MASTERY.df2026.skillCheck.challengeContribution","Challenge contribution")}
          </label>
          <small class="md-sublabel ms-sc-challenge-progress">${escapeHtml(formatActiveChallengeLine(initialChallenge))}</small>
          <small class="md-sublabel ms-sc-challenge-hint" hidden>
            ${masteryLocalize("MASTERY.df2026.skillCheck.challengeHint","Pass = 1 Challenge Success; 4 Paid Raises toward progress = 2 (max). Intellect Free Raises do not count. One roll per character.")}
          </small>
          <small class="md-sublabel ms-sc-challenge-expect" hidden></small>
          ${alreadyContributed?`<small class="md-sublabel ms-sc-challenge-blocked">${masteryLocalize("MASTERY.df2026.skillCheck.challengeAlreadyContributed","This character already contributed to the active Challenge.")}</small>`:""}
        </div>
        ${gmControls?`<div class="ms-sc-challenge-gm">
          <div class="ms-sc-challenge-gm-start" ${initialChallenge?"hidden":""}>
            <label class="md-label">${masteryLocalize("MASTERY.df2026.skillCheck.challengeObjective","Challenge objective (GM)")}</label>
            <input type="text" name="challengeObjective" class="md-input ms-sc-challenge-objective" maxlength="200" placeholder="${escapeHtml(masteryLocalize("MASTERY.df2026.skillCheck.challengeObjectivePh","What the group is trying to accomplish\u2026"))}" />
            <label class="md-label">${masteryLocalize("MASTERY.df2026.skillCheck.challengeTarget","Required Successes")}</label>
            <select name="challengeTarget" class="md-select ms-sc-challenge-target">
              ${targetOpts}
              <option value="custom">Custom\u2026</option>
            </select>
            <input type="number" name="challengeTargetCustom" class="md-input ms-sc-challenge-target-custom" min="1" step="1" value="2" style="display:none;margin-top:6px" />
            <button type="button" class="ms-sc-challenge-start">${masteryLocalize("MASTERY.df2026.skillCheck.challengeStart","Start Challenge")}</button>
          </div>
          <div class="ms-sc-challenge-gm-clear" ${initialChallenge?"":"hidden"}>
            <button type="button" class="ms-sc-challenge-clear">${masteryLocalize("MASTERY.df2026.skillCheck.challengeClear","Clear / Complete Challenge")}</button>
          </div>
        </div>`:""}
      </div>`,mathBlock=isComparative?`<div class="ms-sc-mathbox">
        <div class="ms-sc-mathrow ms-sc-mathrow-compact">
          <span class="ms-sc-pool"></span>
        </div>
        <div class="ms-sc-subtitle md-sublabel">${masteryLocalize("MASTERY.df2026.skillCheck.comparativeMath","Higher total wins. Ties favor the defender / observer.")}</div>
      </div>`:`<div class="ms-sc-mathbox">
        <div class="ms-sc-formula md-sublabel"></div>
        <div class="ms-sc-mathrow">
          <strong>${masteryLocalize("MASTERY.df2026.skillCheck.finalTn","Final Target Number")}</strong>
          <big class="ms-sc-final-tn">\u2014</big>
        </div>
        <div class="ms-sc-mathrow ms-sc-mathrow-compact">
          <span class="ms-sc-pool"></span>
          <span class="ms-sc-success-raises"></span>
        </div>
        <div class="ms-sc-subtitle md-sublabel"></div>
      </div>`,freeRaiseHint=`<p class="md-sublabel ms-sc-free-after-hint">${masteryLocalize("MASTERY.df2026.skillCheck.freeRaisesAfterSuccess","Free Raises (Memories / GM) are chosen after a successful roll on the result card.")}</p>`,content=`
    <form class="mastery-dialog-form ms-skill-check-form" data-lock-gm="${lockGmFields?"1":"0"}" data-comparative="${isComparative?"1":"0"}">
      <div class="ms-sc-source-row">
        <span class="ms-sc-tag">${escapeHtml(sourceTag)}</span>
        <span class="ms-sc-tag ms-sc-tag-gold">${escapeHtml(tnAuthority)}</span>
      </div>
      <div class="ms-sc-missing" hidden></div>
      <div class="md-group">
        <label class="md-label">${masteryLocalize("MASTERY.df2026.skillCheck.task","Task")}</label>
        ${taskField}
      </div>
      <div class="md-group">
        <label class="md-label">${detection?masteryLocalize("MASTERY.df2026.skillCheck.detectionProfession","Profession (or Untrained)"):masteryLocalize("MASTERY.df2026.skillCheck.skill","Skill")}</label>
        ${skillReadOnly}
      </div>
      ${attrBlock}
      ${tnBlock}
      <div class="ms-sc-advantage-notice">
        <span class="ms-sc-free-icon" aria-hidden="true">\u2726</span>
        <div>
          <strong class="ms-sc-advantage-label"></strong>
          <small class="ms-sc-crit-hint"></small>
        </div>
      </div>
      <div class="md-group ms-sc-crit-group" hidden>
        <label class="md-label ms-sc-crit-check-label">
          <input type="checkbox" name="declareSkillCrit" class="ms-sc-crit-check" />
          ${masteryLocalize("MASTERY.df2026.skillCheck.skillCrit","Declare Profession Crit (explode on 4 and 8)")}
        </label>
        <small class="md-sublabel ms-sc-crit-remaining"></small>
      </div>
      <div class="md-group">
        <label class="md-label">
          <input type="checkbox" name="physicalAttempt" />
          Physical attempt (armor and shield penalty)
        </label>
      </div>
      <div class="md-group">
        <label class="md-label">
          <input type="checkbox" name="concealmentAttempt" />
          Concealment attempt
        </label>
      </div>
      ${challengeBlock}
      ${paidBlock}
      ${freeRaiseHint}
      ${mathBlock}
    </form>`,title=opts.title||masteryLocalize("MASTERY.df2026.skillCheck.title","Skill Check");return new Promise(resolve=>{let settled=!1,done=__name(v=>{settled||(settled=!0,resolve(v))},"done"),buildSourceFromForm=__name(root=>{let task=String(root?.querySelector('[name="task"]')?.value??ctxTask).trim(),skill=parseSkillRef(String(root?.querySelector('[name="skill"]')?.value??skillOptionValue(ctxSkill))),attributeKey=npcSit?"":String(root?.querySelector('[name="attribute"]')?.value??ctxAttr),baseTn=ctxBase;if(lockGmFields)attributeKey=ctxAttr,baseTn=source.kind==="gm-request"?Math.max(0,Math.floor(Number(source.baseTn)||0)):ctxBase;else{let sel=root?.querySelector('[name="baseTn"]')?.value;if(sel==="custom"){let custom=Number(root?.querySelector('[name="baseTnCustom"]')?.value);baseTn=Number.isFinite(custom)?Math.max(0,Math.floor(custom)):Number.NaN}else sel===""||sel==null?baseTn=Number.NaN:baseTn=Math.max(0,Math.floor(Number(sel)))}return source.kind==="gm-request"?{...source,skill:allowed&&allowed.length>1?skill:source.skill}:{kind:"sheet-verbal",gmVerified:!1,taskDescription:task,attributeKey,baseTn:Number.isFinite(baseTn)?baseTn:Number.NaN,skill}},"buildSourceFromForm"),readDraft=__name(root=>{let nextSource=buildSourceFromForm(root);isComparative&&(nextSource.kind==="gm-request"||nextSource.kind==="sheet-verbal")&&(nextSource.mode="comparative",nextSource.baseTn=0);let paid=isComparative?0:Math.max(0,Math.floor(Number(root?.querySelector('[name="paid"]')?.value)||0)),skill=npcSit?{kind:"npc-situational",id:npcSit.skillId}:nextSource.skill;npcSit&&nextSource.kind==="sheet-verbal"&&(nextSource.skill=skill);let declareSkillCrit=!!root?.querySelector('[name="declareSkillCrit"]')?.checked,physicalAttempt=!!root?.querySelector('[name="physicalAttempt"]')?.checked,concealmentAttempt=!!root?.querySelector('[name="concealmentAttempt"]')?.checked,challengeContribution=!isComparative&&!!root?.querySelector('[name="challengeContribution"]')?.checked;return{actorId:String(actor?.id??""),paidRaises:paid,declareSkillCrit,physicalAttempt,concealmentAttempt,challengeContribution,skill,attributeKey:nextSource.attributeKey,baseTn:isComparative?0:nextSource.baseTn,taskDescription:nextSource.taskDescription,source:nextSource,...detection?{detectionCheck:!0}:{},...npcSit?{npcSituational:{...npcSit}}:{}}},"readDraft");new Dialog({title,content,buttons:{roll:{label:`<i class="fas fa-dice-d8"></i> ${masteryLocalize("MASTERY.df2026.skillCheck.roll","Roll")}`,callback:__name(html=>{let root=rootOf(html),draft=readDraft(root);source.kind==="gm-request"&&(draft.source={...source,skill:allowed&&allowed.length>1?draft.skill:source.skill},allowed&&allowed.length>1||(draft.skill=source.skill),draft.attributeKey=source.attributeKey,draft.baseTn=source.baseTn,draft.taskDescription=source.taskDescription);let plan=planSkillCheckDraft({system,draft,requireKnownSkill:!0});if(!plan.ok)return globalThis.ui?.notifications?.warn?.(plan.error??"Invalid Skill Check."),done(null);draft.paidRaises=plan.paidRaises,done({draft,attributeKey:plan.attributeKey,baseTn:plan.baseTn,paidRaises:plan.paidRaises,skill:draft.skill})},"callback")},cancel:{label:masteryLocalize("MASTERY.df2026.skillCheck.cancel","Cancel"),callback:__name(()=>done(null),"callback")}},default:"roll",render:__name(html=>{let root=rootOf(html);if(!root)return;(html?.closest?.(".window-app")??root.closest?.(".window-app"))?.classList?.add?.("mastery-system","mastery-roll-dialog","ms-skill-check-dialog");let refresh=__name(()=>{let draft=readDraft(root),plan=planSkillCheckDraft({system,draft}),missingEl=root.querySelector(".ms-sc-missing");missingEl&&(plan.missing?.length?(missingEl.hidden=!1,missingEl.textContent=masteryLocalize("MASTERY.df2026.skillCheck.missingContext",`Missing GM information: ${plan.missing.join(", ")}. Enter the GM-announced values before rolling.`)):(missingEl.hidden=!0,missingEl.textContent=""));let advLabel=root.querySelector(".ms-sc-advantage-label");advLabel&&(advLabel.textContent=plan.ok?`Profession Advantage: ${skillAdvantageLabel(plan.rank)}`:"");let critGroup=root.querySelector(".ms-sc-crit-group"),critHint=root.querySelector(".ms-sc-crit-hint"),critRemaining=root.querySelector(".ms-sc-crit-remaining"),critCheck=root.querySelector(".ms-sc-crit-check"),critLeft=plan.skillCritTrackId?getSkillCritUsesRemaining(actor,plan.skillCritTrackId,plan.rank):0;critGroup&&(critGroup.hidden=!(plan.ok&&plan.skillCritDailyAllowance>0)),critHint&&(critHint.textContent=plan.ok&&plan.skillCritDailyAllowance>0?`Profession Crit ${plan.skillCritDailyAllowance}/day \xB7 ${critLeft} remaining`:""),critRemaining&&(critRemaining.textContent=critLeft>0?`${critLeft} use${critLeft===1?"":"s"} remaining today`:plan.skillCritDailyAllowance>0?"No Profession Crit uses remaining today":""),critCheck&&(critCheck.disabled=critLeft<=0,critLeft<=0&&(critCheck.checked=!1));let paidGroup=root.querySelector(".ms-sc-paid-group"),paidSel=root.querySelector(".ms-sc-paid"),noPaid=plan.rank===0;if(paidGroup&&(paidGroup.hidden=noPaid),paidSel){let prev=Math.max(0,Math.floor(Number(paidSel.value)||0));paidSel.innerHTML=plan.paidOptions.map(o=>`<option value="${o.paid}" title="${escapeHtml(o.label)}">${escapeHtml(o.label)}</option>`).join("");let maxOpt=plan.paidOptions.length?plan.paidOptions[plan.paidOptions.length-1].paid:0,next=noPaid?0:Math.min(prev,maxOpt);paidSel.value=String(Number.isFinite(next)?next:0),paidSel.disabled=noPaid}let ladder=root.querySelector(".ms-sc-paid-ladder");ladder&&(ladder.textContent=noPaid?"":plan.paidOptions.map(o=>`${o.paid} \u2192 TN${o.finalTn}`).join(" \xB7 "));let liveDraft=readDraft(root),livePlan=planSkillCheckDraft({system,draft:liveDraft}),formula=root.querySelector(".ms-sc-formula"),finalEl=root.querySelector(".ms-sc-final-tn"),poolEl=root.querySelector(".ms-sc-pool"),successEl=root.querySelector(".ms-sc-success-raises"),subEl=root.querySelector(".ms-sc-subtitle");if(formula&&(formula.textContent=livePlan.ok?`BASE ${livePlan.baseTn} + ${livePlan.paidRaises*4} (${livePlan.paidRaises} PAID) = FINAL`:"Complete GM context to see Final TN"),finalEl&&(finalEl.textContent=livePlan.ok?String(livePlan.finalTn):"\u2014"),poolEl){let advBit=livePlan.skillAdvantageRerollMax>0?` \xB7 Adv 1\u2013${livePlan.skillAdvantageRerollMax}`:"";poolEl.textContent=livePlan.ok?`Pool \xB7 ${livePlan.numDice}k${livePlan.keepDice}${livePlan.rollDisadvantage?" (Disadvantage)":advBit}`:"Pool \xB7 \u2014"}successEl&&(successEl.textContent=livePlan.ok?livePlan.paidRaises>0?`On success: ${livePlan.paidRaises} Paid Raise effect${livePlan.paidRaises===1?"":"s"} \xB7 Free Raises after success`:"Free Raises after success (Memories / GM)":""),subEl&&(subEl.textContent=livePlan.ok?npcSit?`${livePlan.skillName} \xB7 Rank ${livePlan.rank} \xB7 Pool ${livePlan.numDice}k${livePlan.keepDice} \xB7 MR ${livePlan.masteryRank}`:`${livePlan.skillName} \xB7 Rank ${livePlan.rank} \xB7 ${cap(livePlan.attributeKey)} ${livePlan.attributeValue} \xB7 MR ${livePlan.masteryRank}`:"");let challengeCheck=root.querySelector(".ms-sc-challenge-check"),challengeHint=root.querySelector(".ms-sc-challenge-hint"),challengeExpect=root.querySelector(".ms-sc-challenge-expect"),challengeProgress=root.querySelector(".ms-sc-challenge-progress"),activeCh=readActiveChallenge();challengeProgress&&(challengeProgress.textContent=formatActiveChallengeLine(activeCh));let contribOn=!!challengeCheck?.checked;if(challengeHint&&(challengeHint.hidden=!contribOn),challengeExpect)if(contribOn&&livePlan.ok){challengeExpect.hidden=!1;let expect=expectedChallengeSuccesses(livePlan.paidRaises),toward=livePlan.paidRaises;challengeExpect.textContent=masteryLocalize("MASTERY.df2026.skillCheck.challengeExpect",`On Final TN success: ${expect} Challenge Success${expect===1?"":"es"} (Paid Raises toward progress: ${toward}; Memory Free Raises after success).`)}else challengeExpect.hidden=!0,challengeExpect.textContent="";let gmStart=root.querySelector(".ms-sc-challenge-gm-start"),gmClear=root.querySelector(".ms-sc-challenge-gm-clear");gmStart&&(gmStart.hidden=!!activeCh),gmClear&&(gmClear.hidden=!activeCh);let targetCustom=root.querySelector(".ms-sc-challenge-target-custom"),targetSel=root.querySelector(".ms-sc-challenge-target");targetCustom&&targetSel&&(targetCustom.style.display=targetSel.value==="custom"?"":"none");let rollBtn=root.closest(".window-app")?.querySelector(".dialog-button.roll");rollBtn&&(rollBtn.disabled=!livePlan.ok,rollBtn.innerHTML=livePlan.ok?`<i class="fas fa-dice-d8"></i> ${masteryLocalize("MASTERY.df2026.skillCheck.roll","Roll")} \xB7 ${livePlan.numDice}k${livePlan.keepDice} vs TN ${livePlan.finalTn}`:`<i class="fas fa-dice-d8"></i> ${masteryLocalize("MASTERY.df2026.skillCheck.roll","Roll")}`);let customInput=root.querySelector(".ms-sc-base-custom"),baseSel=root.querySelector("select.ms-sc-base");customInput&&baseSel&&(customInput.style.display=baseSel.value==="custom"?"":"none")},"refresh");root.querySelectorAll("input, select").forEach(el=>{el.addEventListener("input",refresh),el.addEventListener("change",refresh)}),root.querySelector(".ms-sc-challenge-start")?.addEventListener("click",async ev=>{ev.preventDefault(),ev.stopPropagation();let objective=String(root.querySelector(".ms-sc-challenge-objective")?.value||"").trim(),sel=root.querySelector(".ms-sc-challenge-target")?.value,target=2;sel==="custom"?target=Math.max(1,Math.floor(Number(root.querySelector(".ms-sc-challenge-target-custom")?.value)||0)):target=Math.max(1,Math.floor(Number(sel)||2));let res=await startActiveChallenge({objective,target});if(!res.ok){globalThis.ui?.notifications?.warn?.(res.error||"Could not start Challenge.");return}globalThis.ui?.notifications?.info?.(`Challenge started: ${res.state?.objective} (${res.state?.target} Successes).`),refresh()}),root.querySelector(".ms-sc-challenge-clear")?.addEventListener("click",async ev=>{ev.preventDefault(),ev.stopPropagation();let res=await clearActiveChallenge();if(!res.ok){globalThis.ui?.notifications?.warn?.(res.error||"Could not clear Challenge.");return}let check=root.querySelector(".ms-sc-challenge-check");check&&(check.checked=!1),globalThis.ui?.notifications?.info?.("Active Challenge cleared."),refresh()}),refresh()},"render"),close:__name(()=>done(null),"close")},{width:560,height:"auto",classes:["mastery-system","mastery-roll-dialog","ms-skill-check-dialog"]}).render(!0)})}var init_skill_check_roll_dialog=__esm({"src/sheets/skill-check-roll-dialog.ts"(){init_rules();init_mastery_localize();__name(isGmUser,"isGmUser");__name(formatActiveChallengeLine,"formatActiveChallengeLine");__name(expectedChallengeSuccesses,"expectedChallengeSuccesses");__name(attributeKeysForSkill,"attributeKeysForSkill");__name(escapeHtml,"escapeHtml");__name(cap,"cap");__name(rootOf,"rootOf");__name(taskLevelHint,"taskLevelHint");__name(skillLabel,"skillLabel");__name(parseSkillRef,"parseSkillRef");__name(skillOptionValue,"skillOptionValue");__name(promptSkillCheckRollDialog,"promptSkillCheckRollDialog")}});init_skill_check_roll_dialog();export{promptSkillCheckRollDialog};
//# sourceMappingURL=skill-check-roll-dialog-YREENS2Y.js.map
