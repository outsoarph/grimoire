import test from "node:test";
import assert from "node:assert/strict";
import { canonicalAuthorityDigest, parseAuthorityRecord, evaluateCapabilityAuthority, revalidateAuthorityFence, AUTHORITY_GATES } from "../../packages/core/src/capability-authority.ts";
test("PC-RR03-AC05 canonical set encoding and strict decoded duplicate rejection",()=>{
 const a={...grant,artifactIdentity:[ref("artifact"),ref("other")]};
 const b={...a,artifactIdentity:[...a.artifactIdentity].reverse()};
 assert.equal(canonicalAuthorityDigest(a),canonicalAuthorityDigest(b));
 assert.notEqual(canonicalAuthorityDigest(a),canonicalAuthorityDigest({...a,expiresAt:"2026-12-24T00:00:00Z"}));
 assert.throws(()=>canonicalAuthorityDigest({...a,active:true}));
 assert.throws(()=>canonicalAuthorityDigest({...a,permissions:{context:[scope("one"),{...scope("one"),scopeRef:ver("other")}]}}));
 assert.throws(()=>parseAuthorityRecord(Buffer.from('{"a":"x","\\u0061":"y"}')));
 assert.throws(()=>canonicalAuthorityDigest({x:1}));
});
test("PC-03-AC02 authority gates independent and missing request denies",()=>{
 assert.equal(new Set(AUTHORITY_GATES).size,10);
 const r=evaluateCapabilityAuthority(null,null,null);
 assert.notEqual(r.status,"AUTHORIZED");assert.equal(r.decision,null);
 assert.equal(revalidateAuthorityFence(null,null,null).allowed,false);
});
import {authorityRecordSchemas,validateAuthorityRecord,AUTHORITY_CATEGORIES} from "../../packages/core/src/capability-authority.ts";
import {readFileSync} from "node:fs";
const ref=(path:string,d="a")=>({source:{repository:"github.com/example/repo",commit:"a".repeat(40),path},integrity:{algorithm:"sha256",digest:d.repeat(64)}});
const ver=(path:string)=>({...ref(path),version:"v1"});
const proof=(n:string)=>({evidenceId:n,digest:"b".repeat(64)});
const person=(n:string,kind="human")=>({kind,principalId:n,identityRef:ref(n)});
const issuer=person("owner"),subject=person("worker","agent");
const projectScope={projectId:"project",projectRef:ref("project")},taskScope={kind:"task",taskId:"task",taskRef:ref("task")};
const operationScope={gate:"HUMAN_ACCEPTANCE",actionId:"review",targetRefs:[ref("artifact")]},policyRef=ver("policy");
const grant={schemaVersion:"1",authorizationId:"grant",authoritySource:"human",authorizedBy:issuer,authorizedSubject:subject,approvalEvidenceRef:proof("approve"),projectScope,taskScope,operationScope,artifactIdentity:[ref("artifact")],policyRef,permissions:{},constraints:{constraintRef:ver("constraints")},delegationPolicy:{allowed:false,remainingDepth:"0",allowedSubjects:[]},issuedAt:"2026-12-21T00:00:00Z",validFrom:"2026-12-21T00:00:00Z",expiresAt:"2026-12-23T00:00:00Z"};
const entry=(record:any)=>({record,grantDigest:canonicalAuthorityDigest(record)});
const grantRef=(g:any)=>({authorizationId:g.authorizationId,grantDigest:canonicalAuthorityDigest(g)});
const request={schemaVersion:"1",requestId:"request",subject,projectScope,taskScope,operationScope,artifactIdentity:[ref("artifact")],policyRef,permissions:{},authorizationRef:grantRef(grant)};
const snapshot=(grants:any[]=[grant],extra:any={})=>{const payload={schemaVersion:"1",authorityStateId:"state",revision:"1",previousStateDigest:null,policyRef,grants:grants.map(entry),revocations:[],supersessions:[],authorityEvents:[proof("approve")],...extra};return {payload,stateDigest:canonicalAuthorityDigest(payload)}};
const empty=()=>Object.fromEntries(AUTHORITY_CATEGORIES.map(c=>[c,[]]));
function budgetObservation(chain:any[],restrictions:any,used="0",reserved="0",requested="1"){
 const scopes=["policy",...chain.map(g=>"grant."+g.authorizationId),...(!restrictions.nativeOnly?["declaration","runtime"]:[])];
 return {ref:proof("budget.observation"),ledgerRef:ver("synthetic.ledger"),bounds:scopes.flatMap(scopeId=>["resource","attempt"].map(kind=>({scopeId,counterId:kind,kind,unitRef:ver("unit."+kind),limit:"2",consumed:used,reserved,requested})))};
}
function fixture(s=snapshot(),override:any={}){
 let counter=0;const store=new Map,committed=new Set<string>();
 const port={head:()=>({stateRef:{authorityStateId:s.payload.authorityStateId,revision:s.payload.revision,stateDigest:s.stateDigest},history:[s],clock:"2026-12-22T00:00:00Z",previousClock:"2026-12-21T23:59:59Z",ref:proof("head")}),
 review:(kind:string,claim:any)=>({ref:proof("review."+ ++counter),result:"verified",claim}),
 normalize:()=>null,
 restrictions:()=>({layers:["host","protected-repository","project","task","workflow"].map(k=>({kind:k,allowed:empty(),prohibited:empty(),ref:proof(k)})),deadline:"2026-12-22T01:00:00Z",mode:"native",nativeOnly:true,dependencyLinked:false,ref:proof("restrictions")}),
 allocate:()=>({decisionId:"decision."+ ++counter,evidenceId:"evidence."+counter}),
 commitAudit:(d:any,e:any)=>{store.set(d.evidenceRef.evidenceId,structuredClone({decision:d,evidence:e}));return d.evidenceRef},
 readAudit:(r:any)=>store.get(r.evidenceId)??null,
 budgetObservation:(rq:any,chain:any[],restrictions:any)=>budgetObservation(chain,restrictions),
 commitBoundary:(claim:any)=>{
  const h=port.head(),f=claim.fence,ff=claim.freshFence;
  const current=port.restrictions(claim.request,[]);
  if(JSON.stringify(current)!==JSON.stringify(claim.restrictions))return null;
  if(h.clock>=claim.validUntil||h.stateRef.revision!==f.authorityRevision||h.stateRef.stateDigest!==f.authorityStateDigest||h.stateRef.authorityStateId!==f.authorityStateId||h.stateRef.revision!==ff.authorityRevision||!store.has(claim.decisionRef.evidenceId)||!store.has(claim.freshDecisionRef.evidenceId)||committed.has(f.decisionId))return null;
  committed.add(f.decisionId);
  return {ref:proof("boundary."+ ++counter),claim,result:"committed"};
 },...override};return port;
}
test("PC-RR03-AC02 closed grant/request and generated native schemas",()=>{
 assert.equal(validateAuthorityRecord("grant",grant),true);
 assert.equal(validateAuthorityRecord("grant",{...grant,active:true}),false);
 assert.equal(validateAuthorityRecord("request",{...request,subject:null}),false);
 assert.equal(validateAuthorityRecord("request",{...request,schemaVersion:"2"}),false);
 assert.deepEqual(JSON.parse(readFileSync(new URL("../../schemas/capability-authorization.schema.json",import.meta.url),"utf8")),authorityRecordSchemas.grant);
 assert.deepEqual(JSON.parse(readFileSync(new URL("../../schemas/capability-authority-decision.schema.json",import.meta.url),"utf8")),authorityRecordSchemas.decision);
});
test("synthetic independently reviewed native-only gate and audit/fence",()=>{
 const s=snapshot();const t=fixture(s);const result=evaluateCapabilityAuthority(request,s,t);
 assert.equal(result.status,"AUTHORIZED",result.reasonCode);assert.ok(result.evidence?.fence);assert.ok(validateAuthorityRecord("decision",result.decision));
 assert.equal(revalidateAuthorityFence(result,request,t).allowed,true);
 assert.equal(revalidateAuthorityFence(result,{...request,requestId:"other"},t).allowed,false);
 const bad={...t,commitBoundary:()=>null};assert.equal(revalidateAuthorityFence(result,request,bad).allowed,false);
});
test("PC-RR03-AC03,06,12,16,17 known deny, stale, terminal, missing and audit outcomes",()=>{
 const s=snapshot();
 const evaluate=(rq:any,st:any,tr:any)=>evaluateCapabilityAuthority(rq,st,tr);
 assert.equal(evaluate(request,s,null).status,"MISSING");
 assert.equal(evaluate(request,{...s,stateDigest:"0".repeat(64)},fixture(s)).status,"INVALID");
 assert.equal(evaluate({...request,operationScope:{...operationScope,gate:"INTEGRATION_AUTHORIZATION"}},s,fixture(s)).status,"DENIED");
 assert.equal(evaluate({...request,taskScope:{...taskScope,taskId:"other"}},s,fixture(s)).status,"DENIED");
 const expired={...grant,expiresAt:"2026-12-22T00:00:00Z"},ex=snapshot([expired]);assert.equal(evaluate({...request,authorizationRef:grantRef(expired)},ex,fixture(ex)).status,"EXPIRED");
 const rev=snapshot([grant],{revocations:[{authorizationRef:grantRef(grant),revokedAt:"2026-12-22T00:00:00Z",authorizedBy:issuer,approvalEvidenceRef:proof("revoked")}],authorityEvents:[proof("approve"),proof("revoked")]});assert.equal(evaluate(request,rev,fixture(rev)).status,"REVOKED");
 const sup=snapshot([grant],{supersessions:[{authorizationRef:grantRef(grant),supersededAt:"2026-12-22T00:00:00Z",authorizedBy:issuer,approvalEvidenceRef:proof("superseded")}],authorityEvents:[proof("approve"),proof("superseded")]});assert.equal(evaluate(request,sup,fixture(sup)).status,"SUPERSEDED");
 assert.equal(evaluate(request,s,fixture(s,{commitAudit:()=>null})).reasonCode,"AUDIT_UNAVAILABLE");
 assert.equal(evaluate(request,s,fixture(s,{review:()=>null})).status,"MISSING");
});
const scope=(n:string)=>({scopeId:n,scopeRef:ver(n)});
const atom=(n:string)=>({atomId:n,atomRef:ver(n)});
const categoryAtoms=(cat:string,values:any[])=>({...empty(),[cat]:values});
function layers(allow:Record<string,any[]>,deny=empty(),names=["host","protected-repository","project","task","workflow"]){return names.map(k=>({kind:k,allowed:allow,prohibited:k==="host"?deny:empty(),ref:proof(k)}))}
const normalize=(cat:string,sc:any)=>({definition:{schemaVersion:"1",scopeId:sc.scopeId,category:cat,atoms:[atom(sc.scopeId+".atom")]},atoms:[{schemaVersion:"1",atomId:sc.scopeId+".atom",category:cat,actionId:"review",resourceRef:ver(sc.scopeId+".resource")}],ref:proof("scope."+sc.scopeId)});
const restricted=(allow:any,deny=empty(),mode="native",nativeOnly=true)=>({layers:layers(allow,deny,nativeOnly?undefined:["host","protected-repository","project","task","workflow","declaration","mode","runtime"]),deadline:"2026-12-22T01:00:00Z",mode,nativeOnly,dependencyLinked:false,ref:proof("restrictions")});
test("PC-RR03-AC07/08 finite intersection, mandatory deny, no union or partial grant",()=>{
 const g={...grant,permissions:{context:[scope("one"),scope("two")]}},s=snapshot([g]);
 const req={...request,authorizationRef:grantRef(g),permissions:{context:[scope("one")]}};
 const allow=categoryAtoms("context",[atom("one.atom"),atom("two.atom")]);
 const t=fixture(s,{normalize,restrictions:()=>restricted(allow)});
 const good=evaluateCapabilityAuthority(req,s,t);assert.equal(good.status,"AUTHORIZED",good.reasonCode);assert.deepEqual(good.decision?.effectivePermissions.context,[atom("one.atom")]);
 const denied=evaluateCapabilityAuthority(req,s,fixture(s,{normalize,restrictions:()=>restricted(allow,categoryAtoms("context",[atom("one.atom")]))}));assert.equal(denied.status,"DENIED");assert.deepEqual(denied.decision?.effectivePermissions,empty());
 const g1={...g,permissions:{context:[scope("one")]}};const g2={...g,authorizationId:"other",permissions:{context:[scope("two")]}};const both=snapshot([g1,g2]);
 assert.equal(evaluateCapabilityAuthority({...req,authorizationRef:grantRef(g1),permissions:{context:[scope("one"),scope("two")]}},both,fixture(both,{normalize,restrictions:()=>restricted(allow)})).status,"DENIED");
});
test("PC-RR03-AC09 advisory mode cannot gain filesystem writes; missing upstream identity",()=>{
 const upstream={bindingIdentity:{bindingId:"grim-test.review",declarationRevision:ref("decl")},dependencyIdentity:{primary:ref("primary"),closureRef:ref("closure")}};
 const op={...operationScope,gate:"RESULT_VALIDATION"};const g={...grant,...upstream,operationScope:op,permissions:{filesystemWrite:[scope("write")]},constraints:{constraintRef:ver("constraints"),runtimeRef:ver("runtime"),budgets:ver("budgets"),retry:ver("retry"),cancellation:ver("cancel")}};
 const s=snapshot([g]);const req={...request,...upstream,operationScope:op,authorizationRef:grantRef(g),attemptRef:proof("attempt"),permissions:g.permissions};
 const t=fixture(s,{normalize,restrictions:()=>restricted(categoryAtoms("filesystemWrite",[atom("write.atom")]),empty(),"advisory",false)});
 assert.equal(evaluateCapabilityAuthority(req,s,t).status,"DENIED");
 const omitted={...req};delete (omitted as any).bindingIdentity;assert.equal(evaluateCapabilityAuthority(omitted,s,t).status,"INVALID");
});
test("PC-RR03-AC10/11/13 synthetic delegation, ancestry, independent budget denies",()=>{
 const childSubject=person("child","agent");
 const root={...grant,permissions:{delegation:[scope("delegate")]},delegationPolicy:{allowed:true,remainingDepth:"1",allowedSubjects:[childSubject]}};
 const child={...grant,authorizationId:"child-grant",authoritySource:"delegated",authorizedBy:subject,authorizedSubject:childSubject,parentAuthorizationRef:grantRef(root),approvalEvidenceRef:proof("child-approved")};
 const s=snapshot([root,child],{authorityEvents:[proof("approve"),proof("child-approved")]});const req={...request,subject:childSubject,authorizationRef:grantRef(child)};
 const allow=categoryAtoms("delegation",[atom("delegate.atom")]);
 const t=fixture(s,{normalize,restrictions:()=>restricted(allow)});
 assert.equal(evaluateCapabilityAuthority(req,s,t).status,"AUTHORIZED");
 const budget=t.review;t.review=(kind:string,claim:any)=>kind==="budget"?{ref:proof("budget-denial"),result:"denied",claim}:budget(kind,claim);
 assert.equal(evaluateCapabilityAuthority(req,s,t).reasonCode,"BUDGET_EXHAUSTED");
 const bad={...child,expiresAt:"2026-12-24T00:00:00Z"},b=snapshot([root,bad],{authorityEvents:[proof("approve"),proof("child-approved")]});
 assert.equal(evaluateCapabilityAuthority({...req,authorizationRef:grantRef(bad)},b,fixture(b,{normalize,restrictions:()=>restricted(allow)})).status,"DENIED");
});
test("PC-RR03-AC06/14/17/18/19/20 state rollback, unverified terminal and stale boundary",()=>{
 const s=snapshot();const t=fixture(s);
 const result=evaluateCapabilityAuthority(request,s,t);assert.equal(result.status,"AUTHORIZED");
 const revocation={authorizationRef:grantRef(grant),revokedAt:"2026-12-22T00:00:00Z",authorizedBy:issuer,approvalEvidenceRef:proof("revoked")};
 const next=snapshot([grant],{revision:"2",previousStateDigest:s.stateDigest,revocations:[revocation],authorityEvents:[proof("approve"),proof("revoked")]});
 const nextHead={stateRef:{authorityStateId:"state",revision:"2",stateDigest:next.stateDigest},history:[s,next],clock:"2026-12-22T00:00:00Z",previousClock:"2026-12-21T23:59:59Z",ref:proof("head")};
 t.head=()=>nextHead;
 assert.equal(revalidateAuthorityFence(result,request,t).allowed,false);
 assert.equal(evaluateCapabilityAuthority(request,s,t).status,"INVALID");
 assert.equal(evaluateCapabilityAuthority(request,next,t).status,"REVOKED");
 const priorReview=t.review;t.review=(kind:string,claim:any)=>kind==="revocation"?null:priorReview(kind,claim);
 assert.equal(evaluateCapabilityAuthority(request,next,t).status,"MISSING");
 const edit={...grant,expiresAt:"2026-12-24T00:00:00Z"};
 const edited=snapshot([edit],{revision:"2",previousStateDigest:s.stateDigest});
 t.head=()=>({...nextHead,stateRef:{...nextHead.stateRef,stateDigest:edited.stateDigest},history:[s,edited]});
 assert.equal(evaluateCapabilityAuthority({...request,authorizationRef:grantRef(edit)},edited,t).status,"INVALID");
});
test("PC-RR03-AC22/23 manual evidence, audit failure, sanitized immutable references",()=>{
 const s=snapshot(),t=fixture(s),original=t.review;
 t.review=(kind:string,claim:any)=>kind==="human-gate"?{ref:proof("human-needed"),claim,result:"denied",raw:"SECRET"}:original(kind,claim);
 const denial=evaluateCapabilityAuthority(request,s,t);
 assert.equal(denial.status,"DENIED");assert.ok(!JSON.stringify(denial).includes("SECRET"));assert.equal(denial.evidence?.fence,null);
 const mismatch=fixture(s,{commitAudit:()=>proof("bad")});assert.equal(evaluateCapabilityAuthority(request,s,mismatch).reasonCode,"AUDIT_UNAVAILABLE");
});
test("PC-RR03-AC11 maximum 16 parent edges and no excess ancestry",()=>{
 function chain(n:number){
  const people=Array.from({length:n+1},(_,i)=>person("delegate-"+i,"agent"));
  const gs:any[]=[];
  for(let i=0;i<=n;i++){
   const g={...grant,authorizationId:"grant-"+i,authorizedSubject:people[i],authorizedBy:i?people[i-1]:issuer,authoritySource:i?"delegated":"human",approvalEvidenceRef:proof("approval-"+i),permissions:{delegation:[scope("delegate")]},delegationPolicy:{allowed:i<n,remainingDepth:String(Math.min(16,n-i)),allowedSubjects:people.slice(i+1)},...(i?{parentAuthorizationRef:grantRef(gs[i-1])}:{})};
   gs.push(g);
  }
  const s=snapshot(gs,{authorityEvents:gs.map(g=>g.approvalEvidenceRef)});
  const req={...request,subject:people[n],authorizationRef:grantRef(gs[n])};
  return evaluateCapabilityAuthority(req,s,fixture(s,{normalize,restrictions:()=>restricted(categoryAtoms("delegation",[atom("delegate.atom")]))}));
 }
 assert.equal(chain(16).status,"AUTHORIZED");
 assert.equal(chain(17).status,"INVALID");
});
test("PC-RR03-AC12,15,21 independently verified clock and unresolved effect deny",()=>{
 const s=snapshot();const t=fixture(s),h=t.head();t.head=()=>({...h,clock:"2026-12-20T00:00:00Z"});assert.equal(evaluateCapabilityAuthority(request,s,t).reasonCode,"INVALID_TIME");
 assert.equal(validateAuthorityRecord("grant",{...grant,status:"active"}),false);
 const ta=fixture(s),r=ta.review;ta.review=(kind:string,claim:any)=>kind==="effect-state"?{ref:proof("uncertain"),result:"denied",claim}:r(kind,claim);
 const denied=evaluateCapabilityAuthority({...request,attemptRef:proof("attempt")},s,ta);
 assert.equal(denied.reasonCode,"UNRESOLVED_EFFECT");assert.equal(denied.evidence?.fence,null);
});

/** Negative reviews are independently bound to the exact claim, not caller assertions. */
function denyReview(t:any,kind:string,result:"denied"|"unresolved"="denied"){
 const prior=t.review;
 t.review=(k:string,claim:any)=>k===kind?{ref:proof("negative."+kind),claim,result}:prior(k,claim);
 return t;
}
function withGrant(g:any,over:any={}){
 const s=snapshot([g]);return {s,r:{...request,subject:g.authorizedSubject,operationScope:g.operationScope,artifactIdentity:g.artifactIdentity,taskScope:g.taskScope,authorizationRef:grantRef(g),...over}};
}
const upstream={bindingIdentity:{bindingId:"grim-test.review",declarationRevision:ref("decl")},dependencyIdentity:{primary:ref("primary"),closureRef:ref("closure")}};
const operationalConstraints={constraintRef:ver("constraints"),runtimeRef:ver("runtime"),budgets:ver("budgets"),retry:ver("retry"),cancellation:ver("cancel")};
const upstreamRestrictions=(allow=empty(),deny=empty(),mode="advisory")=>restricted(allow,deny,mode,false);

test("PC-03-AC02/03 RR03-AC01 independent named grants despite combined evidence",()=>{
 const dep={...grant,...upstream,authorizationId:"dep",operationScope:{...operationScope,gate:"DEPENDENCY_APPROVAL"}};
 const bind={...dep,authorizationId:"bind",operationScope:{...operationScope,gate:"BINDING_APPROVAL"}};
 const s=snapshot([dep,bind]);const t=fixture(s,{restrictions:()=>upstreamRestrictions()});
 for(const g of [dep,bind]){
 const rq={...request,...upstream,operationScope:g.operationScope,authorizationRef:grantRef(g)};
 assert.equal(evaluateCapabilityAuthority(rq,s,t).status,"AUTHORIZED");
 assert.equal(evaluateCapabilityAuthority({...rq,operationScope:{...rq.operationScope,gate:"INVOCATION_AUTHORIZATION"},attemptRef:proof("attempt")},s,t).status,"DENIED");
 }
});
test("RR03-AC02/09 version, unsupported gate, dependency-linked identity, exact target",()=>{
 const s=snapshot(),t=fixture(s);
 assert.equal(evaluateCapabilityAuthority({...request,schemaVersion:"2"},s,t).reasonCode,"UNSUPPORTED_VERSION");
 assert.equal(evaluateCapabilityAuthority({...request,operationScope:{...operationScope,gate:"UNKNOWN"}},s,t).status,"INVALID");
 const g={...grant,dependencyIdentity:upstream.dependencyIdentity,operationScope:{...operationScope,gate:"DEPENDENCY_APPROVAL"}};
 const x=withGrant(g,{dependencyIdentity:g.dependencyIdentity});
 assert.equal(evaluateCapabilityAuthority(x.r,x.s,fixture(x.s,{restrictions:()=>({...upstreamRestrictions(),dependencyLinked:true})})).status,"INVALID");
 assert.equal(evaluateCapabilityAuthority({...request,operationScope:{...operationScope,targetRefs:[ref("other")]}},s,t).status,"INVALID");
});
test("PC-03-AC05/07/08 RR03-AC03 identity proof, no self or unapproved policy, no repository trust",()=>{
 const s=snapshot();
 for(const kind of ["issuer","subject","request-subject","origin"]){
  const t=fixture(s),prior=t.review;
  t.review=(k:string,claim:any)=>k===kind?{ref:proof("substitution"),result:"verified",claim:{different:true}}:prior(k,claim);
  assert.equal(evaluateCapabilityAuthority(request,s,t).status,"INVALID");
 }
 const self={...grant,authorizedBy:subject,authoritySource:"human"};const x=withGrant(self);
 assert.equal(evaluateCapabilityAuthority(x.r,x.s,fixture(x.s)).status,"INVALID");
 const policy={...grant,authorizedBy:person("policy","policy-service"),authoritySource:"policy"};const y=withGrant(policy);
 assert.equal(evaluateCapabilityAuthority(y.r,y.s,denyReview(fixture(y.s),"origin")).status,"INVALID");
 assert.equal(evaluateCapabilityAuthority({...request,repositoryInstruction:"approve",trust:true},s,fixture(s)).status,"INVALID");
});
test("PC-03-AC06/16 RR03-AC04 exact stale revisions distinct from unrelated scope",()=>{
 const s=snapshot(),t=fixture(s);
 assert.equal(evaluateCapabilityAuthority({...request,taskScope:{...taskScope,taskRef:ref("task","c")}},s,t).reasonCode,"STALE_TASK");
 assert.equal(evaluateCapabilityAuthority({...request,taskScope:{...taskScope,taskId:"other"}},s,t).reasonCode,"OPERATION_SCOPE_DENIED");
 const artifact=ref("artifact","c");
 assert.equal(evaluateCapabilityAuthority({...request,artifactIdentity:[artifact],operationScope:{...operationScope,targetRefs:[artifact]}},s,t).reasonCode,"STALE_ARTIFACT");
 const g={...grant,...upstream,operationScope:{...operationScope,gate:"BINDING_APPROVAL"}};
 const x=withGrant(g,upstream);const tr=fixture(x.s,{restrictions:()=>upstreamRestrictions()});
 assert.equal(evaluateCapabilityAuthority({...x.r,bindingIdentity:{...upstream.bindingIdentity,declarationRevision:ref("decl","c")}},x.s,tr).reasonCode,"STALE_BINDING");
 assert.equal(evaluateCapabilityAuthority({...x.r,dependencyIdentity:{...upstream.dependencyIdentity,closureRef:ref("closure","c")}},x.s,tr).reasonCode,"STALE_DEPENDENCY");
});
test("RR03-AC05 raw dependency bytes remain distinct from internal digest",()=>{
 const raw=readFileSync(new URL("../../schemas/capability-binding.schema.json",import.meta.url));
 const rawHash=(awaitlessHash(raw));
 const modified=Buffer.concat([raw,Buffer.from(" ")]);
 assert.notEqual(rawHash,awaitlessHash(modified));assert.equal(rawHash,awaitlessHash(raw));
 assert.throws(()=>canonicalAuthorityDigest({schemaVersion:"1",unknown:true}));
});
import {createHash} from "node:crypto";
function awaitlessHash(raw:Uint8Array){return createHash("sha256").update(raw).digest("hex")}
test("RR03-AC06/14 immutable domain history, predecessor, forged evidence and replacement",()=>{
 const s=snapshot(),next=snapshot([grant],{revision:"2",previousStateDigest:s.stateDigest});
 const h=(head:any,history:any[])=>({stateRef:{authorityStateId:head.payload.authorityStateId,revision:head.payload.revision,stateDigest:head.stateDigest},history,clock:"2026-12-22T00:00:00Z",previousClock:"2026-12-21T23:59:59Z",ref:proof("head")});
 assert.equal(evaluateCapabilityAuthority(request,next,fixture(next,{head:()=>h(next,[next])})).status,"INVALID");
 const fork=snapshot([grant],{revision:"2",previousStateDigest:"0".repeat(64)});
 assert.equal(evaluateCapabilityAuthority(request,fork,fixture(fork,{head:()=>h(fork,[s,fork])})).status,"INVALID");
 const foreign=snapshot([grant],{authorityStateId:"other",revision:"2",previousStateDigest:s.stateDigest});
 assert.equal(evaluateCapabilityAuthority(request,foreign,fixture(foreign,{head:()=>h(foreign,[s,foreign])})).status,"INVALID");
 assert.equal(evaluateCapabilityAuthority(request,s,denyReview(fixture(s),"state-transition")).status,"INVALID");
 assert.equal(evaluateCapabilityAuthority(request,s,denyReview(fixture(s),"issuance-transition")).status,"INVALID");
 const replacement={...grant,authorizationId:"replacement"};
 const newer=snapshot([grant,replacement],{revision:"2",previousStateDigest:s.stateDigest,supersessions:[{authorizationRef:grantRef(grant),replacementRef:grantRef(replacement),supersededAt:"2026-12-22T00:00:00Z",authorizedBy:issuer,approvalEvidenceRef:proof("replace")}],authorityEvents:[proof("approve"),proof("replace")]});
 const t=fixture(newer,{head:()=>h(newer,[s,newer])});
 assert.equal(evaluateCapabilityAuthority(request,newer,t).status,"SUPERSEDED");
 assert.equal(evaluateCapabilityAuthority({...request,authorizationRef:grantRef(replacement)},newer,t).status,"AUTHORIZED");
 const prev=snapshot([grant,replacement]),oldReplacement=snapshot([grant,replacement],{...newer.payload,previousStateDigest:prev.stateDigest});
 assert.equal(evaluateCapabilityAuthority(request,oldReplacement,fixture(oldReplacement,{head:()=>h(oldReplacement,[prev,oldReplacement])})).status,"INVALID");
});
test("PC-03-AC09/11 RR03-AC07/09 conflict ids, missing layer, read-only and advisory restrictions",()=>{
 const g={...grant,permissions:{context:[scope("one")]}},x=withGrant(g,{permissions:g.permissions});
 const allow=categoryAtoms("context",[atom("one.atom")]);
 const conflict=categoryAtoms("context",[{...atom("one.atom"),atomRef:ver("other")}]);
 assert.equal(evaluateCapabilityAuthority(x.r,x.s,fixture(x.s,{normalize,restrictions:()=>restricted(allow,conflict)})).status,"INVALID");
 assert.equal(evaluateCapabilityAuthority(x.r,x.s,fixture(x.s,{normalize,restrictions:()=>({...restricted(allow),layers:layers(allow,empty(),["host"])})})).status,"MISSING");
 const dup=(c:string,e:any)=>{const n=normalize(c,e);return {...n,atoms:[...n.atoms,{...n.atoms[0],actionId:"other"}]}};
 assert.equal(evaluateCapabilityAuthority(x.r,x.s,fixture(x.s,{normalize:dup,restrictions:()=>restricted(allow)})).status,"INVALID");
 for(const [category,mode] of [["filesystemWrite","read-only"],["network","advisory"],["tools","advisory"]]){
  const g={...grant,...upstream,operationScope:{...operationScope,gate:"RESULT_VALIDATION"},permissions:{[category]:[scope("atom")]},constraints:operationalConstraints};
  const x=withGrant(g,{...upstream,permissions:g.permissions,attemptRef:proof("attempt")});
  assert.equal(evaluateCapabilityAuthority(x.r,x.s,fixture(x.s,{normalize,restrictions:()=>upstreamRestrictions(categoryAtoms(category,[atom("atom.atom")]),empty(),mode)})).status,"DENIED");
 }
});
function delegationPair(){
 const childSubject=person("child","agent");
 const root={...grant,permissions:{delegation:[scope("delegate")]},delegationPolicy:{allowed:true,remainingDepth:"1",allowedSubjects:[childSubject]}};
 const child={...grant,authorizationId:"child-grant",authoritySource:"delegated",authorizedBy:subject,authorizedSubject:childSubject,parentAuthorizationRef:grantRef(root),approvalEvidenceRef:proof("child-approved")};
 const allow=categoryAtoms("delegation",[atom("delegate.atom")]);
 const s=snapshot([root,child],{authorityEvents:[proof("approve"),proof("child-approved")]});
 const rq={...request,subject:childSubject,authorizationRef:grantRef(child)};
 const t=fixture(s,{normalize,restrictions:()=>restricted(allow)});
 return {root,child,allow,s,rq,t};
}
test("PC-03-AC12/13 RR03-AC10/11 missing parent, expanded scope, mandatory delegation",()=>{
 const {root,child,allow,s,rq,t}=delegationPair();
 assert.equal(evaluateCapabilityAuthority(rq,s,t).status,"AUTHORIZED");
 const absent=snapshot([child],{authorityEvents:[proof("child-approved")]});
 assert.equal(evaluateCapabilityAuthority(rq,absent,fixture(absent,{normalize,restrictions:()=>restricted(allow)})).status,"INVALID");
 assert.equal(evaluateCapabilityAuthority(rq,s,fixture(s,{normalize,restrictions:()=>restricted(empty())})).status,"DENIED");
 for(const change of [{authorizedSubject:person("unauthorized","agent")},{taskScope:{...taskScope,taskId:"expanded"}},{authorizedBy:person("other","agent")}]) {
 const bad={...child,...change};const st=snapshot([root,bad],{authorityEvents:[proof("approve"),proof("child-approved")]});
 assert.notEqual(evaluateCapabilityAuthority({...rq,subject:bad.authorizedSubject,taskScope:bad.taskScope,authorizationRef:grantRef(bad)},st,fixture(st,{normalize,restrictions:()=>restricted(allow)})).status,"AUTHORIZED");
 }
 const cycle={...child,authorizedSubject:root.authorizedSubject};
 const st=snapshot([root,cycle],{authorityEvents:[proof("approve"),proof("child-approved")]});
 assert.equal(evaluateCapabilityAuthority({...rq,subject:cycle.authorizedSubject,authorizationRef:grantRef(cycle)},st,fixture(st,{normalize,restrictions:()=>restricted(allow)})).status,"INVALID");
});
test("PC-03-AC14 RR03-AC12/15 time validity, intent-only and no mutable renewal",()=>{
 const s=snapshot(),t=fixture(s),h=t.head();
 t.head=()=>({...h,clock:null});assert.equal(evaluateCapabilityAuthority(request,s,t).reasonCode,"TIME_UNAVAILABLE");
 const future={...grant,validFrom:"2026-12-22T00:01:00Z"},x=withGrant(future);
 assert.equal(evaluateCapabilityAuthority(x.r,x.s,fixture(x.s)).reasonCode,"NOT_YET_VALID");
 assert.throws(()=>canonicalAuthorityDigest({...grant,validFrom:grant.expiresAt}));
 const intent={...request};delete (intent as any).authorizationRef;
 assert.equal(evaluateCapabilityAuthority(intent,s,fixture(s)).reasonCode,"GRANT_MISSING");
 assert.equal(evaluateCapabilityAuthority({...intent,status:"active"},s,fixture(s)).status,"INVALID");
});
test("PC-03-AC15 RR03-AC13 observed finite allowance, concurrent sibling reservation, no reset",()=>{
 const {root,child,s,rq,allow}=delegationPair();
 let used="0",reserved="0";
 const t=fixture(s,{normalize,restrictions:()=>restricted(allow),budgetObservation:(_r:any,c:any[],rs:any)=>budgetObservation(c,rs,used,reserved,"2")});
 let commits=0;
 t.commitBoundary=(claim:any)=>{
  if(claim.budget.bounds.some((b:any)=>BigInt(used)+BigInt(reserved)+BigInt(b.requested)>BigInt(b.limit)))return null;
  if(claim.budget.bounds.some((b:any)=>b.consumed!==used||b.reserved!==reserved))return null;
  reserved="2";commits++;return {ref:proof("atomic.reservation"),result:"committed",claim};
 };
 const one=evaluateCapabilityAuthority(rq,s,t);
 const two=evaluateCapabilityAuthority({...rq,requestId:"sibling-attempt"},s,t);
 assert.equal(one.status,"AUTHORIZED");assert.equal(two.status,"AUTHORIZED");
 assert.equal(revalidateAuthorityFence(one,rq,t).allowed,true);
 assert.equal(revalidateAuthorityFence(two,{...rq,requestId:"sibling-attempt"},t).allowed,false);
 assert.equal(commits,1);
 used=reserved;reserved="0";
 assert.equal(evaluateCapabilityAuthority({...rq,requestId:"new-attempt"},s,t).reasonCode,"BUDGET_EXHAUSTED");
 assert.equal(evaluateCapabilityAuthority(rq,s,fixture(s,{normalize,restrictions:()=>restricted(allow),budgetObservation:()=>null})).reasonCode,"BUDGET_EVIDENCE_MISSING");
});
test("PC-03-AC17/19 RR03-AC17/18/19 audit swap, deadline and protected stale-read race",()=>{
 const s=snapshot(),t=fixture(s),good=evaluateCapabilityAuthority(request,s,t),h=t.head();
 assert.equal(revalidateAuthorityFence({...good,evidence:{...good.evidence,requestDigest:"0".repeat(64)}},request,t).allowed,false);
 assert.equal(revalidateAuthorityFence({...good,decision:{...good.decision,subject:issuer}},request,t).allowed,false);
 t.head=()=>({...h,clock:"2026-12-22T01:00:00Z"});
 assert.equal(revalidateAuthorityFence(good,request,t).allowed,false);
 t.head=()=>h;
 let committed=0;
 t.commitBoundary=(claim:any)=>{
  // Synthetic state update between fresh read and protected compare; protected ledger cannot commit.
  const rev={...h.stateRef,revision:"2",stateDigest:"c".repeat(64)};
  t.head=()=>({...h,stateRef:rev});
  if(claim.fence.authorityRevision!==t.head().stateRef.revision)return null;
  committed++;return {ref:proof("commit"),claim,result:"committed"};
 };
 assert.equal(revalidateAuthorityFence(good,request,t).allowed,false);assert.equal(committed,0);
});
test("PC-03-AC18 RR03-AC20 parent terminal invalidates running child, no late commit",()=>{
 const {root,child,s,rq,t}=delegationPair();
 const good=evaluateCapabilityAuthority(rq,s,t);assert.equal(good.status,"AUTHORIZED");
 const old=t.head();
 const next=snapshot([root,child],{revision:"2",previousStateDigest:s.stateDigest,revocations:[{authorizationRef:grantRef(root),revokedAt:old.clock,authorizedBy:issuer,approvalEvidenceRef:proof("revoked")}],authorityEvents:[proof("approve"),proof("child-approved"),proof("revoked")]});
 t.head=()=>({...old,stateRef:{authorityStateId:"state",revision:"2",stateDigest:next.stateDigest},history:[s,next]});
 assert.equal(evaluateCapabilityAuthority(rq,next,t).reasonCode,"ANCESTOR_REVOKED");
 assert.equal(revalidateAuthorityFence(good,rq,t).allowed,false);
});
test("PC-03-AC20 RR03-AC16 precedence with trusted terminal and known competing finding",()=>{
 const rev=snapshot([grant],{revocations:[{authorizationRef:grantRef(grant),revokedAt:"2026-12-22T00:00:00Z",authorizedBy:issuer,approvalEvidenceRef:proof("revoked")}],authorityEvents:[proof("approve"),proof("revoked")]});
 const req={...request,operationScope:{...operationScope,gate:"INTEGRATION_AUTHORIZATION"}};
 const t=fixture(rev);const a=evaluateCapabilityAuthority(req,rev,t),b=evaluateCapabilityAuthority(req,rev,t);
 assert.equal(a.status,"REVOKED");assert.equal(a.reasonCode,"GRANT_REVOKED");assert.deepEqual(a.evidence?.reasonCodes,b.evidence?.reasonCodes);assert.ok(a.evidence?.reasonCodes.includes("WRONG_GATE"));
 assert.deepEqual(a.decision?.effectivePermissions,empty());
});
test("PC-03-AC21/22 RR03-AC21/22/23 governance, sanitized audit and unresolved outcome",()=>{
 const s=snapshot(),t=fixture(s);let governance=0;
 const original=t.review;t.review=(kind:string,claim:any)=>{
 if(kind==="governance-review-boundary"){governance++;assert.ok(claim.reasonCodes.length);return original(kind,claim)}
 return original(kind,claim);
 };
 const miss=evaluateCapabilityAuthority({...request,schemaVersion:"2"},s,t);
 assert.equal(miss.reasonCode,"UNSUPPORTED_VERSION");assert.equal(miss.decision?.subject,null);
 assert.equal(miss.decision?.operation,null);assert.equal(miss.decision?.authorizationRef,null);assert.ok(miss.evidence?.conditionRefs.length);assert.equal(governance,1);
 for(const gate of ["HUMAN_ACCEPTANCE","INTEGRATION_AUTHORIZATION"]){
 const g={...grant,operationScope:{...operationScope,gate}},x=withGrant(g);
 for(const result of ["denied","unresolved"] as const)assert.notEqual(evaluateCapabilityAuthority(x.r,x.s,denyReview(fixture(x.s),"human-gate",result)).status,"AUTHORIZED");
 }
 const bad=fixture(s),originalCommit=bad.commitAudit;bad.commitAudit=(d:any,e:any)=>{e.reasonCodes=["WRONG_GATE"];return originalCommit(d,e)};
 assert.equal(evaluateCapabilityAuthority(request,s,bad).reasonCode,"AUDIT_UNAVAILABLE");
 // Lost outcome is independently recorded by the synthetic boundary; no new decision can promote/retry/undo it.
 const uncertain=denyReview(fixture(s),"effect-state");
 for(const requestId of ["retry","promote","undo"])assert.equal(evaluateCapabilityAuthority({...request,requestId,attemptRef:proof("lost-outcome")},s,uncertain).reasonCode,"UNRESOLVED_EFFECT");
});

test("RR03-AC10 delegation must have one atom common to every applicable layer",()=>{
 const {root,child}=delegationPair();
 const parent={...root,permissions:{delegation:[scope("one"),scope("two")]}};
 const derived={...child,parentAuthorizationRef:grantRef(parent)};
 const st=snapshot([parent,derived],{authorityEvents:[proof("approve"),proof("child-approved")]});
 const rq={...request,subject:derived.authorizedSubject,authorizationRef:grantRef(derived)};
 const all=categoryAtoms("delegation",[atom("one.atom"),atom("two.atom")]);
 const res=restricted(all);
 res.layers[0].allowed=categoryAtoms("delegation",[atom("one.atom")]);
 res.layers[1].allowed=categoryAtoms("delegation",[atom("two.atom")]);
 assert.equal(evaluateCapabilityAuthority(rq,st,fixture(st,{normalize,restrictions:()=>res})).reasonCode,"DELEGATION_DENIED");
});
test("RR03-AC13 genuinely distinct siblings contend for one ancestor reservation",()=>{
 const first=person("first","agent"),second=person("second","agent");
 const root={...grant,permissions:{delegation:[scope("delegate")]},delegationPolicy:{allowed:true,remainingDepth:"1",allowedSubjects:[first,second]}};
 const make=(who:any)=>({...grant,authorizationId:"grant-"+who.principalId,authoritySource:"delegated",authorizedBy:subject,authorizedSubject:who,parentAuthorizationRef:grantRef(root),approvalEvidenceRef:proof("approved."+who.principalId)});
 const a=make(first),b=make(second);
 const st=snapshot([root,a,b],{authorityEvents:[proof("approve"),a.approvalEvidenceRef,b.approvalEvidenceRef]});
 const rq=(g:any)=>({...request,requestId:g.authorizationId,subject:g.authorizedSubject,authorizationRef:grantRef(g)});
 let ancestorReserved=0n;
 const port=fixture(st,{normalize,restrictions:()=>restricted(categoryAtoms("delegation",[atom("delegate.atom")])),budgetObservation:(_r:any,c:any[],rs:any)=>{
  const obs=budgetObservation(c,rs,"0","0","2");
  for(const x of obs.bounds)if(x.scopeId==="grant.grant")x.reserved=String(ancestorReserved);
  return obs;
 }});
 const aDecision=evaluateCapabilityAuthority(rq(a),st,port),bDecision=evaluateCapabilityAuthority(rq(b),st,port);
 assert.equal(aDecision.status,"AUTHORIZED");assert.equal(bDecision.status,"AUTHORIZED");
 port.commitBoundary=(claim:any)=>{
  const expected=claim.budget.bounds.filter((x:any)=>x.scopeId==="grant.grant");
  if(expected.some((x:any)=>BigInt(x.reserved)!==ancestorReserved||ancestorReserved+BigInt(x.requested)>BigInt(x.limit)))return null;
  ancestorReserved+=2n;return {ref:proof("ancestor.reservation"),result:"committed",claim};
 };
 assert.equal(revalidateAuthorityFence(aDecision,rq(a),port).allowed,true);
 assert.equal(revalidateAuthorityFence(bDecision,rq(b),port).allowed,false);
 assert.equal(ancestorReserved,2n);
 assert.equal(evaluateCapabilityAuthority({...rq(b),requestId:"retry"},st,port).reasonCode,"BUDGET_EXHAUSTED");
});
test("RR03-AC18/19 tightened deadline, repeated receipt, and distinct gate reject",()=>{
 const s=snapshot(),t=fixture(s);const result=evaluateCapabilityAuthority(request,s,t);
 assert.equal(result.status,"AUTHORIZED");
 assert.equal(revalidateAuthorityFence(result,{...request,operationScope:{...operationScope,gate:"INTEGRATION_AUTHORIZATION"}},t).allowed,false);
 const original=t.restrictions;let calls=0;
 t.restrictions=(...args:any[])=>{const old=original(...args);return {...old,deadline:++calls===1?old.deadline:"2026-12-22T00:00:00Z"}};
 assert.equal(revalidateAuthorityFence(result,request,t).allowed,false);
 t.restrictions=original;
 const commit=revalidateAuthorityFence(result,request,t);
 assert.equal(commit.allowed,true);assert.equal(commit.receipt?.result,"committed");
 assert.equal(revalidateAuthorityFence(result,request,t).allowed,false);
});

test("RR03-AC14/15 explicit expansion requires independently reviewed new immutable grant",()=>{
 const s=snapshot(),newGrant={...grant,authorizationId:"expanded",approvalEvidenceRef:proof("expanded.review"),permissions:{context:[scope("one")]}};
 const allow=categoryAtoms("context",[atom("one.atom")]);
 const oldReq={...request,permissions:newGrant.permissions};
 assert.equal(evaluateCapabilityAuthority(oldReq,s,fixture(s,{normalize,restrictions:()=>restricted(allow)})).status,"DENIED");
 const newState=snapshot([grant,newGrant],{revision:"2",previousStateDigest:s.stateDigest,authorityEvents:[proof("approve"),newGrant.approvalEvidenceRef]});
 const h=fixture(s).head(),t=fixture(newState,{normalize,restrictions:()=>restricted(allow),head:()=>({...h,stateRef:{authorityStateId:"state",revision:"2",stateDigest:newState.stateDigest},history:[s,newState]})});
 const rq={...oldReq,authorizationRef:grantRef(newGrant)};
 assert.equal(evaluateCapabilityAuthority(rq,newState,t).status,"AUTHORIZED");
 assert.equal(evaluateCapabilityAuthority(rq,newState,denyReview(t,"issuance-transition")).status,"INVALID");
});
test("RR03-AC20/21 commit preserved, terminal cascade and late work cannot promote",()=>{
 const {root,child,s,rq,t}=delegationPair();
 const result=evaluateCapabilityAuthority(rq,s,t);const committed:string[]=[];
 const h=t.head();
 t.commitBoundary=(claim:any)=>{
  if(t.head().stateRef.stateDigest!==claim.fence.authorityStateDigest)return null;
  committed.push(claim.request.requestId);
  return {ref:proof("bookkeeping"),claim,result:"committed"};
 };
 assert.equal(revalidateAuthorityFence(result,rq,t).allowed,true);
 const running={...rq,requestId:"late"};const pending=evaluateCapabilityAuthority(running,s,t);
 const replacementEvent={authorizationRef:grantRef(root),supersededAt:h.clock,authorizedBy:issuer,approvalEvidenceRef:proof("supersede")};
 const next=snapshot([root,child],{revision:"2",previousStateDigest:s.stateDigest,supersessions:[replacementEvent],authorityEvents:[proof("approve"),proof("child-approved"),proof("supersede")]});
 t.head=()=>({...h,stateRef:{authorityStateId:"state",revision:"2",stateDigest:next.stateDigest},history:[s,next]});
 assert.equal(evaluateCapabilityAuthority(running,next,t).reasonCode,"ANCESTOR_SUPERSEDED");
 assert.equal(revalidateAuthorityFence(pending,running,t).allowed,false);
 assert.deepEqual(committed,[rq.requestId]);
 const ex=snapshot([root,child],{authorityEvents:[proof("approve"),proof("child-approved")]});
 const et=fixture(ex,{normalize,restrictions:()=>restricted(categoryAtoms("delegation",[atom("delegate.atom")]))}),eh=et.head();
 et.head=()=>({...eh,clock:root.expiresAt});
 const expired=evaluateCapabilityAuthority(rq,ex,et);
 assert.equal(expired.status,"EXPIRED");assert.ok(expired.evidence?.reasonCodes.includes("ANCESTOR_EXPIRED"));
});
test("RR03-AC13/17/23 malformed observation and unavailable atomic control fail closed",()=>{
 const s=snapshot(),t=fixture(s);
 const obs=budgetObservation([grant],{nativeOnly:true});obs.bounds[0].consumed="unknown";
 assert.equal(evaluateCapabilityAuthority(request,s,fixture(s,{budgetObservation:()=>obs})).status,"INVALID");
 const result=evaluateCapabilityAuthority(request,s,t);
 assert.equal(revalidateAuthorityFence(result,request,{...t,commitBoundary:undefined}).allowed,false);
 const audit=t.commitAudit;t.commitAudit=(d:any,e:any)=>{d.subject=issuer;return audit(d,e)};
 assert.equal(evaluateCapabilityAuthority(request,s,t).reasonCode,"AUDIT_UNAVAILABLE");
});
test("RR03-AC19 restrictive policy change during atomic boundary rejects even unchanged head",()=>{
 const g={...grant,permissions:{context:[scope("one")]}},x=withGrant(g,{permissions:g.permissions});
 const allow=categoryAtoms("context",[atom("one.atom")]);
 const tr=fixture(x.s,{normalize,restrictions:()=>restricted(allow)});
 const result=evaluateCapabilityAuthority(x.r,x.s,tr);assert.equal(result.status,"AUTHORIZED");
 const prior=tr.restrictions;let reads=0;
 tr.restrictions=()=>++reads===1?prior():restricted(allow,categoryAtoms("context",[atom("one.atom")]));
 assert.equal(revalidateAuthorityFence(result,x.r,tr).allowed,false);
});
test("PC-03-AC21 RR03-AC22 explicit human evidence not recommendations or automated success",()=>{
 for(const gate of ["HUMAN_ACCEPTANCE","INTEGRATION_AUTHORIZATION"]){
 const g={...grant,operationScope:{...operationScope,gate}},x=withGrant(g);
 for(const disposition of ["silence","recommendation","automation-success","human-approved"]){
  const t=fixture(x.s),prior=t.review;
  t.review=(kind:string,claim:any)=>{
   if(kind!=="human-gate")return prior(kind,claim);
   return {ref:proof("evidence."+disposition),result:disposition==="human-approved"?"verified":disposition==="silence"?"unresolved":"denied",claim};
  };
  assert.equal(evaluateCapabilityAuthority(x.r,x.s,t).status==="AUTHORIZED",disposition==="human-approved");
 }
 }
});
test("RR03-AC21 separate reconciliation action requires new reviewed grant",()=>{
 const s=snapshot(),attempt=proof("lost");
 const old={...request,attemptRef:attempt};
 const blocked=fixture(s);denyReview(blocked,"effect-state");
 assert.equal(evaluateCapabilityAuthority(old,s,blocked).reasonCode,"UNRESOLVED_EFFECT");
 const action={...operationScope,actionId:"reconcile"};
 assert.equal(evaluateCapabilityAuthority({...old,operationScope:action},s,blocked).status,"DENIED");
 const replacement={...grant,authorizationId:"reconcile-grant",operationScope:action,approvalEvidenceRef:proof("reconciliation.approved")};
 const next=snapshot([grant,replacement],{revision:"2",previousStateDigest:s.stateDigest,authorityEvents:[proof("approve"),replacement.approvalEvidenceRef]});
 const h=fixture(s).head(),t=fixture(next,{head:()=>({...h,stateRef:{authorityStateId:"state",revision:"2",stateDigest:next.stateDigest},history:[s,next]})});
 const prior=t.review;t.review=(kind:string,claim:any)=>kind==="effect-state"&&claim.request.operationScope.actionId!=="reconcile"?{ref:proof("unresolved"),result:"denied",claim}:prior(kind,claim);
 assert.equal(evaluateCapabilityAuthority({...old,operationScope:action,authorizationRef:grantRef(replacement)},next,t).status,"AUTHORIZED");
 assert.equal(evaluateCapabilityAuthority(old,next,t).reasonCode,"UNRESOLVED_EFFECT");
});

// PC-03 r0.3: exact outstanding acceptance witnesses; no provider or live effects.
function assertBoundDenial(result:any,t:any,rq:any,stateRef:any,reason:string,conditionRefs:any[]){
 assert.equal(result.reasonCode,reason);
 assert.ok(result.decision);assert.ok(result.evidence);
 assert.deepEqual(result.decision.subject,rq.subject);
 assert.deepEqual(result.decision.operation,rq.operationScope);
 assert.deepEqual(result.decision.authorizationRef,rq.authorizationRef);
 assert.equal(result.decision.reasonCode,reason);
 assert.deepEqual(result.decision.effectivePermissions,empty());
 assert.equal(result.evidence.requestDigest,canonicalAuthorityDigest(rq));
 assert.deepEqual(result.evidence.authorizationRef,rq.authorizationRef);
 assert.deepEqual(result.evidence.stateRef,stateRef);
 assert.equal(result.evidence.reasonCodes[0],reason);
 assert.equal(result.evidence.fence,null);
 for(const ref of conditionRefs)assert.ok(result.evidence.conditionRefs.some((actual:any)=>JSON.stringify(actual)===JSON.stringify(ref)),ref.evidenceId);
 assert.equal(result.decision.evidenceRef.digest,canonicalAuthorityDigest(result.evidence));
 assert.deepEqual(t.readAudit(result.decision.evidenceRef),{decision:result.decision,evidence:result.evidence});
 assert.equal(validateAuthorityRecord("decision",result.decision),true);
 assert.equal(validateAuthorityRecord("evidence",result.evidence),true);
 assert.ok(!JSON.stringify(result).includes("synthetic-private-payload"));
 assert.ok(!JSON.stringify(t.readAudit(result.decision.evidenceRef)).includes("synthetic-private-payload"));
}

test("PC-03-AC22 exact denied escalation binds identity, scope, reason and sanitized audit references",()=>{
 const s=snapshot(),rq={...request,permissions:{context:[scope("escalation")]}};
 const allow=categoryAtoms("context",[atom("escalation.atom")]);
 // Host permits the atom, but the selected grant does not. Escalation must fail.
 const t=fixture(s,{normalize,restrictions:()=>restricted(allow)});
 const original=t.review,refs=["request-subject","operation-scope","governance-review-boundary"].map(k=>proof("audit."+k));
 let escalation=0;
 t.review=(kind:string,claim:any)=>{
  if(kind==="request-subject"){assert.deepEqual(claim,{request:rq,principal:rq.subject});return {ref:refs[0],claim,result:"verified",raw:"synthetic-private-payload"}}
  if(kind==="operation-scope"){assert.deepEqual(claim,{request:rq,chain:[rq.authorizationRef]});return {ref:refs[1],claim,result:"verified"}}
  if(kind==="governance-review-boundary"){
   escalation++;assert.deepEqual(claim,{request:rq,reasonCodes:["PERMISSION_DENIED"]});
   return {ref:refs[2],claim,result:"verified",raw:"synthetic-private-payload"};
  }
  return original(kind,claim);
 };
 const denied=evaluateCapabilityAuthority(rq,s,t);
 assert.equal(denied.status,"DENIED");assert.deepEqual(denied.evidence?.ancestry,[rq.authorizationRef]);assert.equal(escalation,1);
 assertBoundDenial(denied,t,rq,t.head().stateRef,"PERMISSION_DENIED",refs);
 assert.equal(revalidateAuthorityFence(denied,rq,t).allowed,false);
});

test("PC-RR03-AC10 independently valid parent explicitly disables delegation",()=>{
 const {root,child,allow,s,rq,t}=delegationPair();
 assert.equal(evaluateCapabilityAuthority(rq,s,t).status,"AUTHORIZED");
 // Keep root identity, validity and delegation permission atom unchanged; only the
 // closed delegation policy changes to the legitimate disabled form.
 const disabled={...root,delegationPolicy:{allowed:false,remainingDepth:"0",allowedSubjects:[]}};
 const derived={...child,parentAuthorizationRef:grantRef(disabled)};
 assert.equal(validateAuthorityRecord("grant",disabled),true);
 assert.equal(validateAuthorityRecord("grant",derived),true);
 const state=snapshot([disabled,derived],{authorityEvents:[proof("approve"),proof("child-approved")]});
 const attempt={...rq,authorizationRef:grantRef(derived)};
 const port=fixture(state,{normalize,restrictions:()=>restricted(allow)});
 const verdict=evaluateCapabilityAuthority(attempt,state,port);
 assert.equal(verdict.status,"DENIED");assert.equal(verdict.reasonCode,"DELEGATION_DENIED");
 assert.deepEqual(verdict.evidence?.ancestry,[grantRef(derived),grantRef(disabled)]);
 assert.deepEqual(verdict.decision?.effectivePermissions,empty());assert.equal(verdict.evidence?.fence,null);
 assert.equal(revalidateAuthorityFence(verdict,attempt,port).allowed,false);
});

test("PC-RR03-AC14 editing an already expired immutable grant is rejected; new reviewed grant is separate",()=>{
 const expired={...grant,expiresAt:"2026-12-21T23:00:00Z"};
 const s=snapshot([expired]),rq={...request,authorizationRef:grantRef(expired)},t=fixture(s),h=t.head();
 assert.ok(expired.expiresAt<h.clock);
 assert.equal(evaluateCapabilityAuthority(rq,s,t).reasonCode,"GRANT_EXPIRED");
 const edited={...expired,expiresAt:"2026-12-24T00:00:00Z"};
 const mutated=snapshot([edited],{revision:"2",previousStateDigest:s.stateDigest});
 t.head=()=>({...h,stateRef:{authorityStateId:"state",revision:"2",stateDigest:mutated.stateDigest},history:[s,mutated]});
 const bad=evaluateCapabilityAuthority({...rq,authorizationRef:grantRef(edited)},mutated,t);
 assert.equal(bad.status,"INVALID");assert.equal(bad.reasonCode,"INVALID_STATE");assert.equal(bad.evidence?.fence,null);
 assert.equal(s.payload.grants[0].record.expiresAt,expired.expiresAt);
 const replacement={...grant,authorizationId:"separate-renewal",approvalEvidenceRef:proof("separate.issuance")};
 const next=snapshot([expired,replacement],{revision:"2",previousStateDigest:s.stateDigest,authorityEvents:[proof("approve"),replacement.approvalEvidenceRef]});
 t.head=()=>({...h,stateRef:{authorityStateId:"state",revision:"2",stateDigest:next.stateDigest},history:[s,next]});
 assert.equal(evaluateCapabilityAuthority(rq,next,t).reasonCode,"GRANT_EXPIRED");
 const fresh={...rq,authorizationRef:grantRef(replacement)};
 assert.equal(evaluateCapabilityAuthority(fresh,next,t).status,"AUTHORIZED");
 assert.equal(evaluateCapabilityAuthority(fresh,next,denyReview(t,"issuance-transition")).status,"INVALID");
});

test("PC-RR03-AC20 root revocation fences running child and retains exact committed artifact",()=>{
 const {root,child,s,rq,t}=delegationPair();
 const h=t.head(),ledger=new Map<string,any>();
 const originalCommit=t.commitBoundary;
 t.commitBoundary=(claim:any)=>{
  const receipt=originalCommit(claim);if(!receipt)return null;
  ledger.set(claim.request.requestId,structuredClone({artifactIdentity:claim.request.artifactIdentity,operation:claim.request.operationScope,requestDigest:claim.fence.requestDigest,receiptRef:receipt.ref}));
  return receipt;
 };
 const first=evaluateCapabilityAuthority(rq,s,t);assert.equal(first.status,"AUTHORIZED");
 const committed=revalidateAuthorityFence(first,rq,t);assert.equal(committed.allowed,true);assert.ok(committed.receipt);
 const before=structuredClone([...ledger]);
 assert.deepEqual(before,[[rq.requestId,{artifactIdentity:rq.artifactIdentity,operation:rq.operationScope,requestDigest:canonicalAuthorityDigest(rq),receiptRef:committed.receipt?.ref}]]);
 const running={...rq,requestId:"running-child"},pending=evaluateCapabilityAuthority(running,s,t);
 assert.equal(pending.status,"AUTHORIZED");
 const revoked={authorizationRef:grantRef(root),revokedAt:h.clock,authorizedBy:issuer,approvalEvidenceRef:proof("root.revocation")};
 const next=snapshot([root,child],{revision:"2",previousStateDigest:s.stateDigest,revocations:[revoked],authorityEvents:[proof("approve"),proof("child-approved"),revoked.approvalEvidenceRef]});
 t.head=()=>({...h,stateRef:{authorityStateId:"state",revision:"2",stateDigest:next.stateDigest},history:[s,next]});
 const after=evaluateCapabilityAuthority(running,next,t);
 assert.equal(after.status,"REVOKED");assert.equal(after.reasonCode,"ANCESTOR_REVOKED");assert.equal(after.evidence?.fence,null);
 assert.equal(revalidateAuthorityFence(pending,running,t).allowed,false);
 assert.equal(revalidateAuthorityFence(first,rq,t).allowed,false);
 assert.deepEqual([...ledger],before);
 assert.equal(ledger.has(running.requestId),false);
});

test("PC-RR03-AC23 authorized governance receives bound escalation and terminal transition; audit failure blocks",()=>{
 const s=snapshot(),t=fixture(s,{normalize,restrictions:()=>restricted(categoryAtoms("context",[atom("escalation.atom")]))});
 const h=t.head(),rq={...request,permissions:{context:[scope("escalation")]}};
 const event={authorizationRef:grantRef(grant),revokedAt:h.clock,authorizedBy:issuer,approvalEvidenceRef:proof("terminal.approval")};
 const next=snapshot([grant],{revision:"2",previousStateDigest:s.stateDigest,revocations:[event],authorityEvents:[proof("approve"),event.approvalEvidenceRef]});
 const newRef={authorityStateId:"state",revision:"2",stateDigest:next.stateDigest};
 const original=t.review;
 const refs={identity:proof("journal.subject"),scope:proof("journal.scope"),escalation:proof("journal.escalation"),terminal:proof("journal.terminal"),revocation:proof("journal.revocation"),terminalGovernance:proof("journal.terminal-governance")};
 const routed:any[]=[];
 t.review=(kind:string,claim:any)=>{
  if(kind==="request-subject"){assert.deepEqual(claim,{request:rq,principal:rq.subject});return {ref:refs.identity,result:"verified",claim}}
  if(kind==="operation-scope"){assert.deepEqual(claim,{request:rq,chain:[rq.authorizationRef]});return {ref:refs.scope,result:"verified",claim}}
  if(kind==="terminal-transition"){assert.deepEqual(claim,{stateRef:newRef,event});return {ref:refs.terminal,result:"verified",claim,raw:"synthetic-private-payload"}}
  if(kind==="revocation"){assert.deepEqual(claim,event);return {ref:refs.revocation,result:"verified",claim}}
  if(kind==="governance-review-boundary"){
   const terminal=t.head().stateRef.revision==="2";
   assert.deepEqual(claim,{request:rq,reasonCodes:terminal?["GRANT_REVOKED","PERMISSION_DENIED"]:["PERMISSION_DENIED"]});
   const ref=terminal?refs.terminalGovernance:refs.escalation;
   routed.push(structuredClone({ref,claim}));
   return {ref,result:"verified",claim,raw:"synthetic-private-payload"};
  }
  return original(kind,claim);
 };
 const escalation=evaluateCapabilityAuthority(rq,s,t);assert.equal(escalation.status,"DENIED");
 assertBoundDenial(escalation,t,rq,h.stateRef,"PERMISSION_DENIED",[refs.identity,refs.scope,refs.escalation]);
 t.head=()=>({...h,stateRef:newRef,history:[s,next]});
 const terminal=evaluateCapabilityAuthority(rq,next,t);assert.equal(terminal.status,"REVOKED");
 assertBoundDenial(terminal,t,rq,newRef,"GRANT_REVOKED",[refs.identity,refs.scope,refs.terminal,refs.revocation,refs.terminalGovernance]);
 assert.deepEqual(terminal.evidence?.reasonCodes,["GRANT_REVOKED","PERMISSION_DENIED"]);
 assert.deepEqual(routed,[{ref:refs.escalation,claim:{request:rq,reasonCodes:["PERMISSION_DENIED"]}},{ref:refs.terminalGovernance,claim:{request:rq,reasonCodes:["GRANT_REVOKED","PERMISSION_DENIED"]}}]);
 t.commitAudit=()=>null;
 const blocked=evaluateCapabilityAuthority(rq,next,t);assert.equal(blocked.status,"MISSING");assert.equal(blocked.reasonCode,"AUDIT_UNAVAILABLE");
 assert.equal(blocked.decision,null);assert.equal(blocked.evidence,null);assert.equal(revalidateAuthorityFence(blocked,rq,t).allowed,false);
});

test("RV03-01 unavailable audit identity is null and verified identity retained",()=>{
 const s=snapshot();
 for(const kind of ["request-subject","operation-scope"]){
  for(const disposition of ["denied","unresolved"] as const){
   const t=denyReview(fixture(s),kind,disposition),res=evaluateCapabilityAuthority(request,s,t);
   assert.notEqual(res.status,"AUTHORIZED");
   assert.equal(res.decision?.[kind==="request-subject"?"subject":"operation"],null);
   assert.equal(res.evidence?.requestDigest,canonicalAuthorityDigest(request));
   assert.equal(res.evidence?.fence,null);
   assert.deepEqual(t.readAudit(res.decision!.evidenceRef),{decision:res.decision,evidence:res.evidence});
  }
 }
 const t=fixture(s),prior=t.review;
 t.review=(kind:string,claim:any)=>kind==="request-subject"?{ref:proof("substitution"),result:"verified",claim:{different:true}}:prior(kind,claim);
 assert.equal(evaluateCapabilityAuthority(request,s,t).decision?.subject,null);
 const noState=evaluateCapabilityAuthority(request,null,fixture(s));
 assert.equal(noState.decision?.subject,null);assert.equal(noState.decision?.authorizationRef,null);
 assert.equal(noState.decision?.operation,null);assert.equal(noState.evidence?.requestDigest,canonicalAuthorityDigest(request));
 const missing={...request,authorizationRef:{authorizationId:"absent",grantDigest:"0".repeat(64)}};
 const absent=evaluateCapabilityAuthority(missing,s,fixture(s));
 assert.equal(absent.decision?.subject,null);assert.equal(absent.decision?.authorizationRef,null);assert.equal(absent.evidence?.fence,null);
 const denied=evaluateCapabilityAuthority(request,s,denyReview(fixture(s),"human-gate"));
 assert.deepEqual(denied.decision?.subject,subject);assert.deepEqual(denied.decision?.operation,operationScope);
});

// r0.4 complementary clause witnesses, synthetic trust ports only.
test("RV03-02 RR03-R01/R19/R22 all ten gates independently scoped and human approval never reused",()=>{
 const shared=proof("combined.explicit.approval");
 const grants=AUTHORITY_GATES.map((gate,i)=>({...grant,...upstream,authorizationId:"gate-"+i,approvalEvidenceRef:shared,
  operationScope:{...operationScope,gate,actionId:"gate-"+i},permissions:{context:[scope("one")]},constraints:operationalConstraints}));
 const state=snapshot(grants,{authorityEvents:[shared]});
 const allow=categoryAtoms("context",[atom("one.atom")]);
 const claims=grants.map(g=>({grantRef:grantRef(g),operation:g.operationScope}));
 const make=()=>{
  const t=fixture(state,{normalize,restrictions:()=>upstreamRestrictions(allow)}),prior=t.review;
  t.review=(k:string,c:any)=>{
   if(k==="human-gate"){
    const allowed=claims.some(x=>JSON.stringify(x.grantRef)===JSON.stringify(c.grantRef)&&JSON.stringify(x.operation)===JSON.stringify(c.request.operationScope));
    return {ref:shared,claim:c,result:allowed?"verified":"denied"};
   }
   return prior(k,c);
  };return t;
 };
 for(const [i,g] of grants.entries()){
  const rq={...request,...upstream,authorizationRef:grantRef(g),operationScope:g.operationScope,permissions:g.permissions,attemptRef:proof("attempt")};
  const t=make(),result=evaluateCapabilityAuthority(rq,state,t);
  assert.equal(result.status,"AUTHORIZED",g.operationScope.gate+":"+result.reasonCode);
  assert.equal(revalidateAuthorityFence(result,rq,t).allowed,true,g.operationScope.gate);
  const different=grants[(i+1)%grants.length].operationScope;
  const denied=evaluateCapabilityAuthority({...rq,operationScope:different},state,make());
  assert.notEqual(denied.status,"AUTHORIZED");assert.ok(denied.evidence?.reasonCodes.includes("WRONG_GATE"));
  assert.equal(revalidateAuthorityFence(result,{...rq,operationScope:different},t).allowed,false);
  const stale=make(),before=evaluateCapabilityAuthority(rq,state,stale),h=stale.head();
  stale.head=()=>({...h,clock:before.evidence!.fence.validUntil});
  assert.equal(revalidateAuthorityFence(before,rq,stale).allowed,false);
  if(["HUMAN_ACCEPTANCE","INTEGRATION_AUTHORIZATION","RELEASE_AUTHORIZATION"].includes(g.operationScope.gate)){
   for(const disposition of ["denied","unresolved"] as const)
    assert.notEqual(evaluateCapabilityAuthority(rq,state,denyReview(make(),"human-gate",disposition)).status,"AUTHORIZED");
  }
 }
});
test("RV03-02 RR03-R02 strict conditional fields and closed identity",()=>{
 const {root,child}=delegationPair();
 assert.equal(validateAuthorityRecord("grant",{...root,parentAuthorizationRef:grantRef(grant)}),false);
 const {parentAuthorizationRef,...noParent}=child;
 assert.equal(validateAuthorityRecord("grant",noParent),false);
 assert.equal(validateAuthorityRecord("grant",{...child,parentAuthorizationRef:[grantRef(root),grantRef(grant)]}),false);
 for(const k of Object.keys(grant)){
  const invalid={...grant};delete (invalid as any)[k];assert.equal(validateAuthorityRecord("grant",invalid),false,k);
 }
 for(const k of Object.keys(request)){
  const invalid={...request};delete (invalid as any)[k];assert.equal(validateAuthorityRecord("request",invalid),false,k);
 }
 assert.equal(validateAuthorityRecord("request",{...request,taskScope:{kind:"project",taskId:"task"}}),false);
 assert.equal(validateAuthorityRecord("request",{...request,taskScope:{kind:"task"}}),false);
});
test("RV03-02 RR03-R03 verified policy origin and accountable scope independently",()=>{
 const g={...grant,authoritySource:"policy",authorizedBy:person("policy","policy-service")},x=withGrant(g);
 const t=fixture(x.s),prior=t.review;
 const approvedPolicy={grantRef:grantRef(g),record:g};let reviewed=false;
 t.review=(k:string,c:any)=>{
  if(k==="origin"){reviewed=true;assert.deepEqual(c,approvedPolicy);return {ref:proof("human.policy.approval"),result:"verified",claim:c}}
  return prior(k,c);
 };
 const good=evaluateCapabilityAuthority(x.r,x.s,t);
 assert.equal(good.status,"AUTHORIZED");assert.ok(reviewed);
 assert.ok(good.evidence?.conditionRefs.some((r:any)=>r.evidenceId==="human.policy.approval"));
 assert.notEqual(evaluateCapabilityAuthority(x.r,x.s,denyReview(fixture(x.s),"operation-scope")).status,"AUTHORIZED");
 assert.notEqual(evaluateCapabilityAuthority(x.r,x.s,denyReview(fixture(x.s),"origin")).status,"AUTHORIZED");
});
test("RV03-02 RR03-R04/R09 project policy and valid ungranted target substitutions",()=>{
 const s=snapshot();
 const replacements=[
  {projectScope:{...projectScope,projectId:"other"}},
  {policyRef:ver("different.policy")},
  {artifactIdentity:[ref("other")],operationScope:{...operationScope,targetRefs:[ref("other")]}},
  {operationScope:{...operationScope,actionId:"different"}}
 ];
 for(const [i,change] of replacements.entries()){
  const rq={...request,...change};assert.ok(validateAuthorityRecord("request",rq));
  const denial=evaluateCapabilityAuthority(rq,s,fixture(s));
  assert.notEqual(denial.status,"AUTHORIZED");
  assert.ok(denial.evidence?.reasonCodes.includes(["OPERATION_SCOPE_DENIED","STALE_POLICY","RESOURCE_SCOPE_DENIED","OPERATION_SCOPE_DENIED"][i]));
 }
});
import {validateCapabilityBinding} from "../../packages/core/src/capability-binding.ts";
test("RV03-04 RR03-AC05 object order and raw PC-01 digest handoff",()=>{
 const flip=(x:any):any=>Array.isArray(x)?x.map(flip):x&&typeof x==="object"?Object.fromEntries(Object.entries(x).reverse().map(([k,v])=>[k,flip(v)])):x;
 const decl={schemaVersion:"1",bindingId:"grim-test.sample.capability",ownerSkill:"grim-test",...ref("primary"),dependencies:[],
  capability:{id:"sample.capability",requires:[]},policy:{},runtime:{contractRef:ver("runtime"),requiredFeatures:["bounded.context"]},permissions:{},
  execution:{mode:"advisory",budgets:ver("budget"),retry:ver("retry"),cancellation:ver("cancel")},
  inputContract:{ref:ver("input")},outputContract:{ref:ver("output"),normalizationRef:ver("mapping")},
  provenance:{sourceEvidenceRef:ref("source-evidence"),licenseRecordRef:ref("license"),noticeRefs:[],reviewEvidenceRefs:[ref("review")],closureEvidenceRef:ref("closure")}};
 const raw=Buffer.from(JSON.stringify(decl)),different=Buffer.from(JSON.stringify(flip(decl)));
 const capture=(bytes:Buffer,commit:string)=>{
  const revision={...ref("decl"),source:{...ref("decl").source,commit},integrity:{algorithm:"sha256" as const,digest:awaitlessHash(bytes)}};
  const result=validateCapabilityBinding(bytes,{declarationRevision:{ref:revision,canonicalRepository:revision.source.repository,objectFormat:"sha1",objectType:"commit",exactBytesVerified:true},reviews:[]});
  // Partial PC-01 evidence establishes only exact raw revision, not operational authorization.
  assert.equal(result.status,"EVIDENCE_UNRESOLVED");assert.deepEqual(result.declarationRevision,revision);
  assert.equal(result.declarationDigest,awaitlessHash(bytes));return revision;
 };
 const a=capture(raw,"a".repeat(40)),b=capture(different,"b".repeat(40));assert.notEqual(a.integrity.digest,b.integrity.digest);
 const g={...grant,...upstream,bindingIdentity:{bindingId:decl.bindingId,declarationRevision:a},operationScope:{...operationScope,gate:"BINDING_APPROVAL"}};
 const rq={...request,...upstream,bindingIdentity:g.bindingIdentity,operationScope:g.operationScope,authorizationRef:grantRef(g)};
 const s=snapshot([g]);assert.equal(canonicalAuthorityDigest(g),canonicalAuthorityDigest(flip(g)));
 assert.equal(canonicalAuthorityDigest(rq),canonicalAuthorityDigest(flip(rq)));
 assert.notEqual(canonicalAuthorityDigest(rq),a.integrity.digest);
 const t=fixture(s,{restrictions:()=>upstreamRestrictions()});
 assert.equal(evaluateCapabilityAuthority(rq,s,t).status,"AUTHORIZED");
 assert.equal(evaluateCapabilityAuthority({...rq,bindingIdentity:{...g.bindingIdentity,declarationRevision:b}},s,t).reasonCode,"STALE_BINDING");
});
test("RV03-02 RR03-R07/R09 every applicable layer independent and unresolved scope",()=>{
 const g={...grant,...upstream,operationScope:{...operationScope,gate:"BINDING_APPROVAL"},permissions:{context:[scope("one")]}};
 const x=withGrant(g,{...upstream,permissions:g.permissions}),allow=categoryAtoms("context",[atom("one.atom")]);
 const complete=()=>upstreamRestrictions(allow);
 assert.equal(evaluateCapabilityAuthority(x.r,x.s,fixture(x.s,{normalize,restrictions:complete})).status,"AUTHORIZED");
 for(const k of complete().layers.map(l=>l.kind)){
  const t=fixture(x.s,{normalize,restrictions:()=>({...complete(),layers:complete().layers.filter(l=>l.kind!==k)})});
  assert.equal(evaluateCapabilityAuthority(x.r,x.s,t).reasonCode,"SCOPE_EVIDENCE_MISSING",k);
 }
 const bad=complete();bad.layers.find(l=>l.kind==="protected-repository")!.prohibited=allow;
 assert.equal(evaluateCapabilityAuthority(x.r,x.s,fixture(x.s,{normalize,restrictions:()=>bad})).reasonCode,"MANDATORY_RESTRICTION");
 assert.equal(evaluateCapabilityAuthority(x.r,x.s,fixture(x.s,{normalize:(c:string,e:any)=>({...normalize(c,e),atoms:[]}),restrictions:complete})).reasonCode,"SCOPE_EVIDENCE_MISSING");
 const s=snapshot();assert.notEqual(evaluateCapabilityAuthority(request,s,denyReview(fixture(s),"applicability","unresolved")).status,"AUTHORIZED");
});
test("RV03-06 RR03-R09 normalized action and resource independently reviewed against operation",()=>{
 const g={...grant,permissions:{context:[scope("one")]}},x=withGrant(g,{permissions:g.permissions}),allow=categoryAtoms("context",[atom("one.atom")]);
 for(const mismatch of ["none","action","resource"]){
  const selected={...normalize("context",scope("one")).atoms[0],actionId:mismatch==="action"?"unrelated":operationScope.actionId,resourceRef:mismatch==="resource"?ver("other"):ver("artifact")};
  const t=fixture(x.s,{restrictions:()=>restricted(allow),normalize:(c:string,e:any)=>({...normalize(c,e),atoms:[selected]})}),prior=t.review;
  let definitionReviewed=false,scopeReviewed=false;
  t.review=(k:string,c:any)=>{
   if(k==="atom-definition"){assert.deepEqual(c.definition,selected);definitionReviewed=true;}
   if(k==="operation-scope"){
    scopeReviewed=true;assert.ok(definitionReviewed);assert.deepEqual(c.request.operationScope,operationScope);
    const allowed=selected.actionId===c.request.operationScope.actionId&&selected.resourceRef.source.path===c.request.operationScope.targetRefs[0].source.path;
    return {ref:proof("review.operation.relationship"),result:allowed?"verified":"denied",claim:c};
   }
   return prior(k,c);
  };
  const result=evaluateCapabilityAuthority(x.r,x.s,t);assert.ok(scopeReviewed);
  assert.equal(result.status,mismatch==="none"?"AUTHORIZED":"DENIED");
  if(mismatch!=="none")assert.equal(result.reasonCode,"RESOURCE_SCOPE_DENIED");
 }
});
test("RV03-02 RR03-R10/R11 delegation derivation, depth decrement and child constraint/permission widening",()=>{
 const {root,child,allow,s,rq}=delegationPair();
 assert.equal(evaluateCapabilityAuthority(rq,s,denyReview(fixture(s,{normalize,restrictions:()=>restricted(allow)}),"derivation","unresolved")).status,"MISSING");
 const expanded={...child,permissions:{context:[scope("one")]}};
 const depth={...child,delegationPolicy:{allowed:true,remainingDepth:"1",allowedSubjects:root.delegationPolicy.allowedSubjects}};
 for(const g of [expanded,depth]){
  const st=snapshot([root,g],{authorityEvents:[proof("approve"),proof("child-approved")]});
  assert.notEqual(evaluateCapabilityAuthority({...rq,authorizationRef:grantRef(g)},st,fixture(st,{normalize,restrictions:()=>restricted(allow)})).status,"AUTHORIZED");
 }
 for(const k of ["budgets","constraintRef"]){
  const changed={...child,constraints:{...child.constraints,[k]:ver("weaker."+k.toLowerCase())}};
  const st=snapshot([root,changed],{authorityEvents:[proof("approve"),proof("child-approved")]});
  const t=fixture(st,{normalize,restrictions:()=>restricted(allow)}),prior=t.review;
  t.review=(kind:string,c:any)=>kind==="derivation"?{ref:proof("constraint.review"),claim:c,result:JSON.stringify(c.constraints)===JSON.stringify(c.parentConstraints)?"verified":"denied"}:prior(kind,c);
  assert.equal(evaluateCapabilityAuthority({...rq,authorizationRef:grantRef(changed)},st,t).reasonCode,"DELEGATION_DENIED");
 }
});
test("RV03-05 RR03-R12/R18 exact validFrom and independent chain policy attempt deadlines",()=>{
 const now="2026-12-22T00:00:00Z";
 const g={...grant,...upstream,operationScope:{...operationScope,gate:"INVOCATION_AUTHORIZATION"},permissions:{context:[scope("one")]},constraints:operationalConstraints,validFrom:now};
 const allow=categoryAtoms("context",[atom("one.atom")]);
 for(const cause of ["chain","policy","attempt"]){
  const early="2026-12-22T00:10:00Z",late="2026-12-22T02:00:00Z";
  const gr={...g,expiresAt:cause==="chain"?early:late};
  const policyDeadline=cause==="policy"?early:late,attemptDeadline=cause==="attempt"?early:late;
  const st=snapshot([gr]),rq={...request,...upstream,operationScope:gr.operationScope,authorizationRef:grantRef(gr),permissions:gr.permissions,attemptRef:proof("attempt")};
  const restrictions=()=>({...upstreamRestrictions(allow),deadline:[policyDeadline,attemptDeadline].sort()[0]});
  const t=fixture(st,{normalize,restrictions}),prior=t.review;
  t.review=(k:string,c:any)=>{
   if(k==="applicability")assert.equal(c.restrictions.deadline,[policyDeadline,attemptDeadline].sort()[0]);
   if(k==="attempt")assert.deepEqual(c.attemptRef,rq.attemptRef);
   return prior(k,c);
  };
  const result=evaluateCapabilityAuthority(rq,st,t);
  assert.equal(result.status,"AUTHORIZED",result.reasonCode);assert.equal(result.evidence?.fence.validUntil,early);
  const head=t.head();t.head=()=>({...head,clock:early});
  assert.equal(revalidateAuthorityFence(result,rq,t).allowed,false);
  assert.notEqual(evaluateCapabilityAuthority(rq,st,t).status,"AUTHORIZED");
 }
});
test("RV03-02 RR03-R13 independently exhaust resource and attempt at policy and grant scope",()=>{
 const s=snapshot();
 for(const layer of ["policy","grant.grant"])for(const kind of ["resource","attempt"]){
  const t=fixture(s,{budgetObservation:(_r:any,chain:any[],restrictions:any)=>{
   const obs=budgetObservation(chain,restrictions);
   obs.bounds.find(b=>b.scopeId===layer&&b.kind===kind)!.consumed="2";return obs;
  }});
  assert.equal(evaluateCapabilityAuthority(request,s,t).reasonCode,"BUDGET_EXHAUSTED");
 }
});
test("RV03-02 RR03-R14 independent budget and constraint history expansion requires new grant",()=>{
 const s=snapshot(),h=fixture(s).head();
 for(const k of ["budgets","constraintRef"]){
  const edited={...grant,constraints:{...grant.constraints,[k]:ver("expanded."+k.toLowerCase())}};
  const next=snapshot([edited],{revision:"2",previousStateDigest:s.stateDigest});
  const t=fixture(next,{head:()=>({...h,stateRef:{...h.stateRef,revision:"2",stateDigest:next.stateDigest},history:[s,next]})});
  assert.equal(evaluateCapabilityAuthority({...request,authorizationRef:grantRef(edited)},next,t).reasonCode,"INVALID_STATE");
 }
});
test("RV03-02 RR03-R17 separate grant time and effective permission substitutions",()=>{
 const s=snapshot(),t=fixture(s),r=evaluateCapabilityAuthority(request,s,t);assert.equal(r.status,"AUTHORIZED");
 for(const patch of [{authorizationRef:{authorizationId:"other",grantDigest:"a".repeat(64)}},{evaluatedAt:"2026-12-22T00:00:01Z"},{effectivePermissions:categoryAtoms("context",[atom("other.atom")])}]){
  const forged={...r,decision:{...r.decision,...patch}};
  assert.equal(revalidateAuthorityFence(forged,request,t).allowed,false);
 }
});
test("RV03-03 RR03-AC21 actual separate retry promote undo actions cannot use failed receipt",()=>{
 const gs=["retry","promote","undo"].map(actionId=>({...grant,authorizationId:actionId,operationScope:{...operationScope,actionId},approvalEvidenceRef:proof("approve."+actionId)}));
 const s=snapshot(gs,{authorityEvents:gs.map(g=>g.approvalEvidenceRef)});
 for(const g of gs){
  const rq={...request,authorizationRef:grantRef(g),operationScope:g.operationScope,attemptRef:proof("lost-outcome")};
  assert.equal(evaluateCapabilityAuthority(rq,s,fixture(s)).status,"AUTHORIZED");
  const t=fixture(s),prior=t.review;
  t.review=(k:string,c:any)=>k==="effect-state"?{ref:proof("unresolved."+g.operationScope.actionId),result:"denied",claim:c}:prior(k,c);
  const res=evaluateCapabilityAuthority(rq,s,t);assert.equal(res.reasonCode,"UNRESOLVED_EFFECT");
  assert.equal(res.evidence?.fence,null);assert.equal(revalidateAuthorityFence(res,rq,t).allowed,false);
 }
});
test("RV03-02 RR03-R23 issuance delegation and reconciliation attribution references retained",()=>{
 const {root,child,s,rq,allow}=delegationPair(),t=fixture(s,{normalize,restrictions:()=>restricted(allow)}),prior=t.review;
 const refs:any[]=[];
 t.review=(k:string,c:any)=>{
  if(k==="issuance-transition"||k==="derivation"){
   const ref=proof(k+"."+refs.length);refs.push(ref);return {ref,claim:c,result:"verified"};
  }return prior(k,c);
 };
 const res=evaluateCapabilityAuthority(rq,s,t);assert.equal(res.status,"AUTHORIZED");assert.equal(refs.length,3);
 for(const r of refs)assert.ok(res.evidence?.conditionRefs.some((a:any)=>a.evidenceId===r.evidenceId));
 assert.deepEqual(t.readAudit(res.decision!.evidenceRef),{decision:res.decision,evidence:res.evidence});
 const g={...grant,operationScope:{...operationScope,actionId:"reconcile"}},x=withGrant(g,{attemptRef:proof("lost-outcome")}),rt=fixture(x.s),review=rt.review;
 rt.review=(k:string,c:any)=>k==="effect-state"?{ref:proof("reconciliation.review"),result:"verified",claim:c}:review(k,c);
 const reconciled=evaluateCapabilityAuthority(x.r,x.s,rt);
 assert.equal(reconciled.status,"AUTHORIZED");assert.ok(reconciled.evidence?.conditionRefs.some((a:any)=>a.evidenceId==="reconciliation.review"));
 assert.deepEqual(rt.readAudit(reconciled.decision!.evidenceRef),{decision:reconciled.decision,evidence:reconciled.evidence});
});

// RR03-R19 complementary stale-read and atomic boundary races at each synthetic gate.
test("RR03-R19 every synthetic gate fails fresh-head and atomic restriction race",()=>{
 const allow=categoryAtoms("context",[atom("one.atom")]);
 for(const [i,gate] of AUTHORITY_GATES.entries()){
  const g={...grant,...upstream,authorizationId:"race-"+i,operationScope:{...operationScope,gate,actionId:"race-"+i},constraints:operationalConstraints,permissions:{context:[scope("one")]}};
  const st=snapshot([g]),rq={...request,...upstream,authorizationRef:grantRef(g),operationScope:g.operationScope,permissions:g.permissions,attemptRef:proof("race.attempt")};
  const fresh=()=>fixture(st,{normalize,restrictions:()=>upstreamRestrictions(allow)});
  const t=fresh(),res=evaluateCapabilityAuthority(rq,st,t);assert.equal(res.status,"AUTHORIZED",gate);
  const h=t.head(),next=snapshot([g],{revision:"2",previousStateDigest:st.stateDigest});
  t.head=()=>({...h,stateRef:{...h.stateRef,revision:"2",stateDigest:next.stateDigest},history:[st,next]});
  let commits=0;const commit=t.commitBoundary;
  t.commitBoundary=(claim:any)=>{commits++;return commit(claim)};
  assert.equal(revalidateAuthorityFence(res,rq,t).allowed,false,gate);assert.equal(commits,0);
  // Boundary races occur after successful independent reevaluation but before protected accounting.
  for(const kind of ["head","restriction"]){
   const port=fresh(),d=evaluateCapabilityAuthority(rq,st,port);assert.equal(d.status,"AUTHORIZED",gate);
   const oldCommit=port.commitBoundary,oldHead=port.head(),oldRestrictions=port.restrictions;
   let called=0,committed=0;
   port.commitBoundary=(claim:any)=>{
    called++;
    if(kind==="head")port.head=()=>({...oldHead,stateRef:{...oldHead.stateRef,revision:"2",stateDigest:next.stateDigest},history:[st,next]});
    else port.restrictions=()=>({...oldRestrictions(),deadline:"2026-12-22T00:00:30Z"});
    const receipt=oldCommit(claim);if(receipt)committed++;return receipt;
   };
   assert.equal(revalidateAuthorityFence(d,rq,port).allowed,false,gate+":"+kind);
   assert.equal(called,1);assert.equal(committed,0);
  }
 }
});
