import{S as p,b as t,d as s}from"./shared-YqiOmXWn.js";class i extends p{static{this.properties={primary:{type:Boolean,reflect:!0}}}constructor(){super(),this.primary=!1}updated(){this.afterParse("primary",()=>{this.primary?this.setAttribute("data-primary",""):this.removeAttribute("data-primary")})}render(){const r=Array.from(this.querySelectorAll("mode[type]"));return t`${r.map(a=>{const e=a.getAttribute("type");return t`<span
        class="npl-mode-chip${this.primary?" npl-mode-chip-primary":""}"
        data-type="${e}"
        >${e}</span
      >`})}`}}s("npl-mode",i);
