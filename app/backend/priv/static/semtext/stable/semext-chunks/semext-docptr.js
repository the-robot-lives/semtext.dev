import{d as f,s as p,b as i,A as o}from"./shared-Bb_sVdqG.js";import{C as u}from"./cached-embed-Cg1SsQFY.js";import"./mkelem-BhCjU7kc.js";function h(s){if(!s||typeof s!="object")return[];const t=s.pointers??s;return Array.isArray(t)?t.filter(e=>!!e&&typeof e=="object"):typeof t=="object"?Object.entries(t).map(([e,n])=>n&&typeof n=="object"?{uuid:e,...n}:null).filter(e=>e!==null):[]}function x(s){if(!s)return"";const t=s.match(/[〚[][^:亭\]]*[:：]([^\]〛]+)[\]〛]/);return t?t[1]:s}class $ extends u{renderChrome(t){const e=(p(this,"uuid")??"").trim(),n=(p(this,"token")??"").trim(),a=(p(this,"marker")??"").trim(),l=(p(this,"file")??"").trim();let c=h(t);l&&(c=c.filter(r=>(r.file_path??"")===l));const m=e&&c.filter(r=>(r.uuid??"")===e)||a&&c.filter(r=>(r.marker??"")===a)||n&&c.filter(r=>x(r.marker)===n)||c,d=m.length>0?m:e||a||n?[]:c;return d.length===0?i`<p class="semext-docptr-missing">Pointer not in the cached snapshot.</p>`:i`${d.map(r=>this.card(r))}`}card(t){const e=[t.file_path??"",t.line!==void 0?String(t.line):""].filter(Boolean).join(":");return i`
      <div class="semext-docptr-card">
        <p class="semext-docptr-locator">${e||"unlocated"}</p>
        <div class="semext-docptr-meta">
          ${t.kind?i`<span class="semext-docptr-kind">${t.kind}</span>`:o}
          ${t.class?i`<span class="semext-docptr-class">${t.class}</span>`:o}
          ${t.function_name?i`<code class="semext-docptr-fn">${t.function_name}</code>`:o}
          ${t.marker?i`<span class="semext-docptr-marker">${t.marker}</span>`:o}
        </div>
        ${t.description?i`<p class="semext-docptr-desc">${t.description}</p>`:o}
        ${t.snippet?i`<pre class="semext-docptr-snippet"><code>${t.snippet}</code></pre>`:o}
      </div>
    `}}f("semext-docptr",$);
