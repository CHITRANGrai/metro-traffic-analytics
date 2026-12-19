"use strict";
const $ = s => document.querySelector(s);
const make = (tag, text, cls) => {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (cls) element.className = cls;
  return element;
};
let cfg, rows, selected, plot, view = "overview", page = 0, sort, direction = 1;
const filters = new Map();
const fmt = (x, style) => x == null ? "—" : x.toLocaleString("en-US", {
  style: style === "p" ? "percent" : "decimal",
  maximumFractionDigits: style === "i" ? 0 : 2
});
const metric = (data, i) => {
  if (!data.length) return null;
  const [, op, field] = cfg.metrics[i];
  if (op === "COUNT") return data.length;
  if (op === "DIV") {
    const den = metric(data, field[1]);
    return den ? metric(data, field[0]) / den : null;
  }
  const sum = data.reduce((s, r) => s + r[field], 0);
  return op === "SUM" ? sum : sum / data.length;
};
function grouped(data, field, i) {
  const groups = new Map();
  for (const r of data) {
    if (!groups.has(r[field])) groups.set(r[field], []);
    groups.get(r[field]).push(r);
  }
  return [...groups].map(([label, items]) => ({label, value: metric(items, i), count: items.length}))
    .filter(d => d.value != null).sort((a,b) => String(a.label).localeCompare(String(b.label)));
}
function choose(field, val) {
  const el = filters.get(field);
  el.value = el.value === String(val) ? "" : val;
  page = 0;
  render();
}
function cards() {
  const kpis = $("#kpis");
  kpis.replaceChildren();
  const county = cfg.key === "County";
  const periods = [...new Set(selected.map(r => r[cfg.period]))].sort();
  const [prev,last] = periods.slice(-2);
  for (let i=0; i<4; i++) {
    const [name,,,style] = cfg.metrics[i];
    const value = metric(selected,i);
    const box = make("div",undefined,"kpi");
    const caption = make("small");
    const diff = (x,y) => {
      if (x == null || y == null) return "—";
      const d = x-y;
      return (d > 0 ? "+" : "") + (style==="p" ? fmt(100*d,"d")+" pp" : fmt(d,style));
    };
    if (county) {
      caption.append(make("b",diff(value,cfg.medians[i]))," vs county median");
    } else if (last) {
      const current = metric(selected.filter(r=>r[cfg.period]===last),i);
      const earlier = metric(selected.filter(r=>r[cfg.period]===prev),i);
      caption.append(make("b",diff(current,earlier)),` · ${last} vs ${prev}`);
    } else caption.textContent = "Single period selected";
    box.append(make("label",name),make("strong",fmt(value,style)),caption);
    kpis.append(box);
  }
}
function map(states) {
  const positions = [
    "AK . . . . . . . . . . ME",
    ". . . . . . . . . VT NH .",
    "WA ID MT ND MN WI . MI NY MA RI .",
    "OR NV WY SD IA IL IN OH PA NJ CT .",
    "CA UT CO NE MO KY WV VA MD DE . .",
    ". AZ NM KS AR TN NC SC DC . . .",
    ". . . OK LA MS AL GA . . . .",
    "HI . . TX . . . . FL . . ."
  ];
  const tiles = make("div",undefined,"tiles");
  const byName = new Map(states.map(d=>[d.label,d]));
  const min = Math.min(...states.map(d=>d.value)), max = Math.max(...states.map(d=>d.value));
  positions.forEach((line,y)=>line.split(" ").forEach((code,x)=>{
    if (code === ".") return;
    const d = byName.get(code);
    const cell = make(d ? "button" : "span",code,d ? "" : "missing");
    cell.style.gridArea = `${y+1} / ${x+1}`;
    if (d) {
      const t = max===min ? .7 : (d.value-min)/(max-min);
      cell.style.background = `rgb(${212*(1-t)},${238-155*t},${233-160*t})`;
      cell.style.color = t>.58 ? "white" : "#092423";
      cell.title = `${code} · ${fmt(d.value,"p")} mean diabetes · ${d.count} counties`;
      cell.setAttribute("aria-label",cell.title);
      cell.onclick = ()=>choose("State",code);
    } else cell.title = "No records in selection";
    tiles.append(cell);
  }));
  const key = make("div",undefined,"tilekey");
  key.append(fmt(min,"p"),make("i"),fmt(max,"p")," · Gray: no data");
  $("#graph").append(tiles,key);
}
function chart(data,field,i) {
  const color = k => getComputedStyle(document.documentElement).getPropertyValue(k).trim();
  const style = cfg.metrics[i][3];
  const line = view==="overview" && ["Covid","Metro"].includes(cfg.key);
  plot = echarts.init($("#graph"),null,{renderer:"svg"});
  plot.setOption({
    animationDuration:300,grid:{left:9,right:14,top:20,bottom:10,containLabel:true},
    tooltip:{trigger:"axis",renderMode:"richText",confine:true,formatter:params=>{
      const d=data[params[0].dataIndex];
      return `${d.label}\n${cfg.metrics[i][0]}   ${fmt(d.value,style)}\n${fmt(d.count,"i")} ${cfg.grain}`;
    }},
    xAxis:{type:"category",data:data.map(d=>String(d.label)),axisTick:{show:false},
      axisLine:{lineStyle:{color:color("--line")}},axisLabel:{color:color("--muted"),hideOverlap:true,
        formatter:v=>field==="Date" ? (cfg.key==="Covid" ? v.slice(0,7) : v.slice(5)) : v}},
    yAxis:{type:"value",axisLabel:{color:color("--muted"),formatter:v=>style==="p" ? fmt(v,style) : Intl.NumberFormat("en",{notation:"compact"}).format(v)},
      splitLine:{lineStyle:{color:color("--line"),type:"dashed"}}},
    series:[{type:line?"line":"bar",data:data.map(d=>d.value),barMaxWidth:54,
      itemStyle:{color:color("--a"),borderRadius:[5,5,0,0]},symbolSize:8,
      lineStyle:{width:3},areaStyle:line?{opacity:.11}:undefined}]
  });
  plot.on("click",ev=>choose(field,data[ev.dataIndex].label));
}
function overview() {
  cards();
  const main = view==="overview";
  const field = main ? (cfg.key==="County" ? "State" : cfg.dims[0]) : cfg.breakdown;
  const i = main ? 0 : 1;
  const r = main ? 0 : 2;
  const by = main ? cfg.dims[1] : cfg.compare || "Size";
  const data = grouped(selected,field,i);
  $("#graph").replaceChildren();
  $("#chartTitle").textContent = main ? cfg.chart : cfg.metrics[i][0]+" by "+field.toLowerCase();
  $("#total").textContent = fmt(selected.length,"i")+" "+cfg.grain;
  $("#chartNote").textContent = main && cfg.key==="County" ? "Select a state to filter the report." : "Select a data point to filter the report.";
  if (!data.length) $("#graph").textContent="No results for this selection. Reset the filters to see all records.";
  else if (main && cfg.key==="County") map(data);
  else chart(data,field,i);
  const rank = grouped(selected,by,r).sort((a,b)=>b.value-a.value);
  $("#rankTitle").textContent=main ? cfg.rank : cfg.metrics[r][0]+" by "+by.toLowerCase();
  const limit = by === "Day" ? 7 : 6;
  $("#rankNote").textContent=(rank.length>limit ? `Top ${limit} · ` : "") +cfg.metrics[r][0]+" · Select a row to filter";
  $("#bars").replaceChildren();
  for (const d of rank.slice(0,limit)) {
    const item=make("button",undefined,"bar");
    if(limit===7)item.style.padding="0";
    const text=make("span",undefined,"line");
    text.append(make("span",by==="Day" ? String(d.label).replace(/^\d /,"") : d.label),make("b",fmt(d.value,cfg.metrics[r][3])));
    const track=make("span",undefined,"track");
    const fill=make("i");
    fill.style.width=(100*d.value/(rank[0].value || 1))+"%";
    track.append(fill);
    item.append(text,track);
    item.title=`${d.count} ${cfg.grain}`;
    item.onclick=()=>choose(by,d.label);
    $("#bars").append(item);
  }
}
function records() {
  const q=$("#search").value.trim().toLowerCase();
  const result=selected.filter(r=>!q || Object.values(r).some(v=>String(v).toLowerCase().includes(q)));
  result.sort((a,b)=>direction*(typeof a[sort]==="number" ? a[sort]-b[sort] : a[sort].localeCompare(b[sort])));
  const head=make("tr");
  for(const c of cfg.columns){
    const th=make("th");
    const btn=make("button",c+(sort===c?(direction===1?" ↑":" ↓"):""));
    btn.onclick=()=>{direction=sort===c?-direction:1;sort=c;page=0;records()};
    th.append(btn);head.append(th);
  }
  $("thead").replaceChildren(head);
  $("tbody").replaceChildren();
  for(const row of result.slice(page*15,page*15+15)){
    const tr=make("tr");
    for(const c of cfg.columns)tr.append(make("td",typeof row[c]==="number" ? fmt(row[c],cfg.pct.includes(c)?"p":"d") : row[c]));
    $("tbody").append(tr);
  }
  $("#rowCount").textContent=fmt(result.length,"i")+" matches";
  $("#page").textContent=`${result.length?page+1:0} / ${Math.ceil(result.length/15)}`;
  $("#prev").disabled=!page;
  $("#next").disabled=(page+1)*15>=result.length;
  $("#download").disabled=!result.length;
  $("#download").onclick=()=>{
    const quote=v=>`"${String(v).replaceAll('"','""')}"`;
    const lines=[cfg.columns.join(","),...result.map(r=>cfg.columns.map(c=>quote(r[c])).join(","))];
    const url=URL.createObjectURL(new Blob(["\uFEFF"+lines.join("\r\n")],{type:"text/csv;charset=utf-8"}));
    const a=make("a");a.href=url;a.download=cfg.key+"-selection.csv";a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
}
function render(){
  if(plot){plot.dispose();plot=null}
  const chosen=[...filters].filter(([,el])=>el.value);
  selected=rows.filter(row=>chosen.every(([k,el])=>String(row[k])===el.value));
  $("#summary").hidden=view==="records";
  $("#details").hidden=view!=="records";
  $("#reset").disabled=!chosen.length&&!$("#search").value;
  if(view==="records")records();else overview();
}
async function start(){
  const res=await fetch("report.json");
  if(!res.ok)throw Error(res.status);
  cfg=await res.json();
  rows=cfg.rows.map(row=>Object.fromEntries(cfg.columns.map((c,i)=>[c,row[i]])));
  delete cfg.rows;
  sort=cfg.detail;
  for(const c of cfg.dims){
    const el=make("select");
    el.setAttribute("aria-label",c);
    el.add(new Option("All · "+c,""));
    for(const v of [...new Set(rows.map(r=>r[c]))].sort())el.add(new Option(v,v));
    filters.set(c,el);$("#filters").append(el);
    el.onchange=()=>{page=0;render()};
  }
  $("#reset").onclick=()=>{filters.forEach(el=>el.value="");$("#search").value="";page=0;render()};
  document.querySelectorAll("nav button").forEach(btn=>btn.onclick=()=>{
    $("nav [aria-current]").removeAttribute("aria-current");
    btn.setAttribute("aria-current","page");view=btn.dataset.view;page=0;render();
  });
  $("#search").oninput=()=>{page=0;render()};
  $("#next").onclick=()=>{page++;records()};
  $("#prev").onclick=()=>{page--;records()};
  $("#theme").onclick=()=>{document.documentElement.classList.toggle("dark");render()};
  $("#method").textContent=cfg.method;
  cfg.insights.forEach(text=>$("#insights").append(make("p",text)));
  $("#report").hidden=false;
  render();
  $("#status").hidden=true;
  window.addEventListener("resize",()=>plot?.resize());
}
start().catch(e=>{$("#status").textContent="Unable to load the report. Please reload.";console.error(e)});
