import{S as n,n as a,A as r,b as s,d as l}from"./shared-YqiOmXWn.js";const i=":scope > .npl-mood-tone, :scope > .npl-mood-context, :scope > .npl-mood-approach";class p extends n{static{this.properties={mood:{type:String,reflect:!0}}}#t=!1;constructor(){super(),this.mood=""}updated(){this.afterParse("mood",()=>this.setAttribute("data-mood",this.mood)),this.#e()}render(){const[e="",...t]=a(this,"mood",this.mood).trim().split(/\s+/),o=t.join(" ");return s`
      <span class="npl-mood-chip">
        <span class="npl-mood-emoji">${e}</span
        >${o?s` <span class="npl-mood-qualifier">${o}</span>`:r}
      </span>
    `}#e(){if(this.querySelector(".npl-mood-detail"))return;const e=Array.from(this.querySelectorAll(i));if(e.length===0){this.#t||(this.#t=!0,this.whenChildrenReady(i).then(()=>{this.#t=!1,this.requestUpdate()}));return}const t=document.createElement("div");t.className="npl-mood-detail",this.appendChild(t);for(const o of e)t.appendChild(o)}}l("npl-mood",p);
