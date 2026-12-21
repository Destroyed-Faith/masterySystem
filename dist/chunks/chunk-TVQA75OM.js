import{scheduleCenterLegacyDialog}from"./chunk-V33QLBUD.js";import{ALL_ECHOS,ECHO_KEY_ORDER,buildFreshTraitUses,getAllEchos,getEcho}from"./chunk-QKI5S7KM.js";import{grantEchoArtifactTreeToActor,seedArtifactLibrary}from"./chunk-TIQQGXY4.js";import{buildEchoArtifactTree}from"./chunk-LNI77D3G.js";import{WYRM_SCALES_VARIANT_GROUP,getEchoArtifactRules,init_echo_artifacts,listEchoArtifactsInVariantGroup,listSelectableEchoArtifacts,validateEchoArtifactSelection}from"./chunk-SWTVSVFI.js";import{dedupeEchoArtifactsOnActor,equipEchoArtifact,getEchoArtifactKey,init_echo_artifact_equip,isEchoBoundArtifact}from"./chunk-IAID4EMQ.js";import{__name}from"./chunk-IKRHDPD7.js";init_echo_artifacts();init_echo_artifact_equip();var LANGUAGES=[{key:"common",name:"Common Tongue",description:"Spoken in all realms.",isCommon:!0},{key:"arcane",name:"Arcane",description:"Language of runes, sigils, and scholars of the old world."},{key:"demonic",name:"Demonic",description:"The tongue of the demons and their pacts."},{key:"celestial",name:"Celestial",description:"Hymns of the divine and long-fallen angels."},{key:"dwarvish",name:"Dwarvish",description:"Forged words of stone and steel."},{key:"first",name:"The First",description:"Ancient tongue of the Titan-born."},{key:"lyrian",name:"Lyrian",description:"Fluid and timeless, carried by wind and memory."},{key:"draconic",name:"Draconic",description:"The primal roar of flame, wave, and storm."},{key:"mustelic",name:"Mustelic",description:"The precise command-tongue of Sentinels and divine law."}],LANGUAGE_ALIASES={elvish:"lyrian",elorian:"lyrian",infernal:"demonic"},ECHO_LOCKED_LANGUAGES={elorians:"lyrian",lyrians:"lyrian",dragonborn:"draconic",dwarfs:"dwarvish",dwarves:"dwarvish",sentinels:"mustelic"};function resolveLanguageKey(key){let lc=String(key||"").toLowerCase();return LANGUAGE_ALIASES[lc]??lc}__name(resolveLanguageKey,"resolveLanguageKey");function getEchoLockedLanguage(echoKey){return echoKey?ECHO_LOCKED_LANGUAGES[String(echoKey).toLowerCase()]??null:null}__name(getEchoLockedLanguage,"getEchoLockedLanguage");function getLanguage(key){if(!key)return;let resolved=resolveLanguageKey(key);return LANGUAGES.find(l=>l.key===resolved)}__name(getLanguage,"getLanguage");function getPickerOptions(){let common=LANGUAGES.find(l=>l.isCommon),rest=LANGUAGES.filter(l=>!l.isCommon);return common?[common,...rest]:[...LANGUAGES]}__name(getPickerOptions,"getPickerOptions");var COMMON_LANGUAGE_KEY="common",STARTING_PICKED_LANGUAGES=1;function normalizeKnownLanguages(known,echoKey,options){let lockedKey=getEchoLockedLanguage(echoKey),raw=Array.isArray(known)?known:[],seen=new Set,cleaned=[COMMON_LANGUAGE_KEY];if(seen.add(COMMON_LANGUAGE_KEY),lockedKey&&options?.replaceExtras)cleaned.push(lockedKey),seen.add(lockedKey);else{for(let entry of raw){if(typeof entry!="string")continue;let lc=resolveLanguageKey(entry);seen.has(lc)||getLanguage(lc)&&(cleaned.push(lc),seen.add(lc))}lockedKey&&!seen.has(lockedKey)&&(cleaned.push(lockedKey),seen.add(lockedKey))}let pickedNonCommon=cleaned.filter(k=>k!==COMMON_LANGUAGE_KEY).length;return{cleaned,pickedNonCommon,creationValid:pickedNonCommon>=STARTING_PICKED_LANGUAGES,lockedKey}}__name(normalizeKnownLanguages,"normalizeKnownLanguages");var UNBOUND_PREDATOR_SHAPES=["Wolf","Bear","Raven","Stag","Fox","Boar","Serpent","Lynx"],UNBOUND_PREDATOR_STONES=[{key:"might",label:"Might \u2014 Martial Damage",artifactKey:"predatorCrownMight"},{key:"wits",label:"Wits \u2014 Initiative Boost",artifactKey:"predatorCrownWits"},{key:"intellect",label:"Intellect \u2014 Raise Focus",artifactKey:"predatorCrownIntellect"}],UNBOUND_IDENTITIES=[{key:"beast",group:"Beasts",name:"Beast",artifactName:"Predator Crown",artifactKey:"predatorCrownMight",slotLabel:"Head",summary:"The body\u2019s response: transformation, instinct, and sacred violence. Choose a Predator Shape and one Predator Stone path.",technical:"Bite Damage / Head Armor / Predator Sense / Stone Power Support / Reaction: Damage / Active Buff: Damage",extras:"predator"},{key:"witch-root",group:"Witches",name:"Root Witch",artifactName:"Root Staff",artifactKey:"witchStaffRoot",slotLabel:"Main Hand + Off Hand",summary:"Root Witches bind, entangle, hold, and awaken the deep green will of the land.",technical:"Ranged Attack + Slow / Active Buff: Special Increase + Slow / Intellect Ability: Raise Focus"},{key:"witch-ruin",group:"Witches",name:"Ruin Witch",artifactName:"Ruin Staff",artifactKey:"witchStaffRuin",slotLabel:"Main Hand + Off Hand",summary:"Ruin Witches curse, break, hex, and turn certainty into collapse.",technical:"Ranged Attack + Hex / Active Buff: Special Increase + Hex / Intellect Ability: Raise Focus"},{key:"witch-blight",group:"Witches",name:"Blight Witch",artifactName:"Blight Staff",artifactKey:"witchStaffBlight",slotLabel:"Main Hand + Off Hand",summary:"Blight Witches poison, corrode, wither, and teach flesh, metal, and faith how to decay.",technical:"Ranged Attack + Corrode / Active Buff: Special Increase + Corrode / Intellect Ability: Raise Focus"},{key:"bane-alchemist",group:"Banes",name:"Bane Alchemist",artifactName:"Alchemist Coat",artifactKey:"alchemistCoat",slotLabel:"Body",summary:"Survive the hunt through potions, oils, and preparation \u2014 not by becoming the monster.",technical:"Medium Armor / Active Buff: Damage / Active Buff: Critical / Vitality Ability: Extend Active Buff"},{key:"bane-greenwarden",group:"Banes",name:"Bane Greenwarden",artifactName:"Green Warden Mantle",artifactKey:"greenWardenMantle",slotLabel:"Body",summary:"Bark, thorn, and old green wrath. Endurance and retaliation, not animal shape.",technical:"Medium Armor / Active Buff: Thorns / Reaction: Ally Armor / Resolve Ability: Ward"},{key:"bane-relic-hunter",group:"Banes",name:"Bane Relic Hunter",artifactName:"Hunter's Scourge",artifactKey:"huntersScourge",slotLabel:"Main Hand + Off Hand",summary:"Pull the monster close and burn it out of the world with chain, lash, and scourge.",technical:"Limited Melee Single Target Attack (Scourge Strike) / Vitality: Maximization Support / Melee Single Target Special: Expose (Unmask the Prey)"}],UNBOUND_IDENTITY_GROUPS=["Beasts","Witches","Banes"];function getUnboundIdentity(key){if(key)return UNBOUND_IDENTITIES.find(id=>id.key===key)}__name(getUnboundIdentity,"getUnboundIdentity");function unboundIdentitiesInGroup(group){return UNBOUND_IDENTITIES.filter(id=>id.group===group)}__name(unboundIdentitiesInGroup,"unboundIdentitiesInGroup");function resolveUnboundArtifactKey(identityKey,predatorStone){let identity=getUnboundIdentity(identityKey);return identity?identity.extras==="predator"?UNBOUND_PREDATOR_STONES.find(s=>s.key===predatorStone)?.artifactKey??null:identity.artifactKey:null}__name(resolveUnboundArtifactKey,"resolveUnboundArtifactKey");function formatEchoSlot(slot){return{bothHands:"both hands",head:"head",body:"body",feet:"feet"}[slot]??slot}__name(formatEchoSlot,"formatEchoSlot");function esc(s){return String(s??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[ch])}__name(esc,"esc");function renderTraitsPreview(def){let veiledBlock=def.veiledForm?'<div class="echo-veiled-preview"><strong>Veiled Form (required):</strong> Pick another Echo\u2019s appearance below. Appearance only \u2014 no Traits, Size, or other mechanics from that Echo.</div>':"";return`
    <div class="echo-traits-preview">
      <div class="echo-meta"><strong>Type:</strong> ${esc(def.creatureType)} \xB7 <strong>Size:</strong> ${esc(def.size)} \xB7 <strong>Speed:</strong> ${def.speed} m</div>
      ${veiledBlock}
      <div class="echo-summary">${esc(def.summary)}</div>
    </div>
  `}__name(renderTraitsPreview,"renderTraitsPreview");function renderSubChoiceRows(def,currentKey){return(def.subChoices??[]).map((sc,idx)=>{let checked=currentKey===sc.key||idx===0&&!currentKey,flavor=sc.trait.flavor?`<div class="echo-pick-flavor">${esc(sc.trait.flavor)}</div>`:"";return`
      <label class="echo-pick-row">
        <input type="radio" name="subChoiceKey" value="${esc(sc.key)}"${checked?" checked":""} />
        <span class="echo-pick-body">
          <strong class="echo-pick-name">${esc(sc.name)}</strong>
          ${flavor}
          <div class="echo-pick-effect">${esc(sc.trait.effect)}</div>
        </span>
      </label>
    `}).join("")}__name(renderSubChoiceRows,"renderSubChoiceRows");function renderUnboundIdentityBoard(currentKey){return UNBOUND_IDENTITY_GROUPS.map(group=>{let cards=unboundIdentitiesInGroup(group).map(id=>{let checked=currentKey===id.key;return`
          <label class="unbound-identity-card${checked?" is-selected":""}">
            <input type="radio" name="subChoiceKey" value="${esc(id.key)}"${checked?" checked":""} />
            <span class="unbound-identity-art unbound-identity-art-${esc(group.toLowerCase())}" aria-hidden="true">
              <i class="fas ${group==="Beasts"?"fa-paw":group==="Witches"?"fa-hat-wizard":"fa-crosshairs"}"></i>
              <em>Art coming</em>
            </span>
            <span class="unbound-identity-body">
              <strong class="unbound-identity-name">${esc(id.name)}</strong>
              <span class="unbound-identity-artifact">${esc(id.artifactName)} \xB7 ${esc(id.slotLabel)}</span>
              <span class="unbound-identity-summary">${esc(id.summary)}</span>
              <span class="unbound-identity-tech">${esc(id.technical)}</span>
            </span>
          </label>
        `}).join("");return`
      <section class="unbound-identity-group">
        <h3 class="unbound-identity-group-title">${esc(group)}</h3>
        <div class="unbound-identity-grid">${cards}</div>
      </section>
    `}).join("")}__name(renderUnboundIdentityBoard,"renderUnboundIdentityBoard");function renderUnboundPredatorExtras(currentShape,currentStone){let shapeOpts=UNBOUND_PREDATOR_SHAPES.map(shape=>`<option value="${esc(shape)}"${currentShape===shape?" selected":""}>${esc(shape)}</option>`).join(""),stones=UNBOUND_PREDATOR_STONES.map((stone,idx)=>{let checked=currentStone===stone.key||idx===0&&!currentStone;return`
      <label class="echo-pick-row">
        <input type="radio" name="unboundPredatorStone" value="${esc(stone.key)}"${checked?" checked":""} />
        <span class="echo-pick-body">
          <strong class="echo-pick-name">${esc(stone.label)}</strong>
        </span>
      </label>
    `}).join("");return`
    <div class="unbound-predator-extras">
      <div class="echo-form-group unbound-predator-shape">
        <label class="echo-form-label" for="unboundPredatorShape">Predator Shape <span class="echo-form-hint">(appearance \u2014 another Beast shape needs GM approval)</span></label>
        <select name="unboundPredatorShape" id="unboundPredatorShape" class="echo-form-select">
          <option value="">-- Choose a Predator Shape --</option>
          ${shapeOpts}
        </select>
      </div>
      <div class="echo-form-group unbound-predator-stone">
        <label class="echo-form-label">Predator Stone <span class="echo-form-hint">(permanent)</span></label>
        <div class="echo-pick-list">${stones}</div>
      </div>
    </div>
  `}__name(renderUnboundPredatorExtras,"renderUnboundPredatorExtras");async function showEchoCreationDialog(actor){let system=actor.system,masteryRank=Math.max(1,Number(system?.mastery?.rank)||1),currentEcho=system?.echo||{},content=`
    <form class="mastery-system echo-creation-form">
      <div class="echo-form-group">
        <label class="echo-form-label">Echo</label>
        <select name="echoKey" id="ec-echo" class="echo-form-select">
          <option value="">-- Choose an Echo --</option>
          ${getAllEchos().map(def=>`
    <option value="${esc(def.key)}"${currentEcho.key===def.key?" selected":""}>
      ${esc(def.name)} \u2014 ${esc(def.tagline)}
    </option>
  `).join("")}
        </select>
      </div>

      <div class="echo-form-preview" id="ec-preview"></div>

      <div class="echo-form-group" id="ec-subchoice-group" style="display:none;">
        <label class="echo-form-label" id="ec-subchoice-label">Sub-choice</label>
        <div id="ec-subchoice-options" class="echo-form-radios echo-pick-list"></div>
      </div>

      <div class="echo-form-group" id="ec-unbound-group" style="display:none;">
        <label class="echo-form-label">Unbound Response <span class="echo-form-hint">(choose one as your base character)</span></label>
        <div id="ec-unbound-identities" class="unbound-identity-board"></div>
        <div id="ec-unbound-extras" class="unbound-identity-extras" style="display:none;"></div>
      </div>

      <div class="echo-form-group" id="ec-veiled-group" style="display:none;">
        <label class="echo-form-label">Veiled Form <span class="echo-form-hint">(appearance only \u2014 no mechanical benefit)</span></label>
        <select name="veiledFormKey" id="ec-veiled" class="echo-form-select">
          <option value="">-- Choose another Echo's appearance --</option>
        </select>
      </div>

      <div class="echo-form-group" id="ec-artifact-group" style="display:none;">
        <label class="echo-form-label">Suggested Echo Artifacts <span class="echo-form-hint" id="ec-artifact-hint"></span></label>
        <div id="ec-artifact-options" class="echo-form-checks echo-pick-list"></div>
        <div class="echo-artifact-preview" id="ec-artifact-preview"></div>
      </div>
    </form>
  `;return new Promise(resolve=>{let dialog=new Dialog({title:"Choose Echo",content,buttons:{confirm:{icon:'<i class="fas fa-check"></i>',label:"Confirm",callback:__name(async htmlCb=>{let $html=(htmlCb instanceof HTMLElement,$(htmlCb)),echoKey=String($html.find("#ec-echo").val()||""),def=getEcho(echoKey);if(!def)return ui.notifications?.warn("Please choose an Echo."),!1;let subChoiceKey=def.subChoices?.length?String($html.find('input[name="subChoiceKey"]:checked').val()||""):"";if(def.subChoices?.length&&!subChoiceKey)return ui.notifications?.warn(`Please choose a ${def.subChoiceLabel||"sub-choice"}.`),!1;let unboundIdentity=echoKey==="unbound"?getUnboundIdentity(subChoiceKey):void 0,unboundShape=unboundIdentity?.extras==="predator"?String($html.find('[name="unboundPredatorShape"]').val()||"").trim():"",unboundStone=unboundIdentity?.extras==="predator"?String($html.find('input[name="unboundPredatorStone"]:checked').val()||""):"";if(unboundIdentity?.extras==="predator"&&!unboundStone)return ui.notifications?.warn("Please choose a Predator Stone path."),!1;let veiledFormKey=def.veiledForm?String($html.find("#ec-veiled").val()||""):"";if(def.veiledForm&&!veiledFormKey)return ui.notifications?.warn("Please choose a Veiled Form."),!1;let selectedArtifactKeys=[];if(echoKey==="unbound"){let autoKey=resolveUnboundArtifactKey(subChoiceKey,unboundStone);autoKey&&selectedArtifactKeys.push(autoKey)}else $html.find('input[name="echoArtifactKey"]:checked').each(function(){let v=String($(this).val()||"");v&&selectedArtifactKeys.push(v)});let artifactError=validateEchoArtifactSelection(echoKey,selectedArtifactKeys);if(artifactError)return ui.notifications?.warn(artifactError),!1;let traitUses=buildFreshTraitUses(echoKey,subChoiceKey||null,masteryRank),inCreation=actor.system?.creation?.complete===!1,nextLanguages=normalizeKnownLanguages(actor.system?.languages?.known,echoKey,{replaceExtras:inCreation}).cleaned;await actor.update({"system.echo":{key:echoKey,subChoiceKey:subChoiceKey||"",veiledFormKey:veiledFormKey||"",traitUses,unboundShape:unboundShape||""},"system.bio.echo":unboundIdentity?`${def.name} \u2014 ${unboundIdentity.name}`:def.name,"system.languages.known":nextLanguages});let oldEchoArtifacts=actor.items.filter(it=>it.type==="artifact"&&isEchoBoundArtifact(it));if(oldEchoArtifacts.length>0){let ids=oldEchoArtifacts.map(it=>it.id).filter(Boolean);ids.length>0&&await actor.deleteEmbeddedDocuments("Item",ids,{masterySystemForceDelete:!0})}let availableDefs=listSelectableEchoArtifacts(echoKey,subChoiceKey||null),grantedCount=0,fallbackDocs=[],grantedItems=[];for(let aKey of selectedArtifactKeys){let aDef=availableDefs.find(d=>d.key===aKey);if(!aDef)continue;let actorHasEchoKey=__name(()=>Array.from(actor.items).some(it=>it.type==="artifact"&&getEchoArtifactKey(it)===aKey),"actorHasEchoKey"),granted=null;try{granted=await grantEchoArtifactTreeToActor(actor,aDef.key),!granted&&game.user?.isGM&&(await seedArtifactLibrary(),granted=await grantEchoArtifactTreeToActor(actor,aDef.key))}catch(err){console.warn("[mastery-system] tree grant failed, falling back to single item",err)}if(granted)grantedCount+=1,grantedItems.push(granted);else if(!actorHasEchoKey()){let rootNode=buildEchoArtifactTree(aDef).nodes[0],rootData=foundry.utils.duplicate(rootNode.itemData);fallbackDocs.push(rootData)}}if(fallbackDocs.length>0){let created=await actor.createEmbeddedDocuments("Item",fallbackDocs);grantedCount+=fallbackDocs.length,Array.isArray(created)&&grantedItems.push(...created)}for(let item of grantedItems)try{await equipEchoArtifact(actor,item),item.getFlag?.("mastery-system","artifactActivated")!==!1&&(await item.setFlag("mastery-system","artifactActivated",!0),await item.unsetFlag?.("mastery-system","artifactActivationStoneAttr"))}catch(err){console.warn("[mastery-system] failed to auto-equip echo artifact",err)}return await dedupeEchoArtifactsOnActor(actor),ui.notifications?.info(`Echo set to ${def.name}${unboundIdentity?` \u2014 ${unboundIdentity.name}`:""}${grantedCount?` (+${grantedCount} Echo Artifact${grantedCount===1?"":"s"})`:""}. Artifacts start active at Level 1.`),!0},"callback")},cancel:{icon:'<i class="fas fa-times"></i>',label:"Cancel",callback:__name(()=>!1,"callback")}},default:"confirm",close:__name(()=>resolve(),"close"),render:__name(htmlRaw=>{let html=(htmlRaw instanceof HTMLElement,$(htmlRaw));setTimeout(()=>{let dlg=html.closest(".window-app.dialog, .window-app, .application");if(dlg.length){dlg.addClass("mastery-system echo-creation-dialog"),dlg.css({position:"fixed",height:"auto","min-height":"320px","max-height":"92vh",width:"auto","min-width":"760px","max-width":"1100px"});let contentEl=dlg.find(".window-content");contentEl.length&&contentEl.css({height:"auto","max-height":"calc(92vh - 96px)","overflow-y":"auto"})}scheduleCenterLegacyDialog(html,dialog)},0);let $echo=html.find("#ec-echo"),$preview=html.find("#ec-preview"),$subGroup=html.find("#ec-subchoice-group"),$subLabel=html.find("#ec-subchoice-label"),$subOptions=html.find("#ec-subchoice-options"),$veiledGroup=html.find("#ec-veiled-group"),$veiled=html.find("#ec-veiled"),$artifactGroup=html.find("#ec-artifact-group"),$artifactHint=html.find("#ec-artifact-hint"),$artifactOptions=html.find("#ec-artifact-options"),$artifactPreview=html.find("#ec-artifact-preview"),$unboundGroup=html.find("#ec-unbound-group"),$unboundIdentities=html.find("#ec-unbound-identities"),$unboundExtras=html.find("#ec-unbound-extras"),renderWyrmVariantTable=__name(defs=>{let variants=listEchoArtifactsInVariantGroup(WYRM_SCALES_VARIANT_GROUP).filter(v=>defs.some(d=>d.key===v.key));return variants.length===0?"":`
            <div class="echo-artifact-variant-table-wrap">
              <p class="echo-artifact-variant-caption"><strong>Wyrm Scales</strong> \u2014 choose one variant (mutually exclusive):</p>
              <table class="echo-artifact-variant-table">
                <thead>
                  <tr>
                    <th>Variant</th>
                    <th>Armor class</th>
                    <th>Focus</th>
                    <th>L1</th>
                    <th>L2 Active Buff</th>
                    <th>L3 Stone Power</th>
                  </tr>
                </thead>
                <tbody>${variants.map(v=>{let r=v.variantRow;return`<tr>
                <td><strong>${esc(v.name)}</strong></td>
                <td>${esc(r.armorClass)}</td>
                <td>${esc(r.focus)}</td>
                <td>${esc(r.flightL1)}</td>
                <td>${esc(r.activeBuffL2)}</td>
                <td>${esc(r.stonePowerL3)}</td>
              </tr>`}).join("")}</tbody>
              </table>
            </div>`},"renderWyrmVariantTable"),renderArtifactPreview=__name(defs=>{let variantTable=renderWyrmVariantTable(defs),selectedKeys=[];if($artifactOptions.find('input[name="echoArtifactKey"]:checked').each(function(){let v=String($(this).val()||"");v&&selectedKeys.push(v)}),selectedKeys.length===0){$artifactPreview.html(variantTable);return}let blocks=selectedKeys.map(k=>defs.find(d=>d.key===k)).filter(d=>!!d).map(d=>{let bvHtml=d.baseValues.map(bv=>`<li><strong>Base Value ${bv.slot.toUpperCase()} \u2014 ${esc(bv.label)}:</strong> ${esc(bv.note)}</li>`).join(""),vr=d.variantRow?`<p class="echo-artifact-variant-focus"><strong>Focus:</strong> ${esc(d.variantRow.focus)} \xB7 <strong>L2:</strong> ${esc(d.variantRow.activeBuffL2)} \xB7 <strong>L3:</strong> ${esc(d.variantRow.stonePowerL3)}</p>`:"";return`
                <div class="echo-artifact-card">
                  <div class="echo-artifact-name"><strong>${esc(d.name)}</strong> \u2014 ${esc(d.slot)}</div>
                  <div class="echo-artifact-desc">${esc(d.description)}</div>
                  ${vr}
                  ${d.restriction?`<div class="echo-artifact-restriction"><em>${esc(d.restriction)}</em></div>`:""}
                  <ul class="echo-artifact-bv">${bvHtml}</ul>
                </div>
              `}).join("");$artifactPreview.html(`${variantTable}${blocks}`)},"renderArtifactPreview"),refreshArtifactOptions=__name(()=>{let key=String($echo.val()||""),subKey=String(html.find('input[name="subChoiceKey"]:checked').val()||""),rules=getEchoArtifactRules(key),defs=listSelectableEchoArtifacts(key,subKey||null);if($artifactOptions.empty(),$artifactPreview.empty(),rules.maxAtCreation<=0||defs.length===0){$artifactGroup.hide();return}let inputType=rules.maxAtCreation===1?"radio":"checkbox",suggestedText=rules.maxAtCreation<=0?"None":rules.maxAtCreation===1?"Suggested: up to 1 (optional)":`Suggested: up to ${rules.maxAtCreation} (optional)`,exclusiveNote=(rules.exclusiveGroups??[]).map(group=>group.map(k=>defs.find(d=>d.key===k)?.name).filter(Boolean).join(" or ")).filter(s=>s.length>0).map(s=>` \u2014 only one of: ${s}`).join("");$artifactHint.text(`(${suggestedText} of ${defs.length}${exclusiveNote})`);let rows=defs.map(d=>`
              <label class="echo-pick-row">
                <input type="${inputType}" name="echoArtifactKey" value="${esc(d.key)}" />
                <span class="echo-pick-body">
                  <strong class="echo-pick-name">${esc(d.name)}</strong>
                  <em class="echo-pick-slot">${esc(formatEchoSlot(d.slot))}</em>
                  <div class="echo-pick-effect">${esc(d.description)}</div>
                  ${d.restriction?`<div class="echo-pick-restriction">${esc(d.restriction)}</div>`:""}
                </span>
              </label>
            `).join("");$artifactOptions.html(rows);let exclusiveGroups=rules.exclusiveGroups??[];$artifactOptions.off("change.echoArtifactSel").on("change.echoArtifactSel",'input[name="echoArtifactKey"]',function(){let $changed=$(this);if($changed.prop("checked")&&inputType==="checkbox"){let val=String($changed.val()||"");for(let group of exclusiveGroups)if(group.includes(val))for(let sibling of group)sibling!==val&&$artifactOptions.find(`input[name="echoArtifactKey"][value="${sibling}"]`).prop("checked",!1)}renderArtifactPreview(defs)}),$artifactGroup.show(),renderArtifactPreview(defs)},"refreshArtifactOptions"),refreshForEcho=__name(()=>{let key=String($echo.val()||""),def=getEcho(key);if($preview.empty(),$subGroup.hide(),$subOptions.empty(),$unboundGroup.hide(),$unboundIdentities.empty(),$unboundExtras.hide().empty(),$veiledGroup.hide(),$veiled.empty().append(`<option value="">-- Choose another Echo's appearance --</option>`),$artifactGroup.hide(),$artifactOptions.empty(),$artifactPreview.empty(),!!def){if($preview.html(renderTraitsPreview(def)),def.key==="unbound"){let currentSub=currentEcho.key===def.key?String(currentEcho.subChoiceKey||""):"",currentShape=currentEcho.key===def.key?String(currentEcho.unboundShape||""):"",currentStone=currentEcho.key===def.key&&Array.from(actor.items).filter(it=>it.type==="artifact"&&isEchoBoundArtifact(it)).map(it=>getEchoArtifactKey(it)).find(k=>UNBOUND_PREDATOR_STONES.some(s=>s.artifactKey===k))||"";$unboundIdentities.html(renderUnboundIdentityBoard(currentSub));let refreshUnboundExtras=__name(()=>{let picked=String($unboundIdentities.find('input[name="subChoiceKey"]:checked').val()||"");if(getUnboundIdentity(picked)?.extras!=="predator"){$unboundExtras.hide().empty();return}let stoneFromArtifact=UNBOUND_PREDATOR_STONES.find(s=>s.artifactKey===currentStone)?.key||"";$unboundExtras.html(renderUnboundPredatorExtras(currentShape,stoneFromArtifact)),$unboundExtras.show()},"refreshUnboundExtras");$unboundIdentities.off("change.unboundId").on("change.unboundId",'input[name="subChoiceKey"]',refreshUnboundExtras),refreshUnboundExtras(),$unboundGroup.show()}else if(def.subChoices?.length){$subLabel.text(`${def.subChoiceLabel||"Sub-choice"} (choose 1)`);let currentSub=currentEcho.key===def.key?String(currentEcho.subChoiceKey||""):"";$subOptions.html(renderSubChoiceRows(def,currentSub)),$subOptions.off("change.echoArtifact").on("change.echoArtifact",'input[name="subChoiceKey"]',refreshArtifactOptions),$subGroup.show()}if(def.veiledForm){let veiledOpts=ECHO_KEY_ORDER.filter(k=>k!==key).map(k=>{let other=ALL_ECHOS[k];return other?`<option value="${esc(k)}"${currentEcho.veiledFormKey===k?" selected":""}>${esc(other.name)}</option>`:""}).join("");$veiled.append(veiledOpts),$veiledGroup.show()}def.key!=="unbound"?refreshArtifactOptions():$artifactGroup.hide()}},"refreshForEcho");$echo.on("change",()=>{refreshForEcho(),scheduleCenterLegacyDialog(html,dialog)}),refreshForEcho(),scheduleCenterLegacyDialog(html,dialog)},"render")},{classes:["dialog","mastery-system","echo-creation-dialog"],width:860});dialog.render(!0)})}__name(showEchoCreationDialog,"showEchoCreationDialog");export{LANGUAGES,getEchoLockedLanguage,getLanguage,getPickerOptions,COMMON_LANGUAGE_KEY,STARTING_PICKED_LANGUAGES,normalizeKnownLanguages,getUnboundIdentity,resolveUnboundArtifactKey,showEchoCreationDialog};
//# sourceMappingURL=chunk-TVQA75OM.js.map
