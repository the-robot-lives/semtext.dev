import{d as o,s as n,A as a,b as r}from"./shared-Bb_sVdqG.js";import{C as c}from"./cached-embed-Cg1SsQFY.js";import{s as g}from"./sig-link-B7QBd320.js";import"./mkelem-BhCjU7kc.js";function h(s){if(!s||typeof s!="object")return null;const t=s;return!Array.isArray(t.columns)&&!Array.isArray(t.rows)?null:t}class d extends c{renderChrome(t){const e=h(t),m=g({query:n(this,"query"),range:n(this,"range"),env:n(this,"env")});return r`
      <div class="semext-sig-card">
        ${e?.title?r`<h3 class="semext-sig-title">${e.title}</h3>`:a}
        ${e&&Array.isArray(e.columns)&&Array.isArray(e.rows)&&e.rows.length?r`
              <table class="semext-sig-table">
                <thead>
                  <tr>${e.columns.map(i=>r`<th>${i}</th>`)}</tr>
                </thead>
                <tbody>
                  ${e.rows.map(i=>r`<tr>${i.map(l=>r`<td>${String(l)}</td>`)}</tr>`)}
                </tbody>
              </table>
            `:a}
        <p class="semext-sig-linkline">
          <a class="semext-sig-link" href=${m} target="_blank" rel="noopener">Open in SigNoz</a>
        </p>
      </div>
    `}}o("semext-sig-metrics",d);
