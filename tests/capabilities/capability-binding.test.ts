import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { validateCapabilityBinding, type DeclarationEvidence } from "../../packages/core/src/capability-binding.ts";

const digest = (s: string | Uint8Array) => createHash("sha256").update(s).digest("hex");
const ref = (label: string) => ({source:{repository:"git.example.test/Fixtures/Upstream",commit:"a".repeat(40),path:label+".json"},integrity:{algorithm:"sha256",digest:digest(label)}});
const versioned = (label: string) => ({...ref(label),version:"1"});
const witness = ref("independent-review");
const raw = (d: unknown) => Buffer.from(JSON.stringify(d));
function fixture(): any {
  const primary=ref("primary");
  return {schemaVersion:"1",bindingId:"grim-fixture.sample.capability",ownerSkill:"grim-fixture",...primary,dependencies:[],
    capability:{id:"sample.capability",requires:[]},policy:{},runtime:{contractRef:versioned("runtime"),requiredFeatures:["bounded.context"]},permissions:{},
    execution:{mode:"advisory",budgets:versioned("budget"),retry:versioned("retry"),cancellation:versioned("cancel")},
    inputContract:{ref:versioned("input")},outputContract:{ref:versioned("output"),normalizationRef:versioned("mapping")},
    provenance:{sourceEvidenceRef:ref("source-evidence"),licenseRecordRef:ref("license"),noticeRefs:[],reviewEvidenceRefs:[witness],closureEvidenceRef:ref("closure")}};
}
const artifact=(d:any)=>({source:d.source,integrity:d.integrity});
const sourceClaim=(d:any)=>({artifact:artifact(d),sourceEvidenceRef:d.provenance.sourceEvidenceRef,canonicalRepository:d.source.repository,objectFormat:d.source.commit.length===40?"sha1":"sha256",objectType:"commit",exactBytesVerified:true});
const sort=(l:any[])=>[...l].sort((a,b)=>JSON.stringify(a)<JSON.stringify(b)?-1:JSON.stringify(a)>JSON.stringify(b)?1:0);
const provenanceClaim=(d:any)=>({artifact:artifact(d),sourceEvidenceRef:d.provenance.sourceEvidenceRef,licenseRecordRef:d.provenance.licenseRecordRef,noticeRefs:sort(d.provenance.noticeRefs),reviewEvidenceRefs:sort(d.provenance.reviewEvidenceRefs),reviewedUse:true,noticesComplete:true,reviewComplete:true});
function evidence(d:any, bytes=raw(d)): DeclarationEvidence {
  const entries: any[]=[];
  const reviewed=(location:string,claim:unknown)=>entries.push({location,conclusion:"verified",claim:structuredClone(claim),evidenceRefs:[structuredClone(witness)]});
  const classification=d.policy.classification??"optional";
  const revision={...ref("declaration"),integrity:{algorithm:"sha256" as const,digest:digest(bytes)}};
  reviewed("/source",sourceClaim(d)); reviewed("/provenance",provenanceClaim(d));
  d.dependencies.forEach((dep:any,i:number)=>{reviewed("/dependencies/"+i+"/source",sourceClaim(dep));reviewed("/dependencies/"+i+"/provenance",provenanceClaim(dep));});
  reviewed("/provenance/closureEvidenceRef",{root:artifact(d),rootRequires:sort(d.capability.requires),dependencies:d.dependencies.map((x:any)=>({dependencyId:x.dependencyId,kind:x.kind,...artifact(x),requires:sort(x.requires),...(x.capabilityId?{capabilityId:x.capabilityId}:{})})).sort((a:any,b:any)=>a.dependencyId<b.dependencyId?-1:1),closureEvidenceRef:d.provenance.closureEvidenceRef,complete:true});
  if(d.policy.workflowPolicyRef)reviewed("/policy/workflowPolicyRef",{bindingId:d.bindingId,declarationRevision:revision,classification,ref:d.policy.workflowPolicyRef,approved:true});
  reviewed("/runtime/contractRef",{ref:d.runtime.contractRef,requiredFeatures:sort(d.runtime.requiredFeatures),reviewedCompatible:true});
  for(const role of ["budgets","retry","cancellation"])reviewed("/execution/"+role,{ref:d.execution[role],role,mode:d.execution.mode,finiteCompatible:true});
  reviewed("/inputContract/ref",{ref:d.inputContract.ref,mode:d.execution.mode,reviewedCompatible:true});
  reviewed("/outputContract/ref",{ref:d.outputContract.ref,mode:d.execution.mode,reviewedCompatible:true});
  reviewed("/outputContract/normalizationRef",{ref:d.outputContract.normalizationRef,outputRef:d.outputContract.ref,reviewedCompatible:true});
  for(const [category, scopes] of Object.entries(d.permissions) as [string,any[]][])scopes.forEach((scope,i)=>reviewed("/permissions/"+category+"/"+i+"/scopeRef",{scopeId:scope.scopeId,ref:scope.scopeRef,category,mode:d.execution.mode,inputRef:d.inputContract.ref,bounded:true,compatible:true,
    definition:category==="context"?{resources:[],contexts:d.bindingId==="grim-clarify.grilling.questions"?["question-candidates","dependencies","recommendation","rationale"]:["question-candidates"],actions:[]}:{resources:["fixture-resource"],contexts:[],actions:["fixture-action"]}}));
  if(d.bindingId==="grim-clarify.grilling.questions"){
    reviewed("/permissions",{bindingId:d.bindingId,contributions:["dependencies","question-candidates","rationale","recommendation"],contextOnly:true});
    reviewed("/provenance/licenseRecordRef",{artifact:artifact(d),licenseRecordRef:d.provenance.licenseRecordRef,licenseId:"MIT",
      licenseArtifactIdentity:{repository:"github.com/mattpocock/skills",commit:"349eb107553f051004ac8fb48323ba4e0e804193",digest:"0e7ac423bf2c6e223b7c5b156f8cf72da49d748e56a1641402c31f22ad07dbb5"}});
  }
  return {inventory:{owners:[d.ownerSkill],selections:[{bindingId:d.bindingId,ownerSkill:d.ownerSkill,capabilityId:d.capability.id}]},declarationRevision:{ref:revision,canonicalRepository:revision.source.repository,objectFormat:"sha1",objectType:"commit",exactBytesVerified:true},reviews:entries} as DeclarationEvidence;
}
const validate=(d:any,e?:DeclarationEvidence)=>validateCapabilityBinding(raw(d),e);
const has=(r:ReturnType<typeof validateCapabilityBinding>,c:string)=>r.diagnostics.some(x=>x.code===c);
const bad=(d:any,code:string,e?:DeclarationEvidence)=>{const r=validate(d,e);assert.equal(r.status,"INVALID");assert.ok(has(r,code),JSON.stringify(r));assert.equal(r.bindingId,null);assert.equal(r.effectiveClassification,null);assert.equal(r.declarationRevision,null);};
const clone=<T>(d:T):T=>structuredClone(d);
function dependency(i:number):any {return {dependencyId:"node-"+i,kind:"artifact",...ref("dep-"+i),requires:[],provenance:{sourceEvidenceRef:ref("dep-source-"+i),licenseRecordRef:ref("dep-license-"+i),noticeRefs:[],reviewEvidenceRefs:[witness]}};}
test("PC-RR02-AC01/PC-01-AC01 closed v1 independent fixture, nonoperational result",()=>{
  const d=fixture(),e=evidence(d),r=validate(d,e);assert.equal(r.status,"VALIDATED_DRAFT",JSON.stringify(r));
  assert.deepEqual(Object.keys(r).sort(),["bindingId","declarationDigest","declarationRevision","diagnostics","diagnosticsTruncated","effectiveClassification","schemaVersion","status"].sort());
  assert.deepEqual(r.diagnostics,[]);assert.equal(r.effectiveClassification,"optional");assert.equal(r.diagnosticsTruncated,false);
  for(const version of [1,"2"]){const x=clone(d);x.schemaVersion=version;bad(x,"UNSUPPORTED_VERSION");}
  delete d.runtime;bad(d,"MISSING_FIELD");
});
test("PC-RR02-AC02/PC-01-AC02 strict raw parsing and depth",()=>{
  for(const [s,code] of [[Buffer.from([0xff]),"INVALID_UTF8"],[Buffer.from([0xef,0xbb,0xbf,123,125]),"INVALID_UTF8"],[Buffer.from('{"x":"\\ud800"}'),"INVALID_UTF8"],[Buffer.from('{"x":1,}'),"INVALID_JSON"],[Buffer.from('{} {}'),"INVALID_JSON"],[Buffer.from('[]'),"INVALID_JSON"],[Buffer.from('{/*x*/}'),"INVALID_JSON"],[Buffer.from('{"x":1,"\\u0078":2}'),"DUPLICATE_KEY"],[Buffer.from('{"x":{"a":1,"\\u0061":2}}'),"DUPLICATE_KEY"]] as const){
    const r=validateCapabilityBinding(s);assert.equal(r.status,"INVALID");assert.ok(has(r,code),JSON.stringify(r));
  }
  for(const n of [31,32]){const r=validateCapabilityBinding(Buffer.from('{"x":'+'['.repeat(n)+'0'+']'.repeat(n)+'}'));assert.equal(has(r,"DEPTH_LIMIT"),n===32);}
});
test("PC-RR02-AC03/PC-01-AC08 exact byte limit and immutable identity",()=>{
  const d=fixture(),b=raw(d),max=Buffer.concat([b,Buffer.alloc(262144-b.length,32)]);assert.equal(validateCapabilityBinding(max,evidence(d,max)).status,"VALIDATED_DRAFT");
  const over=validateCapabilityBinding(Buffer.concat([max,Buffer.from(" ")]));assert.ok(has(over,"BYTE_LIMIT"));assert.equal(over.declarationDigest,null);
  const changed=Buffer.concat([b,Buffer.from("\n")]);const r=validateCapabilityBinding(changed,evidence(d,b));assert.ok(has(r,"DECLARATION_REVISION_MISMATCH"));assert.notEqual(r.declarationDigest,digest(b));
});
test("PC-RR02-AC04/PC-01-AC03 strict unknown, null and sensitive keys",()=>{
  const d=fixture();d.runtime.provider="SECRET_VALUE";const r=validate(d);assert.ok(has(r,"UNKNOWN_FIELD"));assert.ok(!JSON.stringify(r).includes("SECRET_VALUE"));assert.ok(!JSON.stringify(r).includes("provider"));
  const x=fixture();x.policy.classification=null;bad(x,"WRONG_TYPE");
});
test("PC-RR02-AC05/PC-01-AC04/05 independent inventory and stable composite",()=>{
  const d=fixture(),e=evidence(d);assert.equal(validate(d).status,"EVIDENCE_UNRESOLVED");
  bad(d,"OWNER_NOT_IN_INVENTORY",{...e,inventory:{owners:[],selections:[]}});
  const x=clone(d);x.bindingId="grim-other.sample.capability";bad(x,"BINDING_ID_CONFLICT");
  bad(d,"BINDING_ID_CONFLICT",{...e,inventory:{owners:[d.ownerSkill],selections:[{ownerSkill:d.ownerSkill,capabilityId:d.capability.id,bindingId:"grim-other.sample.capability"}]}});
});
test("PC-RR02-AC06/07 PC-01-AC06/07/09 exact Git, digest and portable path",()=>{
  for(const commit of ["main","abcd","A".repeat(40)]){const d=fixture();d.source.commit=commit;bad(d,"INVALID_FORMAT");}
  for(const path of ["/foo","C:/a","a\\b","../a","a//b","a/%2e","a/CON.txt","a/.GiT","a/x.","a/é"]){const d=fixture();d.source.path=path;bad(d,"INVALID_FORMAT");}
  const d=fixture();d.source.repository="https://user:pass@git.example.test/x/y";bad(d,"INVALID_FORMAT");
  const x=fixture();x.integrity.digest="sha256:"+x.integrity.digest;bad(x,"INVALID_FORMAT");
  const a=fixture(),e=evidence(a);e.reviews[0].claim={};bad(a,"REFERENCE_MISMATCH",e);
});
test("PC-RR02-AC08/09 PC-01-AC10/11 graph, closure, limits and shared node",()=>{
  const d=fixture();d.dependencies=[dependency(1),dependency(2),dependency(3)];d.capability.requires=["node-1","node-2"];d.dependencies[0].requires=["node-3"];d.dependencies[1].requires=["node-3"];assert.equal(validate(d,evidence(d)).status,"VALIDATED_DRAFT");
  for(const mutate of [(x:any)=>x.dependencies[0].requires.push("node-3"),(x:any)=>x.dependencies[2].requires.push("node-1"),(x:any)=>x.capability.requires.push("missing"),(x:any)=>x.capability.requires.splice(1,1),(x:any)=>x.dependencies.push(clone(x.dependencies[0]))]){const x=clone(d);mutate(x);bad(x,"DEPENDENCY_GRAPH_INVALID");}
  const e=evidence(d);e.reviews=e.reviews.filter(x=>x.location!=="/provenance/closureEvidenceRef");assert.ok(has(validate(d,e),"CLOSURE_UNRESOLVED"));
  const mismatch=evidence(d);mismatch.reviews.find(x=>x.location==="/provenance/closureEvidenceRef")!.claim={};bad(d,"CLOSURE_MISMATCH",mismatch);
  const big=fixture();big.dependencies=Array.from({length:256},(_,i)=>dependency(i));big.capability.requires=big.dependencies.map((x:any)=>x.dependencyId);
  // Large closure may hit the independent raw-byte limit; count-only fixture is tested if complete raw bytes fit.
  assert.ok(!has(validate(big),"DEPENDENCY_LIMIT"));
  const over=clone(big);over.dependencies.push(dependency(256));over.capability.requires.push("node-256");const r=validate(over);assert.equal(r.status,"INVALID");assert.ok(has(r,"DEPENDENCY_LIMIT")||has(r,"BYTE_LIMIT"));
});
test("PC-RR02-AC10/PC-01-AC12/13 required policy review",()=>{
  const d=fixture(); d.policy.classification="required";bad(d,"REQUIRED_POLICY_INVALID");
  d.policy.workflowPolicyRef=versioned("policy");assert.ok(has(validate(d),"POLICY_UNRESOLVED"));assert.equal(validate(d,evidence(d)).status,"VALIDATED_DRAFT");
  const e=evidence(d);e.reviews.find(x=>x.location==="/policy/workflowPolicyRef")!.conclusion="conflict";bad(d,"REQUIRED_POLICY_INVALID",e);
});
test("PC-RR02-AC11/13 PC-01-AC15/16 runtime/version/constraint evidence",()=>{
  const d=fixture(),e=evidence(d);e.reviews.find(x=>x.location==="/runtime/contractRef")!.claim={};bad(d,"REFERENCE_MISMATCH",e);
  const m=evidence(d);m.reviews=m.reviews.filter(x=>x.location!=="/execution/budgets");assert.ok(has(validate(d,m),"CONSTRAINT_UNRESOLVED"));
  const c=evidence(d);c.reviews.find(x=>x.location==="/execution/retry")!.conclusion="conflict";bad(d,"CONSTRAINT_CONFLICT",c);
});
test("PC-RR02-AC12/PC-01-AC14 scoped maxima and pilot",()=>{
  const d=fixture(),scope={scopeId:"context.questions",scopeRef:versioned("scope")};d.permissions.context=[scope];assert.equal(validate(d,evidence(d)).status,"VALIDATED_DRAFT");
  for(const category of ["filesystemRead","filesystemWrite","network","tools","externalProviderOperations","delegation"]){const x=clone(d);x.permissions[category]=[scope];bad(x,"MODE_PERMISSION_CONFLICT");}
  const x=clone(d);x.execution.mode="read-only";x.permissions.filesystemWrite=[scope];bad(x,"MODE_PERMISSION_CONFLICT");
  const y=clone(d);y.execution.mode="mutating";y.permissions.delegation=[scope];bad(y,"MODE_PERMISSION_CONFLICT");
  const p=fixture();p.ownerSkill="grim-clarify";p.bindingId="grim-clarify.grilling.questions";p.capability.id="grilling.questions";p.execution.mode="read-only";bad(p,"MODE_PERMISSION_CONFLICT");
});
test("PC-RR02-AC14/15 PC-01-AC17/18 provenance and self-approval denied",()=>{
  const d=fixture(),e=evidence(d);e.reviews=e.reviews.filter(x=>x.location!=="/provenance");assert.ok(has(validate(d,e),"PROVENANCE_UNRESOLVED"));
  const x=clone(d);delete x.provenance.licenseRecordRef;bad(x,"MISSING_FIELD");
  const y=clone(d);y.approved=true;bad(y,"UNKNOWN_FIELD");
  const a=evidence(d);a.reviews.find(x=>x.location==="/provenance")!.claim={};bad(d,"EVIDENCE_CONFLICT",a);
});
test("PC-RR02-AC16/17 PC-01-AC19 deterministic diagnostics, cap, invalid precedence",()=>{
  const d=fixture(),e=evidence(d);assert.deepEqual(validate(d,e),validate(d,clone(e)));
  d.dependencies=Array.from({length:60},(_,i)=>{const x=dependency(i);x.integrity.digest="RAW_SECRET";x["secret-"+i]="RAW_SECRET";return x;});d.capability.requires=d.dependencies.map((x:any)=>x.dependencyId);
  const r=validate(d);assert.equal(r.status,"INVALID");assert.equal(r.diagnostics.length,50);assert.equal(r.diagnosticsTruncated,true);assert.ok(!JSON.stringify(r).includes("RAW_SECRET"));assert.ok(!JSON.stringify(r).includes("secret-"));assert.deepEqual(r,validate(d));
});
test("PC-RR02-AC07 case-fold conflicts, conflicting digest and duplicate artifact node",()=>{
  const d=fixture();d.dependencies=[dependency(1),dependency(2)];d.capability.requires=["node-1","node-2"];
  d.dependencies[1].source={...d.dependencies[0].source,path:d.dependencies[0].source.path.toUpperCase()};
  bad(d,"ARTIFACT_ID_CONFLICT");
  d.dependencies[1].source=clone(d.dependencies[0].source);
  bad(d,"ARTIFACT_ID_CONFLICT");
  d.dependencies[1].integrity=clone(d.dependencies[0].integrity);
  bad(d,"ARTIFACT_ID_CONFLICT");
});
test("PC-RR02-AC08 exact 256 and 257 supporting nodes under raw-byte cap",()=>{
  const d=fixture();
  const compact=(name:string)=>({source:{repository:"a.b/c/d",commit:"a".repeat(40),path:name},integrity:{algorithm:"sha256",digest:digest(name)}});
  d.dependencies=Array.from({length:256},(_,i)=>({dependencyId:"n"+i,kind:"artifact",...compact("a"+i),requires:[],provenance:{sourceEvidenceRef:compact("s"),licenseRecordRef:compact("l"),noticeRefs:[],reviewEvidenceRefs:[]}}));
  d.capability.requires=d.dependencies.map((x:any)=>x.dependencyId);
  assert.ok(raw(d).length<=262144);
  const r=validate(d,evidence(d));assert.equal(r.status,"VALIDATED_DRAFT",JSON.stringify(r));
  d.dependencies.push({...clone(d.dependencies[0]),dependencyId:"n256",...compact("a256")});d.capability.requires.push("n256");
  assert.ok(raw(d).length<=262144);bad(d,"DEPENDENCY_LIMIT");
});
test("PC-RR02-AC09 reviewed set ordering and exact evidence mismatch",()=>{
  const d=fixture();d.dependencies=[dependency(1),dependency(2)];d.capability.requires=["node-1","node-2"];
  const e=evidence(d);const c:any=e.reviews.find(x=>x.location==="/provenance/closureEvidenceRef")!.claim;c.dependencies.reverse();c.rootRequires.reverse();
  assert.equal(validate(d,e).status,"VALIDATED_DRAFT");
  const missing=clone(e);missing.reviews=missing.reviews.filter(x=>x.location!=="/dependencies/0/source");assert.ok(has(validate(d,missing),"REFERENCE_UNRESOLVED"));
});
test("PC-RR02-AC11/12 exact version and scope identities cannot be substituted",()=>{
  const d=fixture();d.permissions.context=[{scopeId:"context.questions",scopeRef:versioned("scope")}];const e=evidence(d);
  const changed=clone(d);changed.outputContract.normalizationRef.version="2";
  const mismatch=evidence(changed);mismatch.reviews.find(x=>x.location==="/outputContract/normalizationRef")!.claim=e.reviews.find(x=>x.location==="/outputContract/normalizationRef")!.claim;
  bad(changed,"REFERENCE_MISMATCH",mismatch);
  const scope=evidence(d);(scope.reviews.find(x=>x.location==="/permissions/context/0/scopeRef")!.claim as any).bounded=false;bad(d,"MODE_PERMISSION_CONFLICT",scope);
  const unknown=fixture();unknown.permissions.wildcard=[];bad(unknown,"UNKNOWN_FIELD");
});
test("PC-RR02-AC14 notice, reference and license identity reviews are independent",()=>{
  const d=fixture();d.provenance.noticeRefs=[ref("notice")];const e=evidence(d);
  e.reviews.find(x=>x.location==="/provenance")!.conclusion="unresolved";assert.ok(has(validate(d,e),"PROVENANCE_UNRESOLVED"));
  const x=fixture();x.provenance.noticeRefs=[ref("notice"),ref("notice")];bad(x,"ARTIFACT_ID_CONFLICT");
  const y=fixture();y.provenance.reviewEvidenceRefs=[];assert.equal(validate(y).status,"EVIDENCE_UNRESOLVED");assert.equal(validate(y,evidence(y)).status,"VALIDATED_DRAFT");
});
test("PC-RR02-AC16 incomplete capture and mismatch do not mint digest or revision",()=>{
  const r=validateCapabilityBinding(null);assert.equal(r.status,"EVIDENCE_UNRESOLVED");assert.equal(r.declarationDigest,null);assert.equal(r.bindingId,null);assert.equal(r.declarationRevision,null);
  const d=fixture(),e=evidence(d);e.declarationRevision!.objectFormat="sha256";bad(d,"DECLARATION_REVISION_MISMATCH",e);
  const partial=evidence(d);partial.declarationRevision!.exactBytesVerified=false;const u=validate(d,partial);assert.equal(u.status,"EVIDENCE_UNRESOLVED");assert.equal(u.declarationRevision,null);
});


// r0.2: synthetic evidence only; the pilot metadata is the reviewed reference, never acquired bytes.
const review=(e:DeclarationEvidence,loc:string)=>e.reviews.find(x=>x.location===loc)!;
function pilot(): any {
  const d=fixture();d.ownerSkill="grim-clarify";d.bindingId="grim-clarify.grilling.questions";d.capability.id="grilling.questions";
  d.source={repository:"github.com/mattpocock/skills",commit:"349eb107553f051004ac8fb48323ba4e0e804193",path:"skills/productivity/grilling/SKILL.md"};
  d.integrity={algorithm:"sha256",digest:"f0596f6b01bf15857a2f237f1243cb70e38663d6bf44f13955c83fb0263ca5bb"};
  d.permissions.context=[{scopeId:"context.questions",scopeRef:versioned("pilot-context")}];
  return d;
}
test("VR01 PC-01-AC04/05 RR02-AC05 selected inventory uniqueness",()=>{
  const d=fixture(),e=evidence(d),entry=e.inventory!.selections[0];
  e.inventory={owners:e.inventory!.owners,selections:[entry,clone(entry)]};
  bad(d,"BINDING_ID_CONFLICT",e);
});
test("VR02 PC-01-AC13 RR02-AC03/10 policy approval cannot replay across exact revisions",()=>{
  const d=fixture();d.policy={classification:"required",workflowPolicyRef:versioned("policy")};
  const old=evidence(d),changed=Buffer.concat([raw(d),Buffer.from("\n")]),fresh=evidence(d,changed);
  review(fresh,"/policy/workflowPolicyRef").claim=review(old,"/policy/workflowPolicyRef").claim;
  const r=validateCapabilityBinding(changed,fresh);
  assert.equal(r.status,"INVALID");assert.ok(has(r,"REQUIRED_POLICY_INVALID"));
});
test("VR03 PC-01-AC17 RR02-AC14/18 reviewed license identity mandatory for pilot",()=>{
  const d=pilot(),e=evidence(d);
  e.reviews=e.reviews.filter(x=>x.location!=="/provenance/licenseRecordRef");
  const r=validate(d,e);assert.equal(r.status,"EVIDENCE_UNRESOLVED");assert.ok(has(r,"PROVENANCE_UNRESOLVED"));
});
test("VR04 RR02-AC12 explicit exact scope definition cannot widen pilot",()=>{
  const d=pilot(),e=evidence(d);const c:any=review(e,"/permissions/context/0/scopeRef").claim;
  c.definition={resources:[],contexts:["question-candidates","owner-answer"],actions:[]};
  const r=validate(d,e);assert.equal(r.status,"INVALID");assert.ok(has(r,"MODE_PERMISSION_CONFLICT"));
  // Missing definition is not verified scope evidence.
  const absent=evidence(d);delete (review(absent,"/permissions/context/0/scopeRef").claim as any).definition;
  assert.equal(validate(d,absent).status,"EVIDENCE_UNRESOLVED");
});

test("VR01 RR02-AC05 canonical nine reviewed skill names, historical revision not selected twice",()=>{
  const owners=["grim-clarify","grim-design","grim-explore","grim-plan","grim-propose","grim-review","grim-specify","grim-tasks","grim-verify"];
  const d=fixture();d.ownerSkill="grim-design";d.bindingId="grim-design.sample.capability";
  const e=evidence(d);e.inventory={owners,selections:e.inventory!.selections};
  assert.equal(validate(d,e).status,"VALIDATED_DRAFT");
  const old=Buffer.concat([raw(d),Buffer.from(" ")]),history=evidence(d,old);history.inventory=e.inventory;
  assert.equal(validateCapabilityBinding(old,history).status,"VALIDATED_DRAFT"); // distinct immutable historical draft, not an activation
  assert.notEqual(validate(d,e).declarationDigest,validateCapabilityBinding(old,history).declarationDigest);
  const x=fixture();const missing=evidence(x);missing.inventory={owners,selections:missing.inventory!.selections};bad(x,"OWNER_NOT_IN_INVENTORY",missing);
  const conflicting=evidence(d);conflicting.inventory={owners,selections:[...e.inventory!.selections,{bindingId:"grim-design.other",ownerSkill:"grim-design",capabilityId:d.capability.id}]};bad(d,"BINDING_ID_CONFLICT",conflicting);
  const absent=evidence(d);delete absent.inventory;assert.equal(validate(d,absent).status,"EVIDENCE_UNRESOLVED");
});
test("VR02 RR02-AC03/10 escape identity and exact immutable policy review",()=>{
  const d=fixture();d.policy={classification:"required",workflowPolicyRef:versioned("policy")};
  const b=raw(d),escaped=Buffer.from(b.toString().replace("sample.capability","\\u0073ample.capability"));
  assert.deepEqual(JSON.parse(b.toString()),JSON.parse(escaped.toString()));
  assert.notEqual(digest(b),digest(escaped));
  const good=evidence(d,escaped);assert.equal(validateCapabilityBinding(escaped,good).status,"VALIDATED_DRAFT");
  const history=evidence(d,b);review(good,"/policy/workflowPolicyRef").claim=review(history,"/policy/workflowPolicyRef").claim;
  assert.equal(validateCapabilityBinding(escaped,good).status,"INVALID");
  const x=clone(d);x.policy.classification="optional";const changed=evidence(x);review(changed,"/policy/workflowPolicyRef").claim=review(evidence(d),"/policy/workflowPolicyRef").claim;bad(x,"REQUIRED_POLICY_INVALID",changed);
  const y=clone(d);y.policy.workflowPolicyRef.version="2";const e=evidence(y);review(e,"/policy/workflowPolicyRef").claim=review(evidence(d),"/policy/workflowPolicyRef").claim;bad(y,"REQUIRED_POLICY_INVALID",e);
  const moved=evidence(d);moved.declarationRevision!.ref.source.commit="b".repeat(40);bad(d,"REQUIRED_POLICY_INVALID",moved);
});
test("VR03/04 RR02-AC12/14/18 exact inactive pilot synthetic provenance and scope",()=>{
  const d=pilot(),e=evidence(d),r=validate(d,e);assert.equal(r.status,"VALIDATED_DRAFT",JSON.stringify(r));assert.equal(r.effectiveClassification,"optional");
  for(const field of ["licenseId","digest","repository","commit"]){
    const x=evidence(d),c:any=review(x,"/provenance/licenseRecordRef").claim;
    if(field==="licenseId")c.licenseId="Apache-2.0";else c.licenseArtifactIdentity[field]="wrong";
    bad(d,"EVIDENCE_CONFLICT",x);
  }
  const l=evidence(d);(review(l,"/provenance/licenseRecordRef").claim as any).licenseRecordRef=ref("other-license-record");bad(d,"EVIDENCE_CONFLICT",l);
  const unresolved=evidence(d);review(unresolved,"/provenance/licenseRecordRef").conclusion="unresolved";assert.equal(validate(d,unresolved).status,"EVIDENCE_UNRESOLVED");
  for(const def of [{resources:["repo-file"],contexts:["question-candidates"],actions:[]},{resources:[],contexts:["question-candidates"],actions:["write"]},{resources:[],contexts:["*"],actions:[]},{resources:[],contexts:["question-candidates","question-candidates"],actions:[]}]){
    const x=evidence(d);(review(x,"/permissions/context/0/scopeRef").claim as any).definition=def;bad(d,"MODE_PERMISSION_CONFLICT",x);
  }
  const x=evidence(d);(review(x,"/permissions/context/0/scopeRef").claim as any).scopeId="context.other";bad(d,"MODE_PERMISSION_CONFLICT",x);
  const y=evidence(d);(review(y,"/permissions/context/0/scopeRef").claim as any).inputRef=versioned("other-input");bad(d,"MODE_PERMISSION_CONFLICT",y);
  const policy=clone(d);policy.policy.classification="required";policy.policy.workflowPolicyRef=versioned("policy");bad(policy,"MODE_PERMISSION_CONFLICT",evidence(policy));
  const changed=clone(d);changed.integrity.digest=digest("wrong");bad(changed,"REFERENCE_MISMATCH",evidence(changed));
});
test("RR02-AC04 PC-01-AC03 every forbidden operational field and wrong nested type",()=>{
  for(const key of ["approval","enabled","provider","executableHook","command","credentials"]){const d=fixture();d.runtime[key]="RAW_SECRET";const r=validate(d);assert.equal(r.status,"INVALID");assert.ok(has(r,"UNKNOWN_FIELD"));assert.ok(!JSON.stringify(r).includes("RAW_SECRET"));assert.ok(!JSON.stringify(r).includes(key));}
  for(const badValue of [null,42,[],true]){const d=fixture();d.inputContract.ref=badValue;bad(d,"WRONG_TYPE");}
});
test("RR02-AC06/07 PC-01-AC06/09 full SHA-256 Git identity and portable path variants",()=>{
  const d=fixture();d.source.commit="b".repeat(64);d.source.path="OriginalCase/ReadMe.md";assert.equal(validate(d,evidence(d)).status,"VALIDATED_DRAFT");
  for(const field of ["canonicalRepository","objectFormat","objectType","artifact"]){const e=evidence(d);const c:any=review(e,"/source").claim;c[field]="wrong";bad(d,"REFERENCE_MISMATCH",e);}
  const u=evidence(d);review(u,"/source").conclusion="unresolved";assert.equal(validate(d,u).status,"EVIDENCE_UNRESOLVED");
  for(const path of ["\\\\server\\share","a/","a/./b","a/../b","a/%2F","a/NUL","a/LPT1.txt"]){const x=fixture();x.source.path=path;bad(x,"INVALID_FORMAT");}
  for(const repo of ["git.example.test/Fixtures/Upstream.git","git.example.test/Fixtures/Upstream/","GIT.example.test/Fixtures/Upstream","git.example.test:443/Fixtures/Upstream"]){const x=fixture();x.source.repository=repo;bad(x,"INVALID_FORMAT");}
  for(const commit of ["v1.0.0","a".repeat(39),"b".repeat(63),"a".repeat(39)+"g"]){const x=fixture();x.source.commit=commit;bad(x,"INVALID_FORMAT");}
});
test("RR02-AC11/13 PC-01-AC15/16 each mandatory contract and evidence role independently",()=>{
  const d=fixture();
  for(const role of ["budgets","retry","cancellation"]){const x=clone(d);delete x.execution[role];bad(x,"MISSING_FIELD");}
  const roles=[
    ["/runtime/contractRef","ref","REFERENCE_MISMATCH","REFERENCE_UNRESOLVED"],
    ["/inputContract/ref","ref","REFERENCE_MISMATCH","REFERENCE_UNRESOLVED"],
    ["/outputContract/ref","ref","REFERENCE_MISMATCH","REFERENCE_UNRESOLVED"],
    ["/outputContract/normalizationRef","ref","REFERENCE_MISMATCH","REFERENCE_UNRESOLVED"],
    ...["budgets","retry","cancellation"].map(role=>["/execution/"+role,"ref","CONSTRAINT_CONFLICT","CONSTRAINT_UNRESOLVED"])
  ];
  for(const [loc,key,conflict,unresolved] of roles){
    for(const prop of ["version","digest"]){const e=evidence(d),target:any=(review(e,loc).claim as any)[key];if(prop==="version")target.version="2";else target.integrity.digest=digest("other");bad(d,conflict,e);}
    const m=evidence(d);m.reviews=m.reviews.filter(x=>x.location!==loc);const r=validate(d,m);assert.equal(r.status,"EVIDENCE_UNRESOLVED");assert.ok(has(r,unresolved));
  }
  const features=evidence(d);(review(features,"/runtime/contractRef").claim as any).requiredFeatures=["other.feature"];bad(d,"REFERENCE_MISMATCH",features);
  for(const role of ["budgets","retry","cancellation"]){const e=evidence(d);(review(e,"/execution/"+role).claim as any).finiteCompatible=false;bad(d,"CONSTRAINT_CONFLICT",e);}
});
test("RR02-AC12 absent/empty permission and exact independently scoped definition",()=>{
  const d=fixture(),empty=clone(d);empty.permissions.context=[];
  assert.equal(validate(d,evidence(d)).status,"VALIDATED_DRAFT");assert.equal(validate(empty,evidence(empty)).status,"VALIDATED_DRAFT");
  d.permissions.context=[{scopeId:"context.questions",scopeRef:versioned("scope")}];
  for(const definition of [{resources:[],contexts:["*"],actions:[]},{resources:[],contexts:[],actions:[]},{resources:[],contexts:[" question "],actions:[]}]){
    const x=evidence(d);(review(x,"/permissions/context/0/scopeRef").claim as any).definition=definition;bad(d,"MODE_PERMISSION_CONFLICT",x);
  }
  const e=evidence(d);delete (review(e,"/permissions/context/0/scopeRef").claim as any).definition;
  assert.equal(validate(d,e).status,"EVIDENCE_UNRESOLVED");
});
test("RR02-AC14 PC-01-AC17 every primary/support provenance reference or unresolved review",()=>{
  const d=fixture();d.dependencies=[dependency(1)];d.capability.requires=["node-1"];d.provenance.noticeRefs=[ref("primary-notice")];d.dependencies[0].provenance.noticeRefs=[ref("support-notice")];
  assert.equal(validate(d,evidence(d)).status,"VALIDATED_DRAFT");
  for(const loc of ["/provenance","/dependencies/0/provenance"]){
    for(const field of ["sourceEvidenceRef","licenseRecordRef","noticeRefs","reviewEvidenceRefs"]){
      const e=evidence(d),c:any=review(e,loc).claim;c[field]=field.endsWith("Refs")?[ref("wrong")]:ref("wrong");bad(d,"EVIDENCE_CONFLICT",e);
    }
    const e=evidence(d);review(e,loc).conclusion="unresolved";assert.equal(validate(d,e).status,"EVIDENCE_UNRESOLVED");
  }
  const c=evidence(d);(review(c,"/provenance/closureEvidenceRef").claim as any).closureEvidenceRef=ref("other-closure");bad(d,"CLOSURE_MISMATCH",c);
});
test("RR02-AC16/17 PC-01-AC19 invalid dominates unresolved; exact code/location order and dedup",()=>{
  const d=fixture(),e=evidence(d);review(e,"/source").conclusion="unresolved";review(e,"/runtime/contractRef").conclusion="conflict";
  const r=validate(d,e);assert.equal(r.status,"INVALID");assert.equal(r.bindingId,null);assert.equal(r.effectiveClassification,null);assert.equal(r.declarationRevision,null);assert.deepEqual(r.diagnostics.map(x=>x.code),["REFERENCE_MISMATCH","REFERENCE_UNRESOLVED"]);
  const x=fixture(),m=evidence(x);delete m.inventory;delete m.declarationRevision;const unresolved=validate(x,m);assert.equal(unresolved.status,"EVIDENCE_UNRESOLVED");assert.equal(unresolved.declarationRevision,null);
  const large=fixture();large.dependencies=Array.from({length:60},(_,i)=>dependency(i));large.capability.requires=large.dependencies.map((x:any)=>x.dependencyId);
  for(const n of large.dependencies){n.secretOne="SECRET";n.secretTwo="SECRET";n.integrity.digest="bad";}
  const many=validate(large);assert.equal(many.status,"INVALID");assert.equal(many.diagnosticsTruncated,true);assert.equal(many.diagnostics.length,50);
  assert.equal(new Set(many.diagnostics.map(x=>x.code+" "+x.location)).size,50);
  assert.ok(many.diagnostics.every(x=>x.code==="UNKNOWN_FIELD"));assert.deepEqual(many.diagnostics.map(x=>x.location),many.diagnostics.map(x=>x.location).sort());
  assert.ok(!JSON.stringify(many).includes("SECRET"));
});


test("PC01-FR01 RR02-AC10/16 known policy refusal or contradiction dominates missing immutable revision",()=>{
  const d=fixture();d.policy={classification:"required",workflowPolicyRef:versioned("policy")};
  const loc="/policy/workflowPolicyRef";
  for(const rejection of ["conflict","unapproved","ref-mismatch","stale-raw-digest"]){
    const e=evidence(d);delete e.declarationRevision;
    const r=review(e,loc),claim:any=r.claim;
    if(rejection==="conflict")r.conclusion="conflict";
    if(rejection==="unapproved")claim.approved=false;
    if(rejection==="ref-mismatch")claim.ref.version="2";
    if(rejection==="stale-raw-digest")claim.declarationRevision.integrity.digest=digest("old-revision");
    const result=validate(d,e);
    assert.equal(result.status,"INVALID",rejection);
    assert.ok(has(result,"REQUIRED_POLICY_INVALID"),rejection);
    assert.ok(has(result,"DECLARATION_REVISION_UNRESOLVED"),rejection);
    assert.equal(result.bindingId,null);assert.equal(result.declarationRevision,null);assert.equal(result.effectiveClassification,null);
  }
});
test("PC01-FR01 missing revision alone or unverified negative claim stays unresolved, no positive approval",()=>{
  const d=fixture();d.policy={classification:"required",workflowPolicyRef:versioned("policy")};
  const loc="/policy/workflowPolicyRef";
  for(const variant of ["positive","missing-claim","unreviewed","missing-witness"]){
    const e=evidence(d);delete e.declarationRevision;
    if(variant==="missing-claim")e.reviews=e.reviews.filter(x=>x.location!==loc);
    if(variant==="unreviewed"){review(e,loc).conclusion="unresolved";(review(e,loc).claim as any).approved=false;}
    if(variant==="missing-witness"){review(e,loc).evidenceRefs=[];(review(e,loc).claim as any).approved=false;}
    const result=validate(d,e);assert.equal(result.status,"EVIDENCE_UNRESOLVED",variant);
    assert.ok(has(result,"POLICY_UNRESOLVED"));assert.equal(result.declarationRevision,null);
  }
});
test("PC01-FR02 RR02-AC12/16 known incompatible or unbounded scope dominates absent definition",()=>{
  const d=fixture();d.permissions.context=[{scopeId:"context.questions",scopeRef:versioned("scope")}];
  const loc="/permissions/context/0/scopeRef";
  for(const variant of ["unbounded","incompatible","scope-mismatch","input-mismatch","category-mismatch"]){
    const e=evidence(d),claim:any=review(e,loc).claim;delete claim.definition;
    if(variant==="unbounded")claim.bounded=false;
    if(variant==="incompatible")claim.compatible=false;
    if(variant==="scope-mismatch")claim.scopeId="context.other";
    if(variant==="input-mismatch")claim.inputRef=versioned("other-input");
    if(variant==="category-mismatch")claim.category="filesystemWrite";
    bad(d,"MODE_PERMISSION_CONFLICT",e);
  }
  const p=pilot(),pe=evidence(p),claim:any=review(pe,loc).claim;delete claim.definition;claim.bounded=false;
  bad(p,"MODE_PERMISSION_CONFLICT",pe);
});
test("PC01-FR02 absent scope definition alone or unverified negative claim remains unresolved",()=>{
  const d=fixture();d.permissions.context=[{scopeId:"context.questions",scopeRef:versioned("scope")}];
  const loc="/permissions/context/0/scopeRef";
  for(const variant of ["positive","missing-claim","unreviewed","missing-witness"]){
    const e=evidence(d),r=review(e,loc),claim:any=r.claim;delete claim.definition;
    if(variant==="missing-claim")e.reviews=e.reviews.filter(x=>x.location!==loc);
    if(variant==="unreviewed"){r.conclusion="unresolved";claim.bounded=false;}
    if(variant==="missing-witness"){r.evidenceRefs=[];claim.bounded=false;}
    const result=validate(d,e);assert.equal(result.status,"EVIDENCE_UNRESOLVED",variant);assert.ok(has(result,"REFERENCE_UNRESOLVED"));
  }
});
test("PC01-FR01/02 RR02-AC16/17 mixed 60 invalid and 60 unresolved evidence diagnostics retain invalid precedence at cap",()=>{
  const d=fixture();d.dependencies=Array.from({length:60},(_,i)=>dependency(i));d.capability.requires=d.dependencies.map((x:any)=>x.dependencyId);
  const e=evidence(d);
  for(const r of e.reviews){
    if(/^\/dependencies\/\d+\/source$/.test(r.location))r.conclusion="conflict";
    if(/^\/dependencies\/\d+\/provenance$/.test(r.location))r.conclusion="unresolved";
  }
  const result=validate(d,e);
  assert.equal(result.status,"INVALID");assert.equal(result.diagnostics.length,50);assert.equal(result.diagnosticsTruncated,true);
  assert.equal(result.bindingId,null);assert.equal(result.declarationRevision,null);assert.equal(result.effectiveClassification,null);
  const expected=Array.from({length:60},(_,i)=>"/dependencies/"+i+"/source").sort().slice(0,50);
  assert.deepEqual(result.diagnostics,expected.map(location=>({code:"REFERENCE_MISMATCH",location})));
  assert.deepEqual(result,validate(d,structuredClone(e)));
});
