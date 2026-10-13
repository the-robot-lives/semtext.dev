import{S as r,n as e,b as n,d as p}from"./shared-YqiOmXWn.js";class h extends r{static{this.properties={name:{type:String,reflect:!0},type:{type:String,reflect:!0},version:{type:String,reflect:!0},extends:{type:String,reflect:!0}}}constructor(){super(),this.name="",this.type="",this.version="",this.extends=""}updated(){const t=this.querySelector(":scope > .npl-agent-header");t&&t!==this.firstElementChild&&this.insertBefore(t,this.firstChild),this.afterParse("name",()=>this.setAttribute("data-name",this.name)),this.afterParse("type",()=>this.setAttribute("data-type",this.type)),this.afterParse("version",()=>this.setAttribute("data-version",this.version)),this.afterParse("extends",()=>this.setAttribute("data-extends",this.extends))}render(){const t=e(this,"name",this.name),i=e(this,"type",this.type),a=e(this,"version",this.version),s=e(this,"extends",this.extends);return n`<div class="npl-agent-header">
      <span class="npl-agent-name">${t}</span>
      <span class="npl-agent-type">${i}</span>
      <span class="npl-agent-version">${a}</span>
      ${s?n`<span class="npl-agent-extends">${s}</span>`:""}
    </div>`}}p("npl-agent",h);
