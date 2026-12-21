import{applyActivesV0996Report,buildActivesV0996Report,downloadActivesV0996Backup,formatActivesV0996ReportMarkdown}from"./chunk-FOJ3XANG.js";import"./chunk-DLNEGMZ4.js";import"./chunk-XLTRY4GW.js";import"./chunk-RBWFJ7MC.js";import"./chunk-6IWSBOQR.js";import"./chunk-CAZRHURG.js";import"./chunk-RBKYWEC2.js";import"./chunk-XWR4GT3W.js";import"./chunk-TWJ66JP5.js";import"./chunk-P4UAADJX.js";import"./chunk-4DSPGOPW.js";import"./chunk-WHAMVCR4.js";import"./chunk-DRLQIFST.js";import"./chunk-IZZWBPJ4.js";import"./chunk-7UL6J5XM.js";import{__name}from"./chunk-IKRHDPD7.js";var{ApplicationV2}=foundry.applications?.api??{};function esc(value){return String(value??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}__name(esc,"esc");var KIND_LABEL={remap:"Remap",resync:"Re-bake",conflict:"Conflict (kept)","retire-mental":"Retire (flag)",unmappable:"Unmappable (kept)"};function itemRow(c){let to=c.toTemplateId&&c.toTemplateId!==c.fromTemplateId?` \u2192 <code>${esc(c.toTemplateId)}</code>`:"";return`<tr>
      <td>${esc(KIND_LABEL[c.kind]??c.kind)}</td>
      <td>${esc(c.actorName)}</td>
      <td>${esc(c.itemName)}${c.rename?`<br><small>\u2192 ${esc(c.rename)}</small>`:""}</td>
      <td>${c.rank}${c.special?` \xB7 ${esc(c.special)}`:""}</td>
      <td><code>${esc(c.fromTemplateId)}</code>${to}</td>
      <td>${esc(c.valueChanges.join("; "))}</td>
      <td>${esc(c.note)}</td>
    </tr>`}__name(itemRow,"itemRow");function infoList(title,rows){return rows.length?`<h3>${esc(title)} (${rows.length})</h3><ul>${rows.map(r=>`<li><strong>${esc(r.actorName)}</strong>${r.itemName?` \u2014 ${esc(r.itemName)}`:""}: ${esc(r.note)}</li>`).join("")}</ul>`:""}__name(infoList,"infoList");var ActivesV0996ReviewDialog=class extends(ApplicationV2??class{}){static{__name(this,"ActivesV0996ReviewDialog")}static DEFAULT_OPTIONS={id:"mastery-actives-v0996-review",tag:"div",window:{title:"Actives v0.9.9.6 \u2014 Migration Review",resizable:!0},position:{width:1100,height:720}};#report;constructor(report){super(),this.#report=report??buildActivesV0996Report()}async _prepareContext(){return{report:this.#report}}_onRender(context,options){super._onRender?.(context,options);let root=this.element;root&&(root.querySelector('[data-action="export"]')?.addEventListener("click",()=>{let md=formatActivesV0996ReportMarkdown(this.#report),blob=new Blob([md],{type:"text/markdown"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url,a.download="actives-v0996-migration-report.md",a.click(),URL.revokeObjectURL(url)}),root.querySelector('[data-action="backup"]')?.addEventListener("click",()=>{let n=downloadActivesV0996Backup(this.#report);ui.notifications?.info(`Backup downloaded (${n} document(s)).`)}),root.querySelector('[data-action="refresh"]')?.addEventListener("click",()=>{this.#report=buildActivesV0996Report(),this.render?.(!0)}),root.querySelector('[data-action="apply"]')?.addEventListener("click",async()=>{if(!await Dialog?.confirm?.({title:"Apply Actives v0.9.9.6 migration?",content:`<p>Run this in a <strong>copy of the world</strong> first.</p><p>Apply <strong>${this.#report.items.length}</strong> item change(s) and <strong>${this.#report.artifactPicks.length}</strong> Artifact pick change(s)? A JSON backup is downloaded first and every changed item keeps a backup flag for rollback. Conflicts and Mental Attack are only flagged; nothing is deleted or refunded.</p>`}))return;downloadActivesV0996Backup(this.#report);let summary=await applyActivesV0996Report(this.#report),msg=`Actives v0.9.9.6 migration: ${summary.applied} item(s), ${summary.artifacts} Artifact(s) updated; ${summary.skipped} skipped, ${summary.failed} failed.`;summary.failed>0?ui.notifications?.error(`${msg} State stays pending \u2014 check the console.`):ui.notifications?.info(msg),this.close?.()}))}_replaceHTML(result,content,_options){content.innerHTML=result}async _renderHTML(_context,_options){let r=this.#report,rows=r.items.map(itemRow).join(""),picks=r.artifactPicks.map(p=>`<tr><td>${esc(p.kind)}</td><td>${esc(p.ownerName)}</td><td>${esc(p.itemName)}</td><td>L${p.pickLevel}${p.special?` \xB7 ${esc(p.special)}`:""}</td><td><code>${esc(p.fromTemplateId)}</code>${p.toTemplateId?` \u2192 <code>${esc(p.toTemplateId)}</code>`:""}</td><td>${esc(p.note)}</td></tr>`).join("");return`
      <div class="mastery-v0996-review" style="overflow:auto;height:100%">
        <p>Dry-run report (${esc(r.generatedAt)}). Nothing has been changed yet. State: <strong>${esc(r.state||"pending")}</strong>.</p>
        <div class="flexrow" style="gap:0.5em;margin-bottom:0.5em">
          <button type="button" data-action="refresh">Refresh</button>
          <button type="button" data-action="export">Export report (Markdown)</button>
          <button type="button" data-action="backup">Download backup (JSON)</button>
          <button type="button" data-action="apply" class="default">Apply after review\u2026</button>
        </div>
        <h3>Owned powers (${r.items.length})</h3>
        <table style="width:100%;font-size:12px">
          <thead><tr><th>Action</th><th>Actor</th><th>Item</th><th>PL \xB7 Special</th><th>Template</th><th>Values at PL</th><th>Note</th></tr></thead>
          <tbody>${rows||'<tr><td colspan="7">None</td></tr>'}</tbody>
        </table>
        <h3>Artifact picks (${r.artifactPicks.length})</h3>
        <table style="width:100%;font-size:12px">
          <thead><tr><th>Action</th><th>Owner</th><th>Artifact</th><th>Pick</th><th>Template</th><th>Note</th></tr></thead>
          <tbody>${picks||'<tr><td colspan="6">None</td></tr>'}</tbody>
        </table>
        ${infoList("Zone Root (documented only)",r.zoneRoot)}
        ${infoList("Actors without an Attack Power",r.actorsWithoutAttackPower)}
      </div>`}};function openActivesV0996Review(report){if(!game.user?.isGM)return null;let app=new ActivesV0996ReviewDialog(report);return app.render?.(!0),app}__name(openActivesV0996Review,"openActivesV0996Review");export{ActivesV0996ReviewDialog,openActivesV0996Review};
//# sourceMappingURL=actives-v0996-review-dialog-NQZGPAOT.js.map
