type Shape=Record<string,any>;
const dia="https://json-schema.org/draft/2020-12/schema";
const st=(pattern:string):Shape=>({type:"string",pattern});
const one=(...values:string[]):Shape=>({type:"string",enum:values});
const fixed=(v:unknown):Shape=>({const:v});
const obj=(properties:Shape,optional:string[]=[]):Shape=>({type:"object",properties,required:Object.keys(properties).filter(k=>!optional.includes(k)),additionalProperties:false});
const arr=(items:Shape,minItems=0):Shape=>({type:"array",items,minItems,uniqueItems:true});
const nullable=(s:Shape):Shape=>({if:{const:null},then:{const:null},else:s});
const wrap=(s:Shape,title="Grimoire authority internal v1"):Shape=>({$schema:dia,title,...s});
const end="$(?![\\s\\S])";
const id=st("^[a-z0-9]+(?:-[a-z0-9]+)*(?:\\.[a-z0-9]+(?:-[a-z0-9]+)*)*"+end);
const digest=st("^[0-9a-f]{64}"+end);
const time=st("^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}Z"+end);
const revision=st("^[1-9][0-9]{0,19}"+end);
const depth=st("^(?:[0-9]|1[0-6])"+end);
const version=st("^[A-Za-z0-9][A-Za-z0-9._-]{0,63}"+end);
const source=obj({repository:st("^[a-z0-9.-]+/[A-Za-z0-9._/-]+"+end),commit:st("^(?:[a-f0-9]{40}|[a-f0-9]{64})"+end),path:st("^[A-Za-z0-9._/-]+"+end)});
const integrity=obj({algorithm:fixed("sha256"),digest});
const artifact=obj({source,integrity});
const versioned=obj({source,integrity,version});
const principal=obj({kind:one("human","agent","policy-service"),principalId:id,identityRef:artifact});
const grantRef=obj({authorizationId:id,grantDigest:digest});
const evidenceRef=obj({evidenceId:id,digest});
const stateRef=obj({authorityStateId:id,revision,stateDigest:digest});
const projectScope=obj({projectId:id,projectRef:artifact});
const taskScope:Shape={...obj({kind:one("project","task"),taskId:id,taskRef:artifact},["taskId","taskRef"]),if:{properties:{kind:fixed("task")}},then:{required:["taskId","taskRef"]},else:obj({kind:fixed("project")})};
const bindingIdentity=obj({bindingId:st("^grim-[a-z0-9]+(?:-[a-z0-9]+)*(?:\\.[a-z0-9]+(?:-[a-z0-9]+)*)+"+end),declarationRevision:artifact});
const dependencyIdentity=obj({primary:artifact,closureRef:artifact});
export const AUTHORITY_GATES=["DEPENDENCY_APPROVAL","BINDING_APPROVAL","ACQUISITION_AUTHORIZATION","RESOLUTION_AUTHORIZATION","INVOCATION_AUTHORIZATION","RESULT_VALIDATION","ARTIFACT_MUTATION_AUTHORIZATION","HUMAN_ACCEPTANCE","INTEGRATION_AUTHORIZATION","RELEASE_AUTHORIZATION"] as const;
export const AUTHORITY_CATEGORIES=["context","filesystemRead","filesystemWrite","network","tools","externalProviderOperations","delegation"] as const;
const operation=obj({gate:one(...AUTHORITY_GATES),actionId:id,targetRefs:arr(artifact,1)});
const scopeEntry=obj({scopeId:id,scopeRef:versioned});
const atomRef=obj({atomId:id,atomRef:versioned});
const permissions=obj(Object.fromEntries(AUTHORITY_CATEGORIES.map(c=>[c,arr(scopeEntry)])),[...AUTHORITY_CATEGORIES]);
const effective=obj(Object.fromEntries(AUTHORITY_CATEGORIES.map(c=>[c,arr(atomRef)])));
const constraints=obj({constraintRef:versioned,runtimeRef:versioned,budgets:versioned,retry:versioned,cancellation:versioned},["runtimeRef","budgets","retry","cancellation"]);
const delegation=obj({allowed:{type:"boolean"},remainingDepth:depth,allowedSubjects:arr(principal)});
const grant:Shape={...obj({schemaVersion:fixed("1"),authorizationId:id,authoritySource:one("human","policy","delegated"),authorizedBy:principal,authorizedSubject:principal,approvalEvidenceRef:evidenceRef,projectScope,taskScope,operationScope:operation,artifactIdentity:arr(artifact,1),bindingIdentity,dependencyIdentity,policyRef:versioned,permissions,constraints,delegationPolicy:delegation,parentAuthorizationRef:grantRef,issuedAt:time,validFrom:time,expiresAt:time},["bindingIdentity","dependencyIdentity","parentAuthorizationRef"]),if:{properties:{authoritySource:fixed("delegated")}},then:{required:["parentAuthorizationRef"]},else:obj(Object.fromEntries(Object.entries(obj({schemaVersion:fixed("1"),authorizationId:id,authoritySource:one("human","policy","delegated"),authorizedBy:principal,authorizedSubject:principal,approvalEvidenceRef:evidenceRef,projectScope,taskScope,operationScope:operation,artifactIdentity:arr(artifact,1),bindingIdentity,dependencyIdentity,policyRef:versioned,permissions,constraints,delegationPolicy:delegation,issuedAt:time,validFrom:time,expiresAt:time},["bindingIdentity","dependencyIdentity"]).properties)),["bindingIdentity","dependencyIdentity"])};
const request=obj({schemaVersion:fixed("1"),requestId:id,subject:principal,projectScope,taskScope,operationScope:operation,artifactIdentity:arr(artifact,1),bindingIdentity,dependencyIdentity,policyRef:versioned,permissions,authorizationRef:grantRef,attemptRef:evidenceRef},["bindingIdentity","dependencyIdentity","attemptRef"]);
const revocation=obj({authorizationRef:grantRef,revokedAt:time,authorizedBy:principal,approvalEvidenceRef:evidenceRef});
const supersession=obj({authorizationRef:grantRef,supersededAt:time,authorizedBy:principal,approvalEvidenceRef:evidenceRef,replacementRef:grantRef},["replacementRef"]);
const payload=obj({schemaVersion:fixed("1"),authorityStateId:id,revision,previousStateDigest:nullable(digest),policyRef:versioned,grants:arr(obj({record:grant,grantDigest:digest})),revocations:arr(revocation),supersessions:arr(supersession),authorityEvents:arr(evidenceRef)});
const state=obj({payload,stateDigest:digest});
export const AUTHORITY_REASONS={
 INVALID:["MALFORMED_RECORD","UNSUPPORTED_VERSION","CONFLICTING_IDENTITY","UNVERIFIED_ISSUER","UNVERIFIED_SUBJECT","INVALID_TRUST_EVIDENCE","INVALID_ANCESTRY","INVALID_TIME","INVALID_STATE","SELF_APPROVAL"],
 REVOKED:["GRANT_REVOKED","ANCESTOR_REVOKED"],SUPERSEDED:["GRANT_SUPERSEDED","ANCESTOR_SUPERSEDED"],EXPIRED:["GRANT_EXPIRED","ANCESTOR_EXPIRED"],
 STALE:["STALE_ARTIFACT","STALE_BINDING","STALE_DEPENDENCY","STALE_TASK","STALE_POLICY","STALE_STATE","STALE_FENCE"],
 DENIED:["WRONG_GATE","SUBJECT_SCOPE_DENIED","OPERATION_SCOPE_DENIED","RESOURCE_SCOPE_DENIED","PERMISSION_DENIED","MANDATORY_RESTRICTION","GRANT_UNION","DELEGATION_DENIED","BUDGET_EXHAUSTED","NOT_YET_VALID","HUMAN_APPROVAL_REQUIRED","UNRESOLVED_EFFECT"],
 MISSING:["GRANT_MISSING","TRUST_EVIDENCE_MISSING","STATE_UNAVAILABLE","TIME_UNAVAILABLE","POLICY_UNAVAILABLE","SCOPE_EVIDENCE_MISSING","BUDGET_EVIDENCE_MISSING","ATTEMPT_EVIDENCE_MISSING","AUDIT_UNAVAILABLE"],AUTHORIZED:["EXACT_SCOPE_AUTHORIZED"]
} as const;
const reason=one(...Object.values(AUTHORITY_REASONS).flat());
const statuses=Object.keys(AUTHORITY_REASONS);
const reasonRank=(code:string)=>statuses.findIndex(k=>(AUTHORITY_REASONS[k as Status] as readonly string[]).includes(code));
const reasonCompare=(a:string,b:string)=>reasonRank(a)-reasonRank(b)||(a<b?-1:a>b?1:0);
const decisionBase=obj({schemaVersion:fixed("1"),decisionId:id,authorizationRef:nullable(grantRef),subject:nullable(principal),operation:nullable(operation),status:one(...statuses),effectivePermissions:effective,reasonCode:reason,evaluatedAt:nullable(time),evidenceRef});
const decision:Shape={...decisionBase,if:{properties:{status:fixed("AUTHORIZED")}},then:{properties:{authorizationRef:grantRef,subject:principal,operation,evaluatedAt:time,reasonCode:fixed("EXACT_SCOPE_AUTHORIZED")}},else:{properties:{effectivePermissions:obj(Object.fromEntries(AUTHORITY_CATEGORIES.map(c=>[c,fixed([])])))}}};
const fence=obj({authorityStateId:id,authorityRevision:revision,authorityStateDigest:digest,authorizationRef:grantRef,decisionId:id,requestDigest:digest,validUntil:time});
const evidence=obj({schemaVersion:fixed("1"),evidenceId:id,decisionId:id,requestDigest:nullable(digest),authorizationRef:nullable(grantRef),ancestry:arr(grantRef),stateRef:nullable(stateRef),evaluatedAt:nullable(time),conditionRefs:arr(evidenceRef),reasonCodes:arr(reason,1),fence:nullable(fence)});
const scopeDefinition=obj({schemaVersion:fixed("1"),scopeId:id,category:one(...AUTHORITY_CATEGORIES),atoms:arr(atomRef)});
const atomDefinition=obj({schemaVersion:fixed("1"),atomId:id,category:one(...AUTHORITY_CATEGORIES),actionId:id,resourceRef:versioned});
export const authorityRecordSchemas={grant:wrap(grant,"Grimoire capability authorization v1"),request:wrap(request),state:wrap(state),payload:wrap(payload),decision:wrap(decision,"Grimoire capability authority decision v1"),evidence:wrap(evidence),fence:wrap(fence),scopeDefinition:wrap(scopeDefinition),atomDefinition:wrap(atomDefinition)};

import {createHash} from "node:crypto";
import {validateAgainstSchema} from "./schema.ts";
type RecordValue=Record<string,any>;
type Status=keyof typeof AUTHORITY_REASONS;
const object=(v:unknown):v is RecordValue=>v!==null&&typeof v==="object"&&!Array.isArray(v);
const own=(v:object,k:string)=>Object.hasOwn(v,k);
const compare=(a:string,b:string)=>a<b?-1:a>b?1:0;
const ascii=(s:string)=>/^[ -~]*$/.test(s);
const ordered=new Set(["ancestry","reasonCodes"]);
const hash=(s:string)=>createHash("sha256").update(s,"utf8").digest("hex");
/** Parse untrusted original internal record bytes; do not use JSON.parse on whole objects. */
export function parseAuthorityRecord(bytes:Uint8Array):unknown {
 const s=new TextDecoder("utf-8",{fatal:true,ignoreBOM:true}).decode(bytes);
 let i=0; const err=():never=>{throw new Error("MALFORMED_RECORD")};
 const ws=()=>{while(/[\t\n\r ]/.test(s[i]??"")&&i<s.length)i++};
 const str=():string=>{
  const m=/"(?:[^"\\\u0000-\u001f]|\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4}))*"/y;m.lastIndex=i;
  const hit=m.exec(s);if(!hit)return err();i=m.lastIndex;
  const v=JSON.parse(hit[0]);if(!ascii(v))return err();return v;
 };
 const val=(d:number):unknown=>{
  if(d>128)return err();ws();const c=s[i];
  if(c==='"')return str();
  if(c==="{"){i++;ws();const o=Object.create(null);if(s[i]==="}"){i++;return o}
   while(true){ws();const k=str();if(own(o,k))return err();ws();if(s[i++]!==":")return err();o[k]=val(d+1);ws();const sep=s[i++];if(sep==="}")return o;if(sep!==",")return err()}
  }
  if(c==="["){i++;ws();const a=[];if(s[i]==="]"){i++;return a}while(true){a.push(val(d+1));ws();const sep=s[i++];if(sep==="]")return a;if(sep!==",")return err()}}
  for(const [t,r] of [["true",true],["false",false],["null",null]] as const)if(s.startsWith(t,i)){i+=t.length;return r}
  return err();
 };
 const out=val(0);ws();if(i!==s.length)return err();return out;
}
function canonical(v:unknown,key="",stack=new Set<object>()):string {
 if(v===null||typeof v==="boolean")return JSON.stringify(v);
 if(typeof v==="string"&&ascii(v))return JSON.stringify(v);
 if(typeof v!=="object"||v===null||stack.has(v))throw new Error("MALFORMED_RECORD");
 stack.add(v);let out:string;
 if(Array.isArray(v)){
  const elements=v.map(x=>canonical(x,"",stack));
  if(new Set(elements).size!==elements.length)throw new Error("CONFLICTING_IDENTITY");
  out="["+(ordered.has(key)?elements:elements.sort(compare)).join(",")+"]";
 } else {
  if(Object.getPrototypeOf(v)!==Object.prototype&&Object.getPrototypeOf(v)!==null)throw new Error("MALFORMED_RECORD");
  out="{"+Object.keys(v).sort(compare).map(k=>{if(!ascii(k))throw new Error("MALFORMED_RECORD");return JSON.stringify(k)+":"+canonical((v as RecordValue)[k],k,stack)}).join(",")+"}";
 }
 stack.delete(v);return out;
}
/** Hash only closed, validated internal typed records; raw artifact bytes use RR02. */
export function canonicalAuthorityDigest(v:unknown):string{
 if(!(["grant","request","payload","evidence"] as const).some(k=>validateAuthorityRecord(k,v)))throw new Error("MALFORMED_RECORD");
 return hash(canonical(v));
}
const equal=(a:unknown,b:unknown)=>a===undefined||b===undefined?a===b:canonical(a)===canonical(b);
const subset=(a:unknown[],b:unknown[])=>a.every(v=>b.some(w=>equal(v,w)));
const goodTime=(x:string)=>/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(x)&&!x.startsWith("0000")&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().replace(".000Z","Z")===x;
function validSource(v:RecordValue):boolean {
 const parts=v.repository.split("/"), host=parts.shift(),p=v.path.split("/");
 const label=/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
 return host.length<=253&&host.split(".").length>=2&&host.split(".").every((x:string)=>label.test(x))&&parts.length>=2&&parts.every((x:string)=>/^[A-Za-z0-9._-]+$/.test(x)&&x!=="."&&x!==".."&&!x.endsWith("."))&&!/\.git$/i.test(parts.at(-1))&&p.every((x:string)=>/^[A-Za-z0-9._-]+$/.test(x)&&x!=="."&&x!==".."&&!x.endsWith(".")&&!/^\.git$/i.test(x)&&!/^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i.test(x));
}
function semantic(v:any,key="",seen=new Map<string,string>()):void{
 if(Array.isArray(v)){
  const ids=new Set<string>();
  for(const item of v){
   if(object(item)){
    const target=item.record?.authorizationId??item.authorizationRef?.authorizationId??item.authorizationId??item.scopeId??item.atomId??item.evidenceId??item.principalId;
    if(target!==undefined){if(ids.has(target))throw new Error("CONFLICTING_IDENTITY");ids.add(target)}
   }
   semantic(item,key,seen);
  }return;
 }
 if(!object(v)){if(typeof v==="string"&&["issuedAt","validFrom","expiresAt","revokedAt","supersededAt","evaluatedAt","validUntil"].includes(key)&&!goodTime(v))throw new Error("INVALID_TIME");
 if(key==="revision"&&typeof v==="string"&&BigInt(v)>18446744073709551615n)throw new Error("INVALID_STATE");return}
 if(own(v,"repository")&&own(v,"commit")&&own(v,"path")&&!validSource(v))throw new Error("MALFORMED_RECORD");
 if(v.source&&v.integrity){const k=v.source.repository+"\0"+v.source.commit+"\0"+v.source.path.toLowerCase();const exact=v.source.path+"\0"+v.integrity.digest;if(seen.has(k)&&seen.get(k)!==exact)throw new Error("CONFLICTING_IDENTITY");seen.set(k,exact)}
 for(const [k,w] of Object.entries(v))semantic(w,k,seen);
}
export function validateAuthorityRecord(kind:keyof typeof authorityRecordSchemas,value:unknown):boolean{
 try{if(validateAgainstSchema(value,authorityRecordSchemas[kind]).length)return false;canonical(value);semantic(value);if(kind==="grant"&&!grantInvariants(value as RecordValue))return false;
 if((kind==="state"||kind==="payload")&&!(kind==="state"?(value as RecordValue).payload:(value as RecordValue)).grants.every((e:RecordValue)=>grantInvariants(e.record)))return false;
 if(kind==="request"&&!subset((value as RecordValue).operationScope.targetRefs,(value as RecordValue).artifactIdentity))return false;
 if(kind==="decision"&&!(AUTHORITY_REASONS[(value as RecordValue).status as Status] as readonly string[]).includes((value as RecordValue).reasonCode))return false; if(kind==="evidence"){const v=value as RecordValue; if((v.reasonCodes.includes("EXACT_SCOPE_AUTHORIZED")&&v.reasonCodes.length!==1)||(v.reasonCodes[0]==="EXACT_SCOPE_AUTHORIZED")!==!!v.fence||(v.fence&&(!v.evaluatedAt||!v.ancestry.length||!equal(v.ancestry[0],v.authorizationRef)))||v.ancestry.length>17||v.reasonCodes.some((c:string,i:number)=>i>0&&reasonCompare(v.reasonCodes[i-1],c)>=0))return false;if(v.fence&&(!equal(v.fence.authorizationRef,v.authorizationRef)||v.fence.requestDigest!==v.requestDigest||v.fence.decisionId!==v.decisionId||!equal(v.stateRef,{authorityStateId:v.fence.authorityStateId,revision:v.fence.authorityRevision,stateDigest:v.fence.authorityStateDigest})||v.fence.validUntil<=v.evaluatedAt))return false;} return true}catch{return false}
}
function grantInvariants(g:RecordValue):boolean{
 return g.issuedAt<=g.validFrom&&g.validFrom<g.expiresAt&&subset(g.operationScope.targetRefs,g.artifactIdentity)&&
 (g.delegationPolicy.allowed?g.delegationPolicy.remainingDepth!=="0"&&g.delegationPolicy.allowedSubjects.length>0:g.delegationPolicy.remainingDepth==="0"&&g.delegationPolicy.allowedSubjects.length===0);
}
function requireRecord(kind:keyof typeof authorityRecordSchemas,v:unknown):void{if(!validateAuthorityRecord(kind,v))throw new Error("MALFORMED_RECORD")}
function emptyPermissions(){return Object.fromEntries(AUTHORITY_CATEGORIES.map(c=>[c,[] as RecordValue[]])) as Record<string,RecordValue[]>}
const refOf=(record:RecordValue)=>({authorizationId:record.authorizationId,grantDigest:canonicalAuthorityDigest(record)});
const sr=(snapshot:RecordValue)=>({authorityStateId:snapshot.payload.authorityStateId,revision:snapshot.payload.revision,stateDigest:snapshot.stateDigest});
const effects=new Set(["ACQUISITION_AUTHORIZATION","RESOLUTION_AUTHORIZATION","INVOCATION_AUTHORIZATION","ARTIFACT_MUTATION_AUTHORIZATION","RELEASE_AUTHORIZATION"]);
const direct=new Set(["DEPENDENCY_APPROVAL","BINDING_APPROVAL","ACQUISITION_AUTHORIZATION","RESOLUTION_AUTHORIZATION","INVOCATION_AUTHORIZATION"]);
type Review={ref:RecordValue;result:"verified"|"denied"|"unresolved";claim:unknown};
/** Abstract counters: units and sources are independently reviewed, not chosen by the evaluator. */
type BudgetBound={scopeId:string;counterId:string;kind:"resource"|"attempt";unitRef:RecordValue;limit:string;consumed:string;reserved:string;requested:string};
type BudgetObservation={ref:RecordValue;ledgerRef:RecordValue;bounds:BudgetBound[]};
type BoundaryClaim={fence:RecordValue;request:RecordValue;freshFence:RecordValue;
 decisionRef:RecordValue;freshDecisionRef:RecordValue;effectivePermissions:RecordValue;
 restrictions:RecordValue;validUntil:string;budget:BudgetObservation};
type BoundaryReceipt={ref:RecordValue;claim:BoundaryClaim;result:"committed"};

/** Host-supplied trust port. Results are independent attestations scoped to the exact
 * immutable claim supplied, never read from the request. No provider or real
 * authorization storage is selected here. Unavailable controls fail closed. */
export interface AuthorityTrustPort {
 review(kind:string,claim:unknown):Review|null;
 head():{stateRef:RecordValue;history:RecordValue[];clock:string;previousClock:string;ref:RecordValue}|null;
 normalize(category:string,entry:RecordValue):{definition:RecordValue;atoms:RecordValue[];ref:RecordValue}|null;
 restrictions(request:RecordValue,chain:RecordValue[]):{layers:{kind:string;allowed:Record<string,RecordValue[]>;prohibited:Record<string,RecordValue[]>;ref:RecordValue}[];deadline:string;dependencyLinked:boolean;mode:"advisory"|"read-only"|"mutating"|"delegating"|"native";nativeOnly:boolean;ref:RecordValue}|null;
 allocate():{decisionId:string;evidenceId:string};
 commitAudit(decision:RecordValue,evidence:RecordValue):RecordValue|null;
 readAudit(ref:RecordValue):{decision:RecordValue;evidence:RecordValue}|null;
 /** Observation must include all applicable grant, policy and upstream bounds, including attempts. */
 budgetObservation(request:RecordValue,chain:RecordValue[],restrictions:RecordValue):BudgetObservation|null;
 /** A trusted implementation commits synthetic protected bookkeeping AND reservation atomically,
  * or returns null. A boolean precheck is not a commit receipt or permission for a later effect. */
 commitBoundary(claim:BoundaryClaim):BoundaryReceipt|null;
}
type Result={status:Status;reasonCode:string;decision:RecordValue|null;evidence:RecordValue|null};
const fail=(status:Status,reasonCode:string):Result=>({status,reasonCode,decision:null,evidence:null});
function historyValid(history:RecordValue[],current:RecordValue){
 if(history.length===0||!equal(history.at(-1),current))return false;
 let prev:RecordValue|null=null;
 for(const x of history){
  if(!validateAuthorityRecord("state",x)||x.stateDigest!==canonicalAuthorityDigest(x.payload))return false;
  const p=x.payload;if(p.authorityStateId!==current.payload.authorityStateId)return false;
  if(!prev){if(p.revision!=="1"||p.previousStateDigest!==null)return false}
  else if(BigInt(p.revision)!==BigInt(prev.payload.revision)+1n||p.previousStateDigest!==prev.stateDigest||!subset(prev.payload.grants,p.grants)||!subset(prev.payload.revocations,p.revocations)||!subset(prev.payload.supersessions,p.supersessions)||!subset(prev.payload.authorityEvents,p.authorityEvents))return false;
  for(const e of p.grants)if(e.grantDigest!==canonicalAuthorityDigest(e.record)||!p.authorityEvents.some((x:unknown)=>equal(x,e.record.approvalEvidenceRef)))return false;
  const by=new Map(p.grants.map((e:RecordValue)=>[e.record.authorizationId,e.grantDigest]));
  for(const e of [...p.revocations,...p.supersessions])if(by.get(e.authorizationRef.authorizationId)!==e.authorizationRef.grantDigest||!p.authorityEvents.some((x:unknown)=>equal(x,e.approvalEvidenceRef)))return false;
  for(const r of p.revocations){const u=p.supersessions.find((x:RecordValue)=>equal(x.authorizationRef,r.authorizationRef));if(u&&u.supersededAt>=r.revokedAt)return false}
  const replaced=new Map(p.supersessions.filter((e:RecordValue)=>e.replacementRef).map((e:RecordValue)=>[e.authorizationRef.authorizationId,e.replacementRef]));
  for(const [k,v] of replaced){if(by.get((v as RecordValue).authorizationId)!==(v as RecordValue).grantDigest||k===(v as RecordValue).authorizationId)return false;
   const event=p.supersessions.find((e:RecordValue)=>e.authorizationRef.authorizationId===k);
   if(!prev?.payload.supersessions.some((e:RecordValue)=>equal(e,event))&&prev?.payload.grants.some((e:RecordValue)=>e.record.authorizationId===(v as RecordValue).authorizationId))return false;
   const visited=new Set([k]);let n=(v as RecordValue).authorizationId;while(replaced.has(n)){if(visited.has(n))return false;visited.add(n);n=(replaced.get(n) as RecordValue).authorizationId}}
  prev=x;
 }return true;
}
function identities(v:RecordValue,nativeOnly:boolean,dependencyLinked:boolean){
 const g=v.operationScope.gate;
 if(g==="DEPENDENCY_APPROVAL")return !!v.dependencyIdentity&&(!dependencyLinked||!!v.bindingIdentity);
 if(direct.has(g))return !!v.bindingIdentity&&!!v.dependencyIdentity&&v.taskScope.kind==="task";
 return nativeOnly?(!v.bindingIdentity&&!v.dependencyIdentity):!!v.bindingIdentity&&!!v.dependencyIdentity&&v.taskScope.kind==="task";
}
function persisted(trust:AuthorityTrustPort,d:RecordValue,ev:RecordValue):Result{
 try{
  const expected={decision:structuredClone(d),evidence:structuredClone(ev)};
  const ref=structuredClone(d.evidenceRef);
  const receipt=trust.commitAudit(structuredClone(d),structuredClone(ev));
  const read=receipt&&trust.readAudit(structuredClone(receipt));
  if(!receipt||!equal(receipt,ref)||!read||!equal(read,expected)||
    canonicalAuthorityDigest(read.evidence)!==ref.digest||!validateAuthorityRecord("decision",read.decision))return fail("MISSING","AUDIT_UNAVAILABLE");
  return {status:d.status,reasonCode:d.reasonCode,decision:expected.decision,evidence:expected.evidence};
 }catch{return fail("MISSING","AUDIT_UNAVAILABLE")}
}
function early(trust:AuthorityTrustPort|null,r:unknown,status:Status,code:string):Result{
 if(!trust)return fail(status,code);
 try{
  const req=object(r)?r:{},valid=validateAuthorityRecord("request",req);
  // Early rejection has not established the identity, scope or grant through
  // independent trust. A valid shape (or a governance receipt) is not attribution.
  const subjectValue=null,operationValue=null,grantValue=null;
  const claim={subject:subjectValue,operation:operationValue,authorizationRef:grantValue,reasonCodes:[code]};
  const review=trust.review("governance-review-boundary",structuredClone(claim));
  const refs=review?.result==="verified"&&equal(review.claim,claim)&&!validateAgainstSchema(review.ref,wrap(evidenceRef)).length?[review.ref]:[];
  const ids=trust.allocate();
  const ev={schemaVersion:"1",evidenceId:ids.evidenceId,decisionId:ids.decisionId,requestDigest:valid?canonicalAuthorityDigest(req):null,authorizationRef:grantValue,ancestry:[],stateRef:null,evaluatedAt:null,conditionRefs:refs,reasonCodes:[code],fence:null};
  const d={schemaVersion:"1",decisionId:ids.decisionId,authorizationRef:grantValue,subject:subjectValue,operation:operationValue,status,effectivePermissions:emptyPermissions(),reasonCode:code,evaluatedAt:null,evidenceRef:{evidenceId:ids.evidenceId,digest:canonicalAuthorityDigest(ev)}};
  if(ids.evidenceId===ids.decisionId||!validateAuthorityRecord("decision",d))return fail("INVALID","INVALID_TRUST_EVIDENCE");
  return persisted(trust,d,ev);
 }catch{return fail("MISSING","AUDIT_UNAVAILABLE")}
}
const sameArtifactSlot=(a:RecordValue,b:RecordValue)=>a?.source?.repository===b?.source?.repository&&a?.source?.path===b?.source?.path;
function budgetCheck(trust:AuthorityTrustPort,req:RecordValue,chain:RecordValue[],restrictions:RecordValue,review:(kind:string,claim:unknown,missing:string,denied:string)=>boolean,add:(code:string)=>void):BudgetObservation|null{
 const observation=trust.budgetObservation(structuredClone(req),structuredClone(chain),structuredClone(restrictions));
 if(!observation||!Array.isArray(observation.bounds)||validateAgainstSchema(observation.ref,wrap(evidenceRef)).length||validateAgainstSchema(observation.ledgerRef,wrap(versioned)).length){add("BUDGET_EVIDENCE_MISSING");return null}
 const scopes=new Set(["policy",...chain.map(g=>"grant."+g.authorizationId),...(!restrictions.nativeOnly?["declaration","runtime"]:[])]);
 const keys=new Set<string>();
 for(const b of observation.bounds){
  const key=b.scopeId+"\0"+b.counterId;
  if(!scopes.has(b.scopeId)||keys.has(key)||!["resource","attempt"].includes(b.kind)||validateAgainstSchema(b.counterId,wrap(id)).length||validateAgainstSchema(b.unitRef,wrap(versioned)).length||[b.limit,b.consumed,b.reserved,b.requested].some(x=>typeof x!=="string"||! /^(0|[1-9][0-9]{0,19})$/.test(x))){add("INVALID_TRUST_EVIDENCE");return null}
  keys.add(key);if(BigInt(b.consumed)+BigInt(b.reserved)+BigInt(b.requested)>BigInt(b.limit))add("BUDGET_EXHAUSTED");
 }
 for(const scope of scopes)for(const kind of ["resource","attempt"])if(!observation.bounds.some(b=>b.scopeId===scope&&b.kind===kind))add("BUDGET_EVIDENCE_MISSING");
 if(!review("budget-observation",{request:req,chain:chain.map(refOf),restrictions,observation},"BUDGET_EVIDENCE_MISSING","BUDGET_EXHAUSTED"))return null;
 return structuredClone(observation);
}
type BoundaryContext={restrictions?:RecordValue;budget?:BudgetObservation};
export function evaluateCapabilityAuthority(rawRequest:unknown,rawState:unknown,trust:AuthorityTrustPort|null):Result{
 return evaluateAuthority(rawRequest,rawState,trust);
}
function evaluateAuthority(rawRequest:unknown,rawState:unknown,trust:AuthorityTrustPort|null,context?:BoundaryContext):Result{
 try{
 const r=rawRequest instanceof Uint8Array?parseAuthorityRecord(rawRequest):rawRequest;
 const s=rawState instanceof Uint8Array?parseAuthorityRecord(rawState):rawState;
 if(!r)return early(trust,r,"MISSING","GRANT_MISSING");
 if(object(r)&&own(r,"schemaVersion")&&r.schemaVersion!=="1")return early(trust,r,"INVALID","UNSUPPORTED_VERSION");
 if(object(r)&&!own(r,"authorizationRef")){const probe={...r,authorizationRef:{authorizationId:"missing",grantDigest:"0".repeat(64)}};return validateAuthorityRecord("request",probe)?early(trust,r,"MISSING","GRANT_MISSING"):early(trust,r,"INVALID","MALFORMED_RECORD")}
 if(!validateAuthorityRecord("request",r))return early(trust,r,"INVALID","MALFORMED_RECORD");
 if(!s)return early(trust,r,"MISSING","STATE_UNAVAILABLE");if(!validateAuthorityRecord("state",s))return early(trust,r,"INVALID","INVALID_STATE");
 if(!trust)return fail("MISSING","TRUST_EVIDENCE_MISSING");
 const req=structuredClone(r) as RecordValue,snapshot=structuredClone(s) as RecordValue,findings=new Set<string>(),refs:RecordValue[]=[],chain:RecordValue[]=[];
 const add=(x:string)=>{findings.add(x)};
 const remember=(ref:RecordValue)=>{if(!validateAgainstSchema(ref,wrap(evidenceRef)).length&&!refs.some(x=>equal(x,ref)))refs.push(ref);else if(!refs.some(x=>equal(x,ref)))add("INVALID_TRUST_EVIDENCE")};
 const review=(kind:string,claim:unknown,missing:string,denied:string)=>{
  const v=trust.review(kind,structuredClone(claim));if(!v||v.result==="unresolved"){add(missing);return false}
  if(!equal(v.claim,claim)||!["verified","denied"].includes(v.result)){add("INVALID_TRUST_EVIDENCE");return false}
  if(validateAgainstSchema(v.ref,wrap(evidenceRef)).length){add("INVALID_TRUST_EVIDENCE");return false}
  remember(v.ref);if(v.result!=="verified"){add(denied);return false}return true
 };
 const hd=trust.head();if(!hd)return early(trust,req,"MISSING","STATE_UNAVAILABLE");
 if(!equal(hd.stateRef,sr(snapshot))||!historyValid(hd.history,snapshot))return early(trust,req,"INVALID","INVALID_STATE");
 remember(hd.ref);if(!hd.clock||!hd.previousClock)return early(trust,req,"MISSING","TIME_UNAVAILABLE");if(!goodTime(hd.clock)||!goodTime(hd.previousClock)||hd.clock<hd.previousClock)return early(trust,req,"INVALID","INVALID_TIME");
 if(!review("state-history",{stateRef:hd.stateRef,history:hd.history},"TRUST_EVIDENCE_MISSING","INVALID_STATE"))return findings.has("INVALID_STATE")||findings.has("INVALID_TRUST_EVIDENCE")?early(trust,req,"INVALID","INVALID_STATE"):early(trust,req,"MISSING","TRUST_EVIDENCE_MISSING");
 const now=hd.clock,p=snapshot.payload;
 let predecessor:RecordValue|null=null;
 for(const state of hd.history){
  const prior=predecessor?.payload;
  const added=state.payload.grants.filter((e:RecordValue)=>!prior?.grants.some((x:RecordValue)=>equal(x,e)));
  const terminal=[...state.payload.revocations,...state.payload.supersessions].filter((e:RecordValue)=>![...(prior?.revocations??[]),...(prior?.supersessions??[])].some(x=>equal(x,e)));
  if(!review("state-transition",{previous:predecessor?sr(predecessor):null,current:sr(state),added,terminal,policyRef:state.payload.policyRef},"TRUST_EVIDENCE_MISSING","INVALID_STATE"))return early(trust,req,findings.has("INVALID_STATE")?"INVALID":"MISSING",findings.has("INVALID_STATE")?"INVALID_STATE":"TRUST_EVIDENCE_MISSING");
  for(const e of added)review("issuance-transition",{stateRef:sr(state),entry:e},"TRUST_EVIDENCE_MISSING","INVALID_STATE");
  for(const e of terminal)review("terminal-transition",{stateRef:sr(state),event:e},"TRUST_EVIDENCE_MISSING","INVALID_STATE");
  predecessor=state;
 }
 const entries=new Map<string,RecordValue>(p.grants.map((e:RecordValue)=>[e.record.authorizationId,e]));
 let next=req.authorizationRef;const visited=new Set<string>(),subjects=new Set<string>();
 while(next){
  if(visited.has(next.authorizationId)||chain.length===17){add("INVALID_ANCESTRY");break} visited.add(next.authorizationId);
  const e=entries.get(next.authorizationId);if(!e){add(chain.length?"INVALID_ANCESTRY":"GRANT_MISSING");break}
  if(e.grantDigest!==next.grantDigest){add("CONFLICTING_IDENTITY");break}
  const g=e.record;chain.push(g);if(subjects.has(g.authorizedSubject.principalId))add("INVALID_ANCESTRY");subjects.add(g.authorizedSubject.principalId);
  if(equal(g.authorizedBy,g.authorizedSubject)||g.authorizedBy.principalId===g.authorizedSubject.principalId)add("SELF_APPROVAL");
  if(g.authoritySource==="human"&&g.authorizedBy.kind!=="human"||g.authoritySource==="policy"&&g.authorizedBy.kind!=="policy-service")add("UNVERIFIED_ISSUER");
  review("issuer",{grantRef:next,principal:g.authorizedBy,approvalEvidenceRef:g.approvalEvidenceRef},"TRUST_EVIDENCE_MISSING","UNVERIFIED_ISSUER");
  review("subject",{grantRef:next,principal:g.authorizedSubject},"TRUST_EVIDENCE_MISSING","UNVERIFIED_SUBJECT");
  review("origin",{grantRef:next,record:g},"TRUST_EVIDENCE_MISSING","INVALID_TRUST_EVIDENCE");
  if(g.issuedAt>g.validFrom||g.validFrom>=g.expiresAt)add("INVALID_TIME");
  else if(now>=g.expiresAt)add(chain.length===1?"GRANT_EXPIRED":"ANCESTOR_EXPIRED");else if(now<g.validFrom)add("NOT_YET_VALID");
  for(const term of p.revocations.filter((x:RecordValue)=>equal(x.authorizationRef,next))){if(review("revocation",term,"TRUST_EVIDENCE_MISSING","INVALID_TRUST_EVIDENCE")&&term.revokedAt<=now)add(chain.length===1?"GRANT_REVOKED":"ANCESTOR_REVOKED")}
  for(const term of p.supersessions.filter((x:RecordValue)=>equal(x.authorizationRef,next))){if(review("supersession",term,"TRUST_EVIDENCE_MISSING","INVALID_TRUST_EVIDENCE")&&term.supersededAt<=now)add(chain.length===1?"GRANT_SUPERSEDED":"ANCESTOR_SUPERSEDED")}
  if(!subset(g.operationScope.targetRefs,g.artifactIdentity))add("RESOURCE_SCOPE_DENIED");
  if(g.delegationPolicy.allowed?(g.delegationPolicy.remainingDepth==="0"||!g.delegationPolicy.allowedSubjects.length):(g.delegationPolicy.remainingDepth!=="0"||g.delegationPolicy.allowedSubjects.length))add("DELEGATION_DENIED");
  next=g.parentAuthorizationRef;
 }
 const leaf=chain[0];
 let verifiedSubject:RecordValue|null=null;
 if(!subset(req.operationScope.targetRefs,req.artifactIdentity))add("RESOURCE_SCOPE_DENIED");
 if(leaf){
 if(!equal(req.subject,leaf.authorizedSubject))add("SUBJECT_SCOPE_DENIED");
 if(review("request-subject",{request:req,principal:req.subject},"TRUST_EVIDENCE_MISSING","UNVERIFIED_SUBJECT"))verifiedSubject=req.subject;
 if(req.operationScope.gate!==leaf.operationScope.gate)add("WRONG_GATE");
 if(req.operationScope.actionId!==leaf.operationScope.actionId||!equal(req.projectScope,leaf.projectScope))add("OPERATION_SCOPE_DENIED");
 if(!equal(req.taskScope,leaf.taskScope))add(req.taskScope.kind===leaf.taskScope.kind&&req.taskScope.taskId===leaf.taskScope.taskId?"STALE_TASK":"OPERATION_SCOPE_DENIED");
 if(!equal(req.bindingIdentity,leaf.bindingIdentity))add(req.bindingIdentity?.bindingId===leaf.bindingIdentity?.bindingId?"STALE_BINDING":"OPERATION_SCOPE_DENIED");
 if(!equal(req.dependencyIdentity,leaf.dependencyIdentity))add(req.dependencyIdentity&&leaf.dependencyIdentity&&sameArtifactSlot(req.dependencyIdentity.primary,leaf.dependencyIdentity.primary)?"STALE_DEPENDENCY":"RESOURCE_SCOPE_DENIED");
 if(!equal(req.policyRef,leaf.policyRef)||!equal(req.policyRef,p.policyRef))add("STALE_POLICY");
 for(const a of req.artifactIdentity)if(!leaf.artifactIdentity.some((b:RecordValue)=>equal(a,b)))add(leaf.artifactIdentity.some((b:RecordValue)=>sameArtifactSlot(a,b))?"STALE_ARTIFACT":"RESOURCE_SCOPE_DENIED");
 if(!subset(req.operationScope.targetRefs,leaf.operationScope.targetRefs))add("RESOURCE_SCOPE_DENIED");
 }
 const restrictions=trust.restrictions(structuredClone(req),structuredClone(chain));
 if(!restrictions)add("SCOPE_EVIDENCE_MISSING");else {
 remember(restrictions.ref);
 review("applicability",{request:req,restrictions},"SCOPE_EVIDENCE_MISSING","MANDATORY_RESTRICTION");
 if(typeof restrictions.dependencyLinked!=="boolean"||!identities(req,restrictions.nativeOnly,restrictions.dependencyLinked)||chain.some(g=>!identities(g,restrictions.nativeOnly,restrictions.dependencyLinked)))add("MALFORMED_RECORD");
 if(req.taskScope.kind==="project"&&(!restrictions.nativeOnly||direct.has(req.operationScope.gate)||effects.has(req.operationScope.gate)))add("OPERATION_SCOPE_DENIED");
 if(!goodTime(restrictions.deadline))add("INVALID_TIME");else if(restrictions.deadline<=now)add("MANDATORY_RESTRICTION");
 }
 if((effects.has(req.operationScope.gate)||(!restrictions?.nativeOnly&&["RESULT_VALIDATION","INTEGRATION_AUTHORIZATION","HUMAN_ACCEPTANCE"].includes(req.operationScope.gate)))&&!req.attemptRef)add("ATTEMPT_EVIDENCE_MISSING");
 if(req.attemptRef)review("attempt",{request:req,attemptRef:req.attemptRef},"ATTEMPT_EVIDENCE_MISSING","INVALID_TRUST_EVIDENCE");
 for(const g of chain){if((effects.has(g.operationScope.gate)||(!restrictions?.nativeOnly&&["RESULT_VALIDATION","INTEGRATION_AUTHORIZATION","HUMAN_ACCEPTANCE"].includes(g.operationScope.gate)))&&["runtimeRef","budgets","retry","cancellation"].some(k=>!g.constraints[k]))add("MALFORMED_RECORD");
 review("budget",{request:req,grantRef:refOf(g),constraints:g.constraints},"BUDGET_EVIDENCE_MISSING","BUDGET_EXHAUSTED");
 review("human-gate",{request:req,grantRef:refOf(g)},"TRUST_EVIDENCE_MISSING","HUMAN_APPROVAL_REQUIRED")}
 const atomIdentity=new Map<string,RecordValue>(),scopeIdentity=new Map<string,RecordValue>();
 const registerAtom=(c:string,a:RecordValue)=>{
  if(validateAgainstSchema(a,wrap(atomRef)).length){add("INVALID_TRUST_EVIDENCE");return}
  const key=c+"\0"+a.atomId,previous=atomIdentity.get(key);
  if(previous&&!equal(previous,a))add("CONFLICTING_IDENTITY");else atomIdentity.set(key,a);
 };
 const normalized=(perms:RecordValue)=>{
  const out=emptyPermissions();
  for(const c of AUTHORITY_CATEGORIES)for(const entry of perms[c]??[]){
   const scopeKey=c+"\0"+entry.scopeId,priorScope=scopeIdentity.get(scopeKey);
   if(priorScope&&!equal(priorScope,entry))add("CONFLICTING_IDENTITY");else scopeIdentity.set(scopeKey,entry);
   const resolved=trust.normalize(c,structuredClone(entry));
   if(!resolved){add("SCOPE_EVIDENCE_MISSING");continue}
   remember(resolved.ref);
   const d=resolved.definition;
   if(!validateAuthorityRecord("scopeDefinition",d)||d.category!==c||d.scopeId!==entry.scopeId){add("CONFLICTING_IDENTITY");continue}
   review("scope-definition",{category:c,entry,definition:d},"SCOPE_EVIDENCE_MISSING","INVALID_TRUST_EVIDENCE");
   for(const a of d.atoms){
    registerAtom(c,a);
    if(!Array.isArray(resolved.atoms)||new Set(resolved.atoms.map(x=>x.atomId)).size!==resolved.atoms.length){add("CONFLICTING_IDENTITY");continue}
    const atom=resolved.atoms.find(x=>x.atomId===a.atomId);
    if(!atom||!validateAuthorityRecord("atomDefinition",atom)||atom.category!==c){add("SCOPE_EVIDENCE_MISSING");continue}
    review("atom-definition",{category:c,atomRef:a,definition:atom},"SCOPE_EVIDENCE_MISSING","INVALID_TRUST_EVIDENCE");
    const exists=out[c].find(x=>x.atomId===a.atomId);
    if(exists&&!equal(exists,a))add("CONFLICTING_IDENTITY");else if(!exists)out[c].push(a);
   }
  }return out;
 };
 const wanted=normalized(req.permissions),allowed=chain.map(g=>normalized(g.permissions));
 for(let i=0;i+1<chain.length;i++){
  const child=chain[i],parent=chain[i+1];
  if(!equal(child.authorizedBy,parent.authorizedSubject)||!parent.delegationPolicy.allowed||!parent.delegationPolicy.allowedSubjects.some((x:unknown)=>equal(x,child.authorizedSubject))||Number(child.delegationPolicy.remainingDepth)>=Number(parent.delegationPolicy.remainingDepth)||!subset(child.delegationPolicy.allowedSubjects,parent.delegationPolicy.allowedSubjects))add("DELEGATION_DENIED");
  if(["projectScope","taskScope","bindingIdentity","dependencyIdentity","policyRef"].some(k=>!equal(child[k],parent[k]))||child.operationScope.gate!==parent.operationScope.gate||child.operationScope.actionId!==parent.operationScope.actionId||!subset(child.artifactIdentity,parent.artifactIdentity)||!subset(child.operationScope.targetRefs,parent.operationScope.targetRefs)||child.issuedAt<parent.validFrom||child.issuedAt>=parent.expiresAt||child.validFrom<parent.validFrom||child.expiresAt>parent.expiresAt)add("DELEGATION_DENIED");
  if(!allowed[i+1].delegation.length||AUTHORITY_CATEGORIES.some(c=>!subset(allowed[i][c],allowed[i+1][c])))add("DELEGATION_DENIED");
  review("derivation",{child:refOf(child),parent:refOf(parent),constraints:child.constraints,parentConstraints:parent.constraints},"TRUST_EVIDENCE_MISSING","DELEGATION_DENIED");
 }
 if(restrictions){
 const names=new Set(restrictions.layers.map(x=>x.kind));
 const permittedLayers=["host","protected-repository","project","task","workflow","declaration","mode","runtime"];
 if([...names].some(k=>!permittedLayers.includes(k)))add("INVALID_TRUST_EVIDENCE");
 if(names.size!==restrictions.layers.length||!["advisory","read-only","mutating","delegating","native"].includes(restrictions.mode))add("INVALID_TRUST_EVIDENCE");
 if((restrictions.mode==="native")!==restrictions.nativeOnly)add("INVALID_TRUST_EVIDENCE");
 for(const k of ["host","protected-repository","project","task","workflow"])if(!names.has(k))add("SCOPE_EVIDENCE_MISSING");
 if(!restrictions.nativeOnly)for(const k of ["declaration","mode","runtime"])if(!names.has(k))add("SCOPE_EVIDENCE_MISSING");
 const mode=restrictions.mode,max=mode==="advisory"?["context"]:mode==="read-only"?["context","filesystemRead"]:mode==="mutating"?AUTHORITY_CATEGORIES.filter(c=>c!=="delegation"):AUTHORITY_CATEGORIES;
 for(const c of AUTHORITY_CATEGORIES){
 if(wanted[c].length&&!max.includes(c))add("PERMISSION_DENIED");
 if(allowed.some(x=>!subset(wanted[c],x[c])))add("PERMISSION_DENIED");
 for(const layer of restrictions.layers){remember(layer.ref);
 if(c===AUTHORITY_CATEGORIES[0]){
 if(!object(layer.allowed)||!object(layer.prohibited)||Object.keys(layer.allowed).some(k=>!AUTHORITY_CATEGORIES.includes(k as any))||Object.keys(layer.prohibited).some(k=>!AUTHORITY_CATEGORIES.includes(k as any)))add("INVALID_TRUST_EVIDENCE");
 review("restriction-layer",{request:req,layer},"SCOPE_EVIDENCE_MISSING","MANDATORY_RESTRICTION");
 }
 if(!Array.isArray(layer.allowed[c])||!Array.isArray(layer.prohibited[c]))add("SCOPE_EVIDENCE_MISSING");
 else {
 for(const atoms of [layer.allowed[c],layer.prohibited[c]]){
 if(new Set(atoms.map(a=>a.atomId)).size!==atoms.length)add("CONFLICTING_IDENTITY");
 for(const a of atoms)registerAtom(c,a);
 }
 if(!subset(wanted[c],layer.allowed[c])||wanted[c].some(a=>layer.prohibited[c].some(b=>equal(a,b))))add("MANDATORY_RESTRICTION");

 }}
 }
 if(chain.length>1&&(!max.includes("delegation")||allowed.slice(1).some(x=>!x.delegation.some(a=>restrictions.layers.every(layer=>Array.isArray(layer.allowed.delegation)&&Array.isArray(layer.prohibited.delegation)&&layer.allowed.delegation.some(b=>equal(a,b))&&!layer.prohibited.delegation.some(b=>equal(a,b)))))))add("DELEGATION_DENIED");
 if(effects.has(req.operationScope.gate)&&!AUTHORITY_CATEGORIES.some(c=>wanted[c].length))add("PERMISSION_DENIED");
 }
 const verifiedBudget=restrictions?budgetCheck(trust,req,chain,restrictions,review,add):null;
 if(verifiedBudget)remember(verifiedBudget.ref);
 const verifiedOperation=review("operation-scope",{request:req,chain:chain.map(refOf)},"SCOPE_EVIDENCE_MISSING","RESOURCE_SCOPE_DENIED")?req.operationScope:null;
 if(req.attemptRef||effects.has(req.operationScope.gate))review("effect-state",{request:req,attemptRef:req.attemptRef??null},"ATTEMPT_EVIDENCE_MISSING","UNRESOLVED_EFFECT");
 if(!leaf&&findings.size===0)add("GRANT_MISSING");
 if(findings.size)review("governance-review-boundary",{request:req,reasonCodes:[...findings].sort(reasonCompare)},"TRUST_EVIDENCE_MISSING","MANDATORY_RESTRICTION");
 const rank=(code:string)=>statuses.findIndex(k=>(AUTHORITY_REASONS[k as Status] as readonly string[]).includes(code));
 const reasons=(findings.size?[...findings]:["EXACT_SCOPE_AUTHORIZED"]).sort((a,b)=>rank(a)-rank(b)||compare(a,b));
 const status=statuses[rank(reasons[0])] as Status,ids=trust.allocate(),selected=leaf?refOf(leaf):null;
 const validUntil=restrictions?[restrictions.deadline,...chain.map(g=>g.expiresAt)].sort(compare)[0]:now;
 const fenceValue=status==="AUTHORIZED"?{authorityStateId:p.authorityStateId,authorityRevision:p.revision,authorityStateDigest:snapshot.stateDigest,authorizationRef:selected,decisionId:ids.decisionId,requestDigest:canonicalAuthorityDigest(req),validUntil}:null;
 const ev={schemaVersion:"1",evidenceId:ids.evidenceId,decisionId:ids.decisionId,requestDigest:canonicalAuthorityDigest(req),authorizationRef:selected,ancestry:chain.map(refOf),stateRef:sr(snapshot),evaluatedAt:now,conditionRefs:refs,reasonCodes:reasons,fence:fenceValue};
 const d={schemaVersion:"1",decisionId:ids.decisionId,authorizationRef:selected,subject:verifiedSubject,operation:verifiedOperation,status,effectivePermissions:status==="AUTHORIZED"?wanted:emptyPermissions(),reasonCode:reasons[0],evaluatedAt:now,evidenceRef:{evidenceId:ids.evidenceId,digest:canonicalAuthorityDigest(ev)}};
 if(ids.evidenceId===ids.decisionId||!validateAuthorityRecord("evidence",ev)||!validateAuthorityRecord("decision",d))return fail("INVALID","INVALID_TRUST_EVIDENCE");
 const recorded=persisted(trust,d,ev);
 if(context&&recorded.status==="AUTHORIZED"&&restrictions&&verifiedBudget){
 context.restrictions=structuredClone(restrictions);context.budget=structuredClone(verifiedBudget);
 }
 return recorded;
 }catch{return early(trust,rawRequest,"INVALID","MALFORMED_RECORD")}
}
/** No effect is executed. A trusted boundary must independently provide atomic compare-and-fence. */
/** allowed denotes successful protected synthetic bookkeeping, never portable permission.
 * The host-provided boundary is required to compare current authority, restriction, clock
 * and cumulative budget state atomically with the bookkeeping/reservation itself. */
export function revalidateAuthorityFence(result:Result|null,rawRequest:unknown,trust:AuthorityTrustPort|null):{allowed:boolean;reasonCode:string;receipt?:BoundaryReceipt}{
 const denied={allowed:false,reasonCode:"STALE_FENCE"};
 try{
 if(!result?.decision||!result.evidence||!trust||result.status!=="AUTHORIZED")return denied;
 const d=result.decision,e=result.evidence,f=e.fence;
 if(!f||f.requestDigest!==e.requestDigest||!equal(f.authorizationRef,e.authorizationRef)||!validateAuthorityRecord("decision",d)||!validateAuthorityRecord("evidence",e)||d.status!=="AUTHORIZED"||d.reasonCode!=="EXACT_SCOPE_AUTHORIZED"||!equal(d.authorizationRef,f.authorizationRef)||d.decisionId!==f.decisionId||d.decisionId!==e.decisionId||d.evidenceRef.digest!==canonicalAuthorityDigest(e)||d.evidenceRef.evidenceId!==e.evidenceId||!equal(trust.readAudit(d.evidenceRef),{decision:d,evidence:e}))return denied;
 const req=rawRequest instanceof Uint8Array?parseAuthorityRecord(rawRequest):rawRequest;
 if(!validateAuthorityRecord("request",req)||canonicalAuthorityDigest(req)!==f.requestDigest||!equal((req as RecordValue).authorizationRef,f.authorizationRef)||!equal(d.subject,(req as RecordValue).subject)||!equal(d.operation,(req as RecordValue).operationScope)||d.evaluatedAt!==e.evaluatedAt||e.reasonCodes[0]!==d.reasonCode)return denied;
 const head=trust.head();if(!head||head.clock>=f.validUntil||head.clock<e.evaluatedAt||!goodTime(head.clock)||!equal(head.stateRef,{authorityStateId:f.authorityStateId,revision:f.authorityRevision,stateDigest:f.authorityStateDigest}))return denied;
 const context:BoundaryContext={};
 const fresh=evaluateAuthority(req,head.history.at(-1),trust,context);
 if(fresh.status!=="AUTHORIZED"||!fresh.decision||!fresh.evidence?.fence||!equal(fresh.decision.effectivePermissions,d.effectivePermissions))return denied;
 const ff=fresh.evidence.fence;
 if(ff.authorityStateId!==f.authorityStateId||ff.authorityRevision!==f.authorityRevision||ff.authorityStateDigest!==f.authorityStateDigest||ff.requestDigest!==f.requestDigest||ff.validUntil<=head.clock)return denied;
 const restrictions=context.restrictions,obs=context.budget;
 if(!restrictions||!obs||!goodTime(restrictions.deadline)||restrictions.deadline<=head.clock)return denied;
 // Use the exact verified snapshot from fresh evaluation; do not replace it with a
 // second, unevaluated restriction read. The trusted commit checks current snapshot.
 const claim:BoundaryClaim={fence:structuredClone(f),freshFence:structuredClone(ff),request:structuredClone(req as RecordValue),
 decisionRef:structuredClone(d.evidenceRef),freshDecisionRef:structuredClone(fresh.decision.evidenceRef),
 effectivePermissions:structuredClone(fresh.decision.effectivePermissions),restrictions:structuredClone(restrictions),
 validUntil:[f.validUntil,ff.validUntil,restrictions.deadline].sort(compare)[0],budget:obs};
 const receipt=trust.commitBoundary(structuredClone(claim));
 if(!receipt||receipt.result!=="committed"||!equal(receipt.claim,claim)||validateAgainstSchema(receipt.ref,wrap(evidenceRef)).length)return denied;
 return {allowed:true,reasonCode:"EXACT_SCOPE_AUTHORIZED",receipt:structuredClone(receipt)};
 }catch{return denied}
}
