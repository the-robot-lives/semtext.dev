import{d,s as o,A as p,b as i}from"./shared-Bb_sVdqG.js";import{C as h}from"./cached-embed-Cg1SsQFY.js";import"./mkelem-BhCjU7kc.js";const u="semtext:cache:start semext-media-prompt",f="semtext:cache:end semext-media-prompt";class x extends h{renderChrome(m){const[s]=this.#t();this.setAttribute("data-semext-cache-region",s>0?"filled":"empty");const a=(o(this,"model")??"").trim(),r=(o(this,"aspect")??"").trim(),e=(o(this,"assets-dir")??"").trim(),t=Array.isArray(m?.output?.assets)?m.output.assets.length:null;return i`
      <div class="semext-media-prompt-chrome">
        ${a||r||e?i`<p class="semext-media-prompt-params">
              ${a?i`<span class="semext-media-prompt-param">${a}</span>`:p}
              ${r?i`<span class="semext-media-prompt-param">${r}</span>`:p}
              ${e?i`<code class="semext-media-prompt-dir">${e}</code>`:p}
            </p>`:p}
        ${s>0?i`<p class="semext-media-prompt-state">Output cache region — ${s} authored asset${s===1?"":"s"}${t!==null?` (manifest: ${t})`:""}</p>`:i`<p class="semext-media-prompt-empty">Output not generated yet — the refresh CLI fills this region.</p>`}
      </div>
    `}#t(){const m=(o(this,"key")??"").trim(),s=this.childNodes,a=(e,t)=>e===t?!0:!!m&&e.startsWith(t)&&e.slice(t.length).trim()===m;let r=-1;for(let e=0;e<s.length;e++){const t=s[e];if(t.nodeType!==8)continue;const n=(t.nodeValue??"").trim();if(r<0)a(n,u)&&(r=e);else if(a(n,f))return this.#e(s,r+1,e)}return r>=0?this.#e(s,r+1,s.length):[0,!1]}#e(m,s,a){const r="a, img, [data-semext-asset]";let e=0;for(let t=s;t<a;t++){const n=m[t];if(n.nodeType!==1)continue;const c=n;if(c.matches(r))e+=1;else{const l=c.querySelectorAll(r);e+=l.length?l.length:c.querySelectorAll("li").length}}return[e,!0]}}d("semext-media-prompt",x);
