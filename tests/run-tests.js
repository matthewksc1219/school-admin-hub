"use strict";
const fs=require("fs"),path=require("path"),vm=require("vm"),assert=require("assert");
const root=path.join(__dirname,"..");
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
let pass=0;const ok=(name,fn)=>{fn();pass++;console.log("✓",name);};
// extract core logic
const coreSrc=html.match(/<script id="core-logic">([\s\S]*?)<\/script>/)[1];
const sandbox={module:{exports:{}},console};vm.runInNewContext(coreSrc,sandbox);
const Core=sandbox.module.exports;
ok("feeTotals",()=>{const r=Core.feeTotals([{amount:120,paid:120,dueDate:"2999-01-01"},{amount:80,paid:30,dueDate:"2020-01-01"}]);
 assert.deepStrictEqual([r.due,r.paid,r.outstanding,r.overdue,r.count],[200,150,50,1,2]);});
ok("lunchStats",()=>{const r=Core.lunchStats([{date:"2026-01-01",className:"3A",option:"A",qty:20},{date:"2026-01-01",className:"3A",option:"素",qty:3,allergyNote:"x"},{date:"2026-01-02",className:"5B",option:"B",qty:9}],"2026-01-01");
 assert.strictEqual(r.total,23);assert.strictEqual(r.byOption.A,20);assert.strictEqual(r.byClass["3A"],23);assert.strictEqual(r.allergy,3);});
ok("activityStatus full/waitlist",()=>{const s=Core.activityStatus({capacity:2,enrolled:["a","b"],waitlist:["c"]});
 assert.strictEqual(s.full,true);assert.strictEqual(s.seatsLeft,0);assert.strictEqual(s.waitlist,1);});
ok("busOccupancy over capacity",()=>{const o=Core.busOccupancy({code:"R1",capacity:1},[{busRoute:"R1"},{busRoute:"R1"},{busRoute:"R2"}]);
 assert.strictEqual(o.riders,2);assert.strictEqual(o.over,true);});
ok("CSV escape + BOM",()=>{const csv=Core.toCSV(["a","b"],[["x,y",'q"z']]);assert.ok(csv.startsWith("\ufeff"));assert.ok(csv.includes('"x,y"'));assert.ok(csv.includes('"q""z"'));});
ok("stripSecrets removes keys/pin/agents",()=>{const c=Core.stripSecrets({data:{x:1},agents:[{key:"k"}],pinHash:"h",nested:{apiKey:"k2",keep:2}});
 assert.ok(!("agents" in c)&&!("pinHash" in c)&&!("apiKey" in c.nested)&&c.nested.keep===2);});
ok("versionCompare",()=>{assert.strictEqual(Core.versionCompare("1.1.0","1.0.0"),1);assert.strictEqual(Core.versionCompare("1.0.0","1.0.0"),0);assert.strictEqual(Core.versionCompare("0.9.9","1.0.0"),-1);});
ok("role permissions",()=>{assert.ok(Core.canEdit("admin","fees"));assert.ok(Core.canEdit("teacher","notices"));assert.ok(!Core.canEdit("teacher","fees"));
 assert.ok(Core.canEdit("office","bus"));assert.ok(!Core.canEdit("viewer","notices"));});
// i18n parity: extract I18N object keys per language
const i18nSrc=html.match(/const I18N=(\{[\s\S]*?\n\});\nconst PROVIDERS/)[1];
const i18n=vm.runInNewContext("("+i18nSrc+")");
ok("i18n trilingual parity",()=>{const langs=Object.keys(i18n);assert.deepStrictEqual(langs.sort(),["en","zh-Hans","zh-Hant"]);
 const base=Object.keys(i18n["zh-Hant"]).sort();
 for(const l of langs)assert.deepStrictEqual(Object.keys(i18n[l]).sort(),base,l);
 console.log("  i18n keys per language:",base.length);});
ok("required features present",()=>{for(const s of["notices","fees","bus","lunch","templates","activities","students","reports","settings",
 "localStorage","永不賣廣告","只紀錄","唔自動發送","Ollama","LM Studio","version.json","serviceWorker","speechSynthesis","copyTemplate","exportModuleCSV"])
 assert.ok(html.includes(s),"missing "+s);});
ok("no ads/trackers/payment gateway",()=>{for(const s of["googletagmanager","google-analytics","adsbygoogle","stripe.com","paypal","fbq("])
 assert.ok(!html.toLowerCase().includes(s),"found "+s);});
ok("AI cap 5 + local-first providers",()=>{assert.ok(html.includes("agents.length>=5"));for(const s of["Jan","GPT4All","llama.cpp","Groq","OpenRouter"])assert.ok(html.includes(s));});
ok("version files consistent",()=>{assert.strictEqual(fs.readFileSync(path.join(root,"VERSION"),"utf8").trim(),"1.0.0");
 assert.strictEqual(JSON.parse(fs.readFileSync(path.join(root,"version.json"),"utf8")).version,"1.0.0");
 assert.ok(html.includes('APP_VERSION="1.0.0"'));});
ok("PWA manifest + icon + sw",()=>{const m=JSON.parse(fs.readFileSync(path.join(root,"manifest.webmanifest"),"utf8"));
 assert.strictEqual(m.display,"standalone");assert.ok(fs.readFileSync(path.join(root,"icon.svg"),"utf8").includes("<svg"));
 assert.ok(fs.readFileSync(path.join(root,"sw.js"),"utf8").includes("schooladmin-hub-v1.0.0"));});
ok("docs exist",()=>{for(const f of["README.md","docs/產品比較與平台建議.md","docs/私隱與使用守則.md",".github/workflows/ci.yml"])
 assert.ok(fs.existsSync(path.join(root,f)),f);});
console.log(`\nAll ${pass} tests passed.`);
