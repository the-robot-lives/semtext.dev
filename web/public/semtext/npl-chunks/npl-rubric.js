import{S as m,n,b as i,A as o,d as f}from"./shared-YqiOmXWn.js";const h=":scope > :is(npl-criterion, .npl-criterion)",b=":scope > :is(npl-overall-score, .npl-overall-score)";function a(c){if(c===null)return null;const t=c.trim();if(t==="")return null;const e=Number(t);return Number.isFinite(e)?e:null}class g extends m{static{this.properties={title:{type:String,reflect:!0}}}#e=null;#t=null;#r=!1;constructor(){super(),this.title=""}updated(){this.afterParse("title",()=>this.setAttribute("data-title",this.title)),!(this.#e!==null||this.#r)&&(this.#r=!0,this.whenChildrenReady(h).then(()=>this.#s()),this.afterParse("collect",()=>this.#s()))}#s(){if(this.#e!==null)return;this.#r=!1;const t=this.querySelector(b),e=Array.from(this.querySelectorAll(h)).map(r=>{const l=n(r,"weight"),s=n(r,"score");return{name:n(r,"name")??(r.textContent||"").trim(),weight:l??"",score:s??"",weightNum:a(l),scoreNum:a(s)}});Array.from(this.querySelectorAll(h)).forEach(r=>r.setAttribute("hidden","")),t?.setAttribute("hidden","");const p=t?a(n(t,"value")??(t.textContent||"").trim()):null;if(p!==null)this.#t={value:p,source:"stated"};else{const r=e.filter(s=>s.weightNum!==null&&s.scoreNum!==null),l=r.reduce((s,u)=>s+u.weightNum,0);if(l!==0){const s=r.reduce((u,d)=>u+d.weightNum*d.scoreNum,0);this.#t={value:s/l,source:"computed"}}}this.#e=e,this.requestUpdate()}render(){return this.#e===null?i``:this.#e.length===0&&!this.title&&this.#t===null?i``:i`
      <table class="npl-rubric-table">
        ${this.title?i`<caption class="npl-rubric-title">${this.title}</caption>`:o}
        <thead>
          <tr>
            <th scope="col">Criterion</th>
            <th scope="col">Weight</th>
            <th scope="col">Score</th>
          </tr>
        </thead>
        <tbody>
          ${this.#e.map(t=>this.#i(t))}
        </tbody>
        <tfoot>
          <tr class="npl-rubric-overall" data-source=${this.#t?.source??"none"}>
            <th scope="row">
              Overall
              ${this.#t?i`<span class="npl-rubric-source">(${this.#t.source})</span>`:o}
            </th>
            <td colspan="2" class="npl-rubric-overall-value">
              ${this.#t?String(this.#t.value):"—"}
            </td>
          </tr>
        </tfoot>
      </table>
    `}#i(t){const e=[];return t.weightNum===null&&e.push("no numeric weight"),t.scoreNum===null&&e.push("no numeric score"),i`
      <tr class="npl-rubric-criterion" data-excluded=${e.length?e.join("; "):o}>
        <th scope="row">
          ${t.name}
          ${e.length?i`<span class="npl-rubric-flag">ignored — ${e.join("; ")}</span>`:o}
        </th>
        <td>${t.weight||"—"}</td>
        <td>${t.score||"—"}</td>
      </tr>
    `}}f("npl-rubric",g);
