/*
 * npl-lazy.js — npl-* components, on demand (spec v0.6).
 *
 * Pair with semtext.css: this script scans the whole document for npl-*
 * tags (a wrapper is welcome but not required) and imports only the
 * component chunks the build-time manifest maps those tags to — components
 * not on the page never download. Elements sit in the :not(:defined) base
 * box until their chunk arrives; a failed chunk leaves a role="alert" note
 * on its elements and never blocks the other chunks. Class-form aliases
 * are not tags and never trigger a load.
 *
 * Surface contract: embed with <script type="module" src="…"> — the
 * loader resolves its chunks against import.meta.url, which only exists
 * in a module context; a classic script fails to parse. Dynamic import
 * also needs a server — this script does not work from file://. For
 * saved single-file documents use npl.js,
 * the full bundle, which has no runtime imports.
 */
const i=/^(?:sem|npl)-[a-z0-9]+(?:-[a-z0-9]+)*$/;function d(n,e=i){return e.test(n)}function h(n,e=i){const t=[];d(n.localName,e)&&t.push(n);for(const l of n.querySelectorAll("*"))d(l.localName,e)&&t.push(l);return t}function f(n,e){return Object.prototype.hasOwnProperty.call(e,n)?e[n]:null}function k(n,e,t=i){const l=new Map;function a(o){let s=l.get(o);return s||(s=Promise.resolve().then(()=>e(o)),l.set(o,s)),s}async function u(o){const s=new Map;for(const r of h(o,t)){const c=f(r.localName,n);if(!c)continue;const p=s.get(r.localName);p?p.els.push(r):s.set(r.localName,{chunk:c,els:[r]})}await Promise.all([...s].map(async([r,{chunk:c,els:p}])=>{try{await a(c)}catch{for(const m of p)j(m,r)}}))}return{hydrate:u}}function j(n,e){if(n.hasAttribute("data-sem-lazy-error"))return;n.setAttribute("data-sem-lazy-error",e);const t=n.ownerDocument;if(!t)return;const l=t.createElement("div");l.className="sem-lazy-error",l.setAttribute("role","alert"),l.textContent=`SemText: the "${e}" component failed to load; this block stays plain text.`,n.appendChild(l)}function y(n,e){const t=k(n,e.importChunk??b,e.pattern),l=new MutationObserver(a=>{for(const u of a)for(const o of u.addedNodes)o.nodeType===Node.ELEMENT_NODE&&t.hydrate(o)});return t.hydrate(document.documentElement),l.observe(document.documentElement,{childList:!0,subtree:!0}),t}function b(n){return import(new URL(n,import.meta.url).href)}function g(n){document.readyState==="loading"?document.addEventListener("DOMContentLoaded",n,{once:!0}):n()}const v={"npl-agent":"npl-chunks/npl-agent.js","npl-artifact":"npl-chunks/npl-artifact.js","npl-cot":"npl-chunks/npl-cot.js","npl-critique":"npl-chunks/npl-critique.js","npl-declaration":"npl-chunks/npl-declaration.js","npl-directive":"npl-chunks/npl-directive.js","npl-example":"npl-chunks/npl-example.js","npl-flag":"npl-chunks/npl-flag.js","npl-flags":"npl-chunks/npl-flags.js","npl-hormones":"npl-chunks/npl-hormones.js","npl-intent":"npl-chunks/npl-intent.js","npl-mindread":"npl-chunks/npl-mindread.js","npl-mode":"npl-chunks/npl-mode.js","npl-mood":"npl-chunks/npl-mood.js","npl-poa":"npl-chunks/npl-poa.js","npl-ref":"npl-chunks/npl-ref.js","npl-rubric":"npl-chunks/npl-rubric.js","npl-section":"npl-chunks/npl-section.js","npl-thought":"npl-chunks/npl-thought.js","npl-vos":"npl-chunks/npl-vos.js"};g(()=>y(v,{pattern:/^npl-/}));
