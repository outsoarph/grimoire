import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { validateAgainstSchema } from "./schema.ts";

export const DECLARATION_BYTE_LIMIT = 262_144;
export const DECLARATION_DEPTH_LIMIT = 32;
export const DEPENDENCY_LIMIT = 256;
export const DIAGNOSTIC_LIMIT = 50;
const CODE_ORDER = [
  "BYTE_LIMIT","INVALID_UTF8","INVALID_JSON","DUPLICATE_KEY","DEPTH_LIMIT","UNSUPPORTED_VERSION","UNKNOWN_FIELD","MISSING_FIELD","WRONG_TYPE","INVALID_FORMAT",
  "OWNER_NOT_IN_INVENTORY","BINDING_ID_CONFLICT","ARTIFACT_ID_CONFLICT","DEPENDENCY_LIMIT","DEPENDENCY_GRAPH_INVALID","CLOSURE_MISMATCH","REQUIRED_POLICY_INVALID","MODE_PERMISSION_CONFLICT","REFERENCE_MISMATCH","CONSTRAINT_CONFLICT","DECLARATION_REVISION_MISMATCH","EVIDENCE_CONFLICT",
  "DECLARATION_REVISION_UNRESOLVED","INVENTORY_UNRESOLVED","CLOSURE_UNRESOLVED","POLICY_UNRESOLVED","REFERENCE_UNRESOLVED","CONSTRAINT_UNRESOLVED","PROVENANCE_UNRESOLVED","VALIDATION_INCOMPLETE",
] as const;
export type DiagnosticCode=typeof CODE_ORDER[number];
export interface Diagnostic {code:DiagnosticCode;location:string}
export type ValidationStatus="INVALID"|"EVIDENCE_UNRESOLVED"|"VALIDATED_DRAFT";
export interface SourceRef {repository:string;commit:string;path:string}
export interface ArtifactRef {source:SourceRef;integrity:{algorithm:"sha256";digest:string}}
export interface VersionedRef extends ArtifactRef {version:string}
export interface DeclarationValidationResult {
  schemaVersion:"1";status:ValidationStatus;declarationDigest:string|null;bindingId:string|null;
  declarationRevision:ArtifactRef|null;effectiveClassification:"optional"|"required"|null;
  diagnostics:Diagnostic[];diagnosticsTruncated:boolean;
}
/** Trusted caller supplies independent, already reviewed, local evidence, never declaration fields.
 * A verified claim is an attestation of matching exact facts and reviewed applicability; the validator
 * compares claims, it does not infer trust by reading references or issue operational grants. */
export interface EvidenceReview {
  location:string;conclusion:"verified"|"unresolved"|"conflict";claim:unknown;evidenceRefs:readonly ArtifactRef[];
}
export interface DeclarationEvidence {
  inventory?: {owners:readonly string[];selections:readonly {bindingId:string;ownerSkill:string;capabilityId:string}[]};
  declarationRevision?: {ref:ArtifactRef;canonicalRepository:string;objectFormat:"sha1"|"sha256";objectType:"commit";exactBytesVerified:boolean};
  reviews:readonly EvidenceReview[];
}
type Obj=Record<string,any>;
const object=(v:unknown):v is Obj=>typeof v==="object"&&v!==null&&!Array.isArray(v);
const own=(o:object,k:string)=>Object.prototype.hasOwnProperty.call(o,k);
const hash=(b:Uint8Array)=>createHash("sha256").update(b).digest("hex");
const compare=(a:string,b:string)=>a<b?-1:a>b?1:0;
const ranks=new Map(CODE_ORDER.map((c,i)=>[c,i]));
const invalidCut=ranks.get("DECLARATION_REVISION_UNRESOLVED")!;
class Diagnostics {
  private readonly entries=new Map<string,Diagnostic>();
  add(code:DiagnosticCode,location=""){this.entries.set(code+"\0"+location,{code,location});}
  get invalid(){return [...this.entries.values()].some(x=>ranks.get(x.code)!<invalidCut);}
  finish(){const all=[...this.entries.values()].sort((a,b)=>ranks.get(a.code)!-ranks.get(b.code)!||compare(a.location,b.location));return {diagnostics:all.slice(0,DIAGNOSTIC_LIMIT),diagnosticsTruncated:all.length>DIAGNOSTIC_LIMIT};}
}
class ParseFailure extends Error {readonly code:DiagnosticCode;constructor(code:DiagnosticCode){super(code);this.code=code;}}
/** Bounded recursive descent; duplicate comparison occurs on decoded keys before insertion.
 * JSON.parse is used only for individual complete quoted tokens, never whole untrusted objects. */
function strictParse(s:string):Obj {
  let i=0;
  const fail=(c:DiagnosticCode="INVALID_JSON"):never=>{throw new ParseFailure(c);};
  const ws=()=>{while(i<s.length && (s[i]===" "||s[i]==="\t"||s[i]==="\r"||s[i]==="\n"))i++;};
  const str=():string=>{
    if(s[i]!== '"')return fail();
    const start=i++;
    while(i<s.length){const c=s[i++];if(c==='"'){
      let value:string;try{value=JSON.parse(s.slice(start,i));}catch{return fail();}
      if(!value.isWellFormed())return fail("INVALID_UTF8");return value;
    }
    if(c==="\\"){if(i>=s.length)return fail();i++;}else if(c.charCodeAt(0)<32)return fail();}
    return fail();
  };
  const value=(depth:number):unknown=>{
    ws();const c=s[i];
    if(c==="{"||c==="["){
      if(depth>DECLARATION_DEPTH_LIMIT)return fail("DEPTH_LIMIT");
      i++;ws();
      if(c==="{"){
        const out:Obj=Object.create(null);const seen=new Set<string>();
        if(s[i]==="}"){i++;return out;}
        while(true){ws();const k=str();if(seen.has(k))return fail("DUPLICATE_KEY");seen.add(k);ws();if(s[i++]!==":")return fail();out[k]=value(depth+1);ws();const sep=s[i++];if(sep==="}")return out;if(sep!==",")return fail();}
      }
      const out:unknown[]=[];if(s[i]==="]"){i++;return out;}
      while(true){out.push(value(depth+1));ws();const sep=s[i++];if(sep==="]")return out;if(sep!==",")return fail();}
    }
    if(c==='"')return str();
    for(const [token,v] of [["true",true],["false",false],["null",null]] as const){if(s.startsWith(token,i)){i+=token.length;return v;}}
    const number=/-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?/y;number.lastIndex=i;
    const m=number.exec(s);if(m){i=number.lastIndex;return Number(m[0]);}return fail();
  };
  ws();if(s[i]!=="{")return fail();const obj=value(1);ws();if(i!==s.length||!object(obj))return fail();return obj;
}
const schema=JSON.parse(readFileSync(new URL("../../../schemas/capability-binding.schema.json",import.meta.url),"utf8"));
/** Translate only known schema positions to safe diagnostics. Raw engine messages are never returned. */
function walkShape(v:unknown,s:Obj,loc:string,d:Diagnostics){
  if(s.type==="object"){
    if(!object(v)){d.add("WRONG_TYPE",loc);return;}
    for(const k of s.required??[])if(!own(v,k))d.add("MISSING_FIELD",loc+"/"+k);
    for(const k of Object.keys(v)){if(!own(s.properties,k))d.add("UNKNOWN_FIELD",loc+"/~unknown");else walkShape(v[k],s.properties[k],loc+"/"+k,d);}
  }else if(s.type==="array"){
    if(!Array.isArray(v)){d.add("WRONG_TYPE",loc);return;}
    if(s.minItems!==undefined&&v.length<s.minItems)d.add("INVALID_FORMAT",loc);
    v.forEach((x,i)=>walkShape(x,s.items,loc+"/"+i,d));
  }else if(s.type==="string"){
    if(loc==="/schemaVersion"&&v!=="1"){d.add("UNSUPPORTED_VERSION",loc);return;}
    if(typeof v!=="string"){d.add("WRONG_TYPE",loc);return;}
    if((s.const!==undefined&&s.const!==v)||(s.enum&&!s.enum.includes(v))||(s.pattern&&!new RegExp(s.pattern).test(v)))d.add("INVALID_FORMAT",loc);
  }
}
const pathPattern=/^[A-Za-z0-9._-]+$(?![\s\S])/;
const reserved=/^(?:CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i;
function pathOk(p:string){return p.split("/").every(x=>pathPattern.test(x)&&!x.endsWith(".")&&x.toLowerCase()!==".git"&&!reserved.test(x));}
function repoOk(r:string){
  const [host,...parts]=r.split("/");
  return host.length<=253&&host.split(".").length>=2&&host.split(".").every(x=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$(?![\s\S])/.test(x))&&parts.length>=2&&parts.every(p=>pathPattern.test(p)&&!p.endsWith("."))&&!/\.git$/i.test(parts.at(-1)!);
}
const isHex=(s:unknown,n:number)=>typeof s==="string"&&s.length===n&&!/[^0-9a-f]/.test(s);
function sourceOk(s:unknown):s is SourceRef {return object(s)&&Object.keys(s).length===3&&typeof s.repository==="string"&&repoOk(s.repository)&&(isHex(s.commit,40)||isHex(s.commit,64))&&typeof s.path==="string"&&pathOk(s.path);}
function artifactOk(r:unknown):r is ArtifactRef {return object(r)&&Object.keys(r).length===2&&sourceOk(r.source)&&object(r.integrity)&&Object.keys(r.integrity).length===2&&r.integrity.algorithm==="sha256"&&isHex(r.integrity.digest,64);}
const artifact=(x:Obj):ArtifactRef=>({source:x.source,integrity:x.integrity});
const tuple=(r:ArtifactRef)=>JSON.stringify([r.source.repository,r.source.commit,r.source.path,r.integrity.digest]);
const sourceKey=(r:ArtifactRef)=>JSON.stringify([r.source.repository,r.source.commit,r.source.path]);
const foldKey=(r:ArtifactRef)=>JSON.stringify([r.source.repository,r.source.commit,r.source.path.toLowerCase()]);
const categories=["context","filesystemRead","filesystemWrite","network","tools","externalProviderOperations","delegation"] as const;
const ceiling:Record<string,readonly string[]>={advisory:["context"],"read-only":["context","filesystemRead"],mutating:categories.slice(0,6),delegating:categories};
/** Canonical comparison of bounded local evidence values, not of declaration identity bytes. */
function canonical(x:unknown,depth=0,budget={units:0}):string {
  if(depth>40||++budget.units>4_194_304)throw new Error("evidence bound");
  if(x===null||typeof x==="boolean"||typeof x==="number"){if(typeof x==="number"&&!Number.isFinite(x))throw new Error("evidence type");return JSON.stringify(x);}
  if(typeof x==="string"){budget.units+=x.length;if(budget.units>4_194_304)throw new Error("evidence bound");return JSON.stringify(x);}
  if(Array.isArray(x)){if(x.length>32768)throw new Error("evidence bound");return "["+x.map(y=>canonical(y,depth+1,budget)).join(",")+"]";}
  if(object(x)&&(Object.getPrototypeOf(x)===Object.prototype||Object.getPrototypeOf(x)===null)){
    const keys=Object.keys(x).sort(compare);if(keys.length>32768)throw new Error("evidence bound");return "{"+keys.map(k=>{if(!Object.getOwnPropertyDescriptor(x,k)||!("value" in Object.getOwnPropertyDescriptor(x,k)!))throw new Error("evidence accessor");return canonical(k,depth+1,budget)+":"+canonical(x[k],depth+1,budget);}).join(",")+"}";
  }
  throw new Error("evidence type");
}
// Every array present in a review claim is a logical set (including graph nodes/edges),
// never a declaration's original byte sequence. Review evidence may list sets in any order.
function canonicalClaim(x:unknown):string {
  const encoded=canonical(x); // bounded snapshot and plain-data check before normalization
  const normalize=(v:any):any=>Array.isArray(v)?v.map(normalize).sort((a,b)=>compare(canonical(a),canonical(b))):object(v)?Object.fromEntries(Object.keys(v).map(k=>[k,normalize(v[k])])):v;
  return canonical(normalize(JSON.parse(encoded)));
}
const sorted=<T>(a:readonly T[]):T[]=>[...a].sort((x,y)=>compare(canonical(x),canonical(y)));
const duplicate=(a:readonly unknown[],key:(x:any)=>string=canonical)=>new Set(a.map(x=>key(x))).size!==a.length;
function validateGraph(o:Obj,d:Diagnostics){
  const deps:Obj[]=o.dependencies;
  if(deps.length>DEPENDENCY_LIMIT){d.add("DEPENDENCY_LIMIT","/dependencies");return;}
  const nodes=new Map<string,Obj>(),artifacts=new Set<string>([tuple(artifact(o))]);
  deps.forEach((n,i)=>{
    const loc="/dependencies/"+i;
    if(nodes.has(n.dependencyId))d.add("DEPENDENCY_GRAPH_INVALID",loc+"/dependencyId");else nodes.set(n.dependencyId,n);
    const t=tuple(artifact(n));if(artifacts.has(t))d.add("ARTIFACT_ID_CONFLICT",loc+"/source");artifacts.add(t);
    if((n.kind==="capability-artifact")!==own(n,"capabilityId"))d.add(n.kind==="capability-artifact"?"MISSING_FIELD":"INVALID_FORMAT",loc+"/capabilityId");
  });
  const checkEdges=(a:string[],loc:string)=>{if(duplicate(a)||a.some(x=>!nodes.has(x)))d.add("DEPENDENCY_GRAPH_INVALID",loc);};
  checkEdges(o.capability.requires,"/capability/requires");
  deps.forEach((n,i)=>checkEdges(n.requires,"/dependencies/"+i+"/requires"));
  const visited=new Set<string>(),active=new Set<string>();
  const visit=(id:string)=>{if(active.has(id)){d.add("DEPENDENCY_GRAPH_INVALID","/dependencies");return;}if(visited.has(id)||!nodes.has(id))return;
    active.add(id);for(const edge of nodes.get(id)!.requires)visit(edge);active.delete(id);visited.add(id);};
  for(const id of o.capability.requires)visit(id);
  if(visited.size!==nodes.size)d.add("DEPENDENCY_GRAPH_INVALID","/dependencies");
}
function validateReferences(o:Obj,d:Diagnostics){
  const exact=new Map<string,string>(),folded=new Map<string,string>();
  const scan=(v:unknown,loc:string)=>{
    if(Array.isArray(v)){v.forEach((x,i)=>scan(x,loc+"/"+i));return;}
    if(!object(v))return;
    if(own(v,"source")&&own(v,"integrity")){
      const r=artifact(v);
      if(!repoOk(r.source.repository))d.add("INVALID_FORMAT",loc+"/source/repository");
      if(!pathOk(r.source.path))d.add("INVALID_FORMAT",loc+"/source/path");
      const sk=sourceKey(r),fk=foldKey(r),old=exact.get(sk);
      if(old!==undefined&&old!==r.integrity.digest)d.add("ARTIFACT_ID_CONFLICT",loc+"/integrity/digest");
      if(folded.has(fk)&&folded.get(fk)!==r.source.path)d.add("ARTIFACT_ID_CONFLICT",loc+"/source/path");
      exact.set(sk,r.integrity.digest);folded.set(fk,r.source.path);
    }
    for(const k of Object.keys(v))scan(v[k],loc+"/"+k);
  };
  scan(o,"");
  const checkProv=(p:Obj,loc:string)=>{for(const key of ["noticeRefs","reviewEvidenceRefs"])if(duplicate(p[key],tuple))d.add("ARTIFACT_ID_CONFLICT",loc+"/"+key);};
  checkProv(o.provenance,"/provenance");
  o.dependencies.forEach((n:Obj,i:number)=>checkProv(n.provenance,"/dependencies/"+i+"/provenance"));
}
function validateSemantics(o:Obj,d:Diagnostics){
  if(o.bindingId!==o.ownerSkill+"."+o.capability.id)d.add("BINDING_ID_CONFLICT","/bindingId");
  validateReferences(o,d);validateGraph(o,d);
  if(o.policy.classification==="required"&&!o.policy.workflowPolicyRef)d.add("REQUIRED_POLICY_INVALID","/policy/workflowPolicyRef");
  if(duplicate(o.runtime.requiredFeatures))d.add("INVALID_FORMAT","/runtime/requiredFeatures");
  for(const category of categories){
    const a=o.permissions[category]??[];
    if(duplicate(a,x=>x.scopeId))d.add("MODE_PERMISSION_CONFLICT","/permissions/"+category);
    if(a.length&&!ceiling[o.execution.mode].includes(category))d.add("MODE_PERMISSION_CONFLICT","/permissions/"+category);
  }
  if(o.bindingId==="grim-clarify.grilling.questions"){
    if(o.execution.mode!=="advisory"||(o.policy.classification??"optional")!=="optional")d.add("MODE_PERMISSION_CONFLICT","/execution/mode");
    if(o.source.repository!=="github.com/mattpocock/skills"||o.source.commit!=="349eb107553f051004ac8fb48323ba4e0e804193"||o.source.path!=="skills/productivity/grilling/SKILL.md"||o.integrity.digest!=="f0596f6b01bf15857a2f237f1243cb70e38663d6bf44f13955c83fb0263ca5bb")d.add("REFERENCE_MISMATCH","/source");
  }
}
/** Exact finite sets from independently reviewed scope definition, never interpreted as authority.
 * Opaque identifiers retain exact spelling; no wildcard, control character or empty identifier. */
function scopeDefinitionOk(value:unknown):value is {resources:string[];contexts:string[];actions:string[]} {
  if(!object(value)||Object.keys(value).length!==3)return false;
  let count=0;
  for(const key of ["resources","contexts","actions"]){
    if(!own(value,key)||!Array.isArray(value[key])||value[key].length>32768)return false;
    const items=value[key];
    if(items.some((x:unknown)=>typeof x!=="string"||!x.length||x.length>4096||x.trim()!==x||/[\u0000-\u001f\u007f*?]/.test(x))||duplicate(items))return false;
    count+=items.length;
  }
  return count>0;
}
function reviewEvidence(o:Obj,e:DeclarationEvidence|undefined,rawDigest:string,d:Diagnostics):ArtifactRef|null {
  const inventory=e?.inventory;
  if(!inventory||!Array.isArray(inventory.owners)||!Array.isArray(inventory.selections)||inventory.owners.length>32768||inventory.selections.length>32768)d.add("INVENTORY_UNRESOLVED","/ownerSkill");
  else {
    if(!inventory.owners.includes(o.ownerSkill))d.add("OWNER_NOT_IN_INVENTORY","/ownerSkill");
    const sel=inventory.selections;
    // Selected registry entries are unique, not historical revision records.
    const selectedIds=new Set<string>(),selectedPairs=new Set<string>();
    for(const x of sel){
      if(!object(x)||typeof x.bindingId!=="string"||typeof x.ownerSkill!=="string"||typeof x.capabilityId!=="string"){d.add("INVENTORY_UNRESOLVED","/bindingId");continue;}
      const pair=JSON.stringify([x.ownerSkill,x.capabilityId]);
      if(selectedIds.has(x.bindingId)||selectedPairs.has(pair))d.add("BINDING_ID_CONFLICT","/bindingId");
      selectedIds.add(x.bindingId);selectedPairs.add(pair);
      if((x.bindingId===o.bindingId&&(x.ownerSkill!==o.ownerSkill||x.capabilityId!==o.capability.id))||
        (x.ownerSkill===o.ownerSkill&&x.capabilityId===o.capability.id&&x.bindingId!==o.bindingId))d.add("BINDING_ID_CONFLICT","/bindingId");
    }
    if(!sel.some(x=>object(x)&&x.bindingId===o.bindingId&&x.ownerSkill===o.ownerSkill&&x.capabilityId===o.capability.id))d.add("INVENTORY_UNRESOLVED","/bindingId");
  }
  let revision:ArtifactRef|null=null;
  const rev=e?.declarationRevision;
  if(!rev)d.add("DECLARATION_REVISION_UNRESOLVED");
  else if(!artifactOk(rev.ref)||rev.ref.integrity.digest!==rawDigest||rev.canonicalRepository!==rev.ref.source.repository||rev.objectType!=="commit"||rev.objectFormat!==(rev.ref.source.commit.length===40?"sha1":"sha256"))d.add("DECLARATION_REVISION_MISMATCH");
  else if(rev.exactBytesVerified!==true)d.add("DECLARATION_REVISION_UNRESOLVED");
  else revision=structuredClone(rev.ref);
  const entries=new Map<string,EvidenceReview>();
  const totalBudget={units:0};
  if(!e||!Array.isArray(e.reviews)||e.reviews.length>32768){if(e)d.add("VALIDATION_INCOMPLETE");}
  else for(const entry of e.reviews){
    if(!object(entry)||typeof entry.location!=="string"||entry.location.length>512){d.add("VALIDATION_INCOMPLETE");continue;}
    if(entries.has(entry.location)){d.add("EVIDENCE_CONFLICT");continue;}
    entries.set(entry.location,entry);
  }
  const hasVerifiedWitness=(r:EvidenceReview)=>r.conclusion==="verified"&&Array.isArray(r.evidenceRefs)&&
    r.evidenceRefs.length>0&&r.evidenceRefs.length<=32768&&r.evidenceRefs.every(artifactOk)&&!duplicate(r.evidenceRefs,tuple);
  const check=(loc:string,claim:unknown,unresolved:DiagnosticCode,conflict:DiagnosticCode)=>{
    const r=entries.get(loc);
    if(!r||r.conclusion==="unresolved"){d.add(unresolved,loc);return;}
    if(r.conclusion==="conflict"){d.add(conflict,loc);return;}
    if(!hasVerifiedWitness(r)){d.add(unresolved,loc);return;}
    try {canonical(r.claim,0,totalBudget);
      if(canonicalClaim(r.claim)!==canonicalClaim(claim))d.add(conflict,loc);}
    catch{d.add("VALIDATION_INCOMPLETE",loc);}
  };
  // An unavailable prerequisite prevents positive proof, but cannot erase an independently known
  // contradiction. Check only the facts that are available; never validate a partial review.
  const checkPartial=(loc:string,expected:Obj,unresolved:DiagnosticCode,conflict:DiagnosticCode,
    extraMismatch?:(claim:Obj)=>boolean)=>{
    const r=entries.get(loc);
    if(r?.conclusion==="conflict"){d.add(conflict,loc);return;}
    if(!r||!hasVerifiedWitness(r)){d.add(unresolved,loc);return;}
    try{
      const snapshot=JSON.parse(canonical(r.claim,0,totalBudget));
      if(object(snapshot)&&(Object.keys(expected).some(key=>own(snapshot,key)&&
        canonicalClaim(snapshot[key])!==canonicalClaim(expected[key]))||extraMismatch?.(snapshot))){
        d.add(conflict,loc);return;
      }
      d.add(unresolved,loc);
    }catch{d.add("VALIDATION_INCOMPLETE",loc);}
  };
  const checkArtifact=(a:Obj,loc:string)=>{
    const art=artifact(a); const prov=a.provenance;
    check(loc+"/source",{artifact:art,sourceEvidenceRef:prov.sourceEvidenceRef,canonicalRepository:a.source.repository,objectFormat:a.source.commit.length===40?"sha1":"sha256",objectType:"commit",exactBytesVerified:true},"REFERENCE_UNRESOLVED","REFERENCE_MISMATCH");
    check(loc+"/provenance",{artifact:art,sourceEvidenceRef:prov.sourceEvidenceRef,licenseRecordRef:prov.licenseRecordRef,noticeRefs:sorted(prov.noticeRefs),reviewEvidenceRefs:sorted(prov.reviewEvidenceRefs),reviewedUse:true,noticesComplete:true,reviewComplete:true},"PROVENANCE_UNRESOLVED","EVIDENCE_CONFLICT");
  };
  checkArtifact(o,"");
  const isPilot=o.bindingId==="grim-clarify.grilling.questions";
  if(isPilot)check("/provenance/licenseRecordRef",{
    artifact:artifact(o),licenseRecordRef:o.provenance.licenseRecordRef,licenseId:"MIT",
    // Ratified metadata only. No invented license path or acquisition of the upstream bytes.
    licenseArtifactIdentity:{repository:o.source.repository,commit:o.source.commit,digest:"0e7ac423bf2c6e223b7c5b156f8cf72da49d748e56a1641402c31f22ad07dbb5"},
  },"PROVENANCE_UNRESOLVED","EVIDENCE_CONFLICT");
  o.dependencies.forEach((n:Obj,i:number)=>checkArtifact(n,"/dependencies/"+i));
  check("/provenance/closureEvidenceRef",{root:artifact(o),rootRequires:sorted(o.capability.requires),dependencies:o.dependencies.map((x:Obj)=>({dependencyId:x.dependencyId,kind:x.kind,...artifact(x),requires:sorted(x.requires),...(x.capabilityId?{capabilityId:x.capabilityId}:{})})).sort((a:Obj,b:Obj)=>compare(a.dependencyId,b.dependencyId)),closureEvidenceRef:o.provenance.closureEvidenceRef,complete:true},"CLOSURE_UNRESOLVED","CLOSURE_MISMATCH");
  if(o.policy.workflowPolicyRef){
    // The policy review must identify the exact immutable declaration revision, not just its logical binding.
    const loc="/policy/workflowPolicyRef";
    const expected={bindingId:o.bindingId,classification:o.policy.classification??"optional",ref:o.policy.workflowPolicyRef,approved:true};
    if(!revision)checkPartial(loc,expected,"POLICY_UNRESOLVED","REQUIRED_POLICY_INVALID",
      claim=>artifactOk(claim.declarationRevision)&&claim.declarationRevision.integrity.digest!==rawDigest);
    else check(loc,{...expected,declarationRevision:revision},"POLICY_UNRESOLVED","REQUIRED_POLICY_INVALID");
  }
  check("/runtime/contractRef",{ref:o.runtime.contractRef,requiredFeatures:sorted(o.runtime.requiredFeatures),reviewedCompatible:true},"REFERENCE_UNRESOLVED","REFERENCE_MISMATCH");
  for(const role of ["budgets","retry","cancellation"])check("/execution/"+role,{ref:o.execution[role],role,mode:o.execution.mode,finiteCompatible:true},"CONSTRAINT_UNRESOLVED","CONSTRAINT_CONFLICT");
  check("/inputContract/ref",{ref:o.inputContract.ref,mode:o.execution.mode,reviewedCompatible:true},"REFERENCE_UNRESOLVED","REFERENCE_MISMATCH");
  check("/outputContract/ref",{ref:o.outputContract.ref,mode:o.execution.mode,reviewedCompatible:true},"REFERENCE_UNRESOLVED","REFERENCE_MISMATCH");
  check("/outputContract/normalizationRef",{ref:o.outputContract.normalizationRef,outputRef:o.outputContract.ref,reviewedCompatible:true},"REFERENCE_UNRESOLVED","REFERENCE_MISMATCH");
  const pilotContributions=["dependencies","question-candidates","rationale","recommendation"];
  for(const category of categories)(o.permissions[category]??[]).forEach((scope:Obj,i:number)=>{
    const loc="/permissions/"+category+"/"+i+"/scopeRef",r=entries.get(loc);
    // Local review projection of exact pinned definition: not a grant or an enforcement language.
    // The trusted reviewer verifies the definition bytes and the compatible action/context/resource set.
    if(!r||r.conclusion!=="verified"){
      if(r?.conclusion==="conflict")d.add("MODE_PERMISSION_CONFLICT",loc);
      else d.add("REFERENCE_UNRESOLVED",loc);
      return;
    }
    const claim=r.claim;
    const expected={scopeId:scope.scopeId,ref:scope.scopeRef,category,mode:o.execution.mode,inputRef:o.inputContract.ref,bounded:true,compatible:true};
    if(!object(claim)||!own(claim,"definition")){
      checkPartial(loc,expected,"REFERENCE_UNRESOLVED","MODE_PERMISSION_CONFLICT");return;
    }
    const definition=claim.definition;
    if(!scopeDefinitionOk(definition)){d.add("MODE_PERMISSION_CONFLICT",loc);return;}
    if(isPilot&&(category!=="context"||definition.resources.length||definition.actions.length||
      !definition.contexts.length||definition.contexts.some((x:string)=>!pilotContributions.includes(x)))){
      d.add("MODE_PERMISSION_CONFLICT",loc);return;
    }
    check(loc,{...expected,definition},"REFERENCE_UNRESOLVED","MODE_PERMISSION_CONFLICT");
  });
  if(isPilot)check("/permissions",{bindingId:o.bindingId,contributions:pilotContributions,contextOnly:true},"CONSTRAINT_UNRESOLVED","MODE_PERMISSION_CONFLICT");
  return revision;
}
/** Raw bytes only. Caller must provide a complete bounded capture; an interrupted capture is explicitly null.
 * No file paths, filesystem acquisition, providers, executable hooks, or authority effects are accepted. */
export function validateCapabilityBinding(bytes:Uint8Array|null,evidence?:DeclarationEvidence):DeclarationValidationResult {
  const d=new Diagnostics();let digest:string|null=null, parsed:Obj|null=null,revision:ArtifactRef|null=null;
  const finish=():DeclarationValidationResult=>{
    const report=d.finish();const status:ValidationStatus=d.invalid?"INVALID":report.diagnostics.length?"EVIDENCE_UNRESOLVED":"VALIDATED_DRAFT";
    return {schemaVersion:"1",status,declarationDigest:digest,bindingId:status!=="INVALID"&&parsed?parsed.bindingId:null,declarationRevision:status!=="INVALID"?revision:null,effectiveClassification:status!=="INVALID"&&parsed?(parsed.policy.classification??"optional"):null,...report};
  };
  if(!(bytes instanceof Uint8Array)){d.add("VALIDATION_INCOMPLETE");return finish();}
  if(bytes.byteLength>DECLARATION_BYTE_LIMIT){d.add("BYTE_LIMIT");return finish();}
  // Snapshot exact original bytes once; no normalization, including BOM and whitespace.
  const captured=Buffer.from(bytes);digest=hash(captured);
  let text:string;
  try{if(captured[0]===0xef&&captured[1]===0xbb&&captured[2]===0xbf)throw new Error("BOM");text=new TextDecoder("utf-8",{fatal:true}).decode(captured);}
  catch{d.add("INVALID_UTF8");return finish();}
  try{parsed=strictParse(text);}catch(error){d.add(error instanceof ParseFailure?error.code:"INVALID_JSON");return finish();}
  walkShape(parsed,schema,"",d);
  if(parsed.dependencies&&Array.isArray(parsed.dependencies)&&parsed.dependencies.length>DEPENDENCY_LIMIT)d.add("DEPENDENCY_LIMIT","/dependencies");
  // Always require the existing schema engine as a closed-type gate; never leak its raw issues.
  try{const issues=validateAgainstSchema(parsed,schema);if(issues.length&&!d.invalid)d.add("INVALID_FORMAT");}
  catch{d.add("VALIDATION_INCOMPLETE");parsed=null;return finish();}
  if(d.invalid)return finish();
  try{validateSemantics(parsed,d);if(!d.invalid)revision=reviewEvidence(parsed,evidence,digest,d);}
  catch{d.add("VALIDATION_INCOMPLETE");}
  return finish();
}
