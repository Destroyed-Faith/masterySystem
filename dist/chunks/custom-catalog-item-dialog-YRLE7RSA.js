import{createCustomCatalogItem}from"./chunk-BF3DZ3BP.js";import"./chunk-ZECJOQ5O.js";import"./chunk-D7JDOTLO.js";import"./chunk-I4CULMQA.js";import"./chunk-V4H7ATCD.js";import"./chunk-Y67PYZA4.js";import{listMundaneItemIconChoices}from"./chunk-S2A33RBA.js";import{__name}from"./chunk-IKRHDPD7.js";function esc(text){return String(text||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;")}__name(esc,"esc");function loc(key,fallback){let raw=globalThis.game?.i18n?.localize?.(`MASTERY.customCatalog.${key}`);return raw&&raw!==`MASTERY.customCatalog.${key}`?raw:fallback}__name(loc,"loc");async function openCustomCatalogItemDialog(options={}){let g=globalThis,DialogCtor=g.Dialog;if(typeof DialogCtor!="function")return;let icons=listMundaneItemIconChoices(),selectedImg=icons[0]?.path||"icons/svg/item-bag.svg",isGM=!!g.game?.user?.isGM,hasActor=!!options.actor,iconButtons=icons.map((icon,i)=>`<button type="button" class="ms-custom-catalog-icon-btn${i===0?" is-selected":""}" data-icon-path="${esc(icon.path)}" title="${esc(icon.label)}" aria-label="${esc(icon.label)}" aria-pressed="${i===0?"true":"false"}">
        <img src="${esc(icon.path)}" alt="" />
      </button>`).join("");await new Promise(resolve=>{new DialogCtor({title:loc("title","New Equipment Item"),content:`<form class="ms-custom-catalog-dialog">
        <p class="ms-custom-catalog-lead">${esc(loc("lead","Create a normal gear item."))}</p>
        <label class="ms-custom-catalog-field">
          <span>${esc(loc("name","Name"))}</span>
          <input type="text" class="js-custom-item-name" maxlength="80" required placeholder="${esc(loc("namePlaceholder","e.g. Travel Lantern"))}"  name="ms-js-custom-item-name" form="ms-ui-only"/>
        </label>
        <label class="ms-custom-catalog-field">
          <span>${esc(loc("description","Description"))}</span>
          <textarea class="js-custom-item-description" rows="3" placeholder="${esc(loc("descriptionPlaceholder","What it looks like\u2026"))}" name="ms-js-custom-item-description" form="ms-ui-only"></textarea>
        </label>
        <label class="ms-custom-catalog-field">
          <span>${esc(loc("effect","What it does"))}</span>
          <textarea class="js-custom-item-effect" rows="2" placeholder="${esc(loc("effectPlaceholder","Optional rules note\u2026"))}" name="ms-js-custom-item-effect" form="ms-ui-only"></textarea>
        </label>
        <fieldset class="ms-custom-catalog-icons">
          <legend>${esc(loc("icon","Icon"))}</legend>
          <div class="ms-custom-catalog-icon-grid">${iconButtons}</div>
        </fieldset>
        <div class="ms-custom-catalog-options">
          ${isGM?`<label class="ms-custom-catalog-check"><input type="checkbox" class="js-custom-item-world" checked  name="ms-js-custom-item-world" form="ms-ui-only"/> <span>${esc(loc("addToWorld","Add to General Items Storage (shared catalog)"))}</span></label>`:""}
          ${hasActor?`<label class="ms-custom-catalog-check"><input type="checkbox" class="js-custom-item-give"${isGM?"":" checked"}  name="ms-js-custom-item-give" form="ms-ui-only"/> <span>${esc(loc("giveToActor","Also give a copy to this character"))}</span></label>`:""}
        </div>
      </form>`,buttons:{create:{icon:'<i class="fas fa-plus"></i>',label:loc("create","Create"),callback:__name(async html=>{let root=g.$(html),name=String(root.find(".js-custom-item-name").val()||"").trim(),description=String(root.find(".js-custom-item-description").val()||""),effect=String(root.find(".js-custom-item-effect").val()||""),addToWorldCatalog=isGM?!!root.find(".js-custom-item-world").prop("checked"):!1,giveToActor=!!root.find(".js-custom-item-give").prop("checked")?options.actor:null;if(!name){g.ui?.notifications?.warn?.(loc("nameRequired","Name is required."));return}if(!addToWorldCatalog&&!giveToActor){g.ui?.notifications?.warn?.(loc("needTarget","Choose the shared catalog and/or give to this character."));return}let result=await createCustomCatalogItem({name,description,effect,img:selectedImg,addToWorldCatalog,giveToActor});if(!(!result.worldItem&&!result.actorItem))try{await options.onCreated?.()}catch{}},"callback")},cancel:{label:loc("cancel","Cancel")}},default:"create",close:__name(()=>resolve(),"close"),render:__name(html=>{let root=g.$(html);root.find(".ms-custom-catalog-icon-btn").on("click",ev=>{ev.preventDefault();let btn=ev.currentTarget,path=String(btn.dataset.iconPath||"");path&&(selectedImg=path,root.find(".ms-custom-catalog-icon-btn").removeClass("is-selected").attr("aria-pressed","false"),g.$(btn).addClass("is-selected").attr("aria-pressed","true"))})},"render")}).render(!0)})}__name(openCustomCatalogItemDialog,"openCustomCatalogItemDialog");export{openCustomCatalogItemDialog};
//# sourceMappingURL=custom-catalog-item-dialog-YRLE7RSA.js.map
