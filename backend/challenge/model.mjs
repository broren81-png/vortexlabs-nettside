export const FIELDS={idea:[20,1500],problem:[10,1200],audience:[5,800],improvement:[10,1200],alternatives:[10,1200]};
export const FREQUENCIES=['daily','weekly','monthly','occasionally'];
export function questionnaire(value) {
 if(!value || typeof value!=='object' || Array.isArray(value)) throw new Error('invalid');
 const answers={};
 for(const [key,[min,max]] of Object.entries(FIELDS)) {
  if(typeof value[key]!=='string') throw new Error('invalid');
  const text=value[key].trim();if(text.length<min || text.length>max || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(text)) throw new Error('invalid');answers[key]=text;
 }
 if(!FREQUENCIES.includes(value.frequency)) throw new Error('invalid');answers.frequency=value.frequency;
 return answers;
}
export function decodeIdea(text) {
 try {const value=JSON.parse(text);if(value.version===2) {const answers=questionnaire(value.answers);return {idea:answers.idea,answers};}} catch { /* old encrypted entries remain readable */ }
 return {idea:text,answers:null};
}
const plain=(s,min,max)=>typeof s==='string' && s.trim().length>=min && s.length<=max && !/[<>\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(s);
export function draftCampaign(template,input) {
 if(!/^[a-z0-9-]{3,80}$/.test(input.id || '') || !plain(input.name,3,100) || !Number.isInteger(input.target) || input.target<1 || input.target>10000 || !Number.isFinite(Date.parse(input.closesAt)) || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?(?:Z|[+-]\d\d:\d\d)$/.test(input.closesAt)) throw new Error('invalid');
 return {...template,id:input.id,name:input.name.trim(),target:input.target,closesAt:new Date(input.closesAt).toISOString(),launchApproved:false,allowedCountries:[],rulesVersion:'draft-'+input.id,privacyVersion:'draft-'+input.id,marketingVersion:'draft-'+input.id,conceptsVersion:'draft-'+input.id,copyReviewed:false,
  brandMessage:`${input.target} ideas. One lucky winner. Unlimited possibilities.`,paths:{nb:`/challenges/${input.id}`,en:`/en/challenges/${input.id}`,de:`/de/challenges/${input.id}`}};
}
export function reviewedCopy(value) {
 if(!value || typeof value!=='object' || Array.isArray(value) || JSON.stringify(value).length>48000) throw new Error('invalid');
 for(const l of ['nb','en','de']) {
  const copy=value[l];if(!copy || typeof copy!=='object') throw new Error('invalid');
  for(const k of ['title','lead','cutoff','scope','costs','adult']) if(!plain(copy[k],3,4000)) throw new Error('invalid');
  for(const k of ['ruleParagraphs','privacyParagraphs']) if(!Array.isArray(copy[k]) || copy[k].length<1 || copy[k].length>20 || copy[k].some(s=>!plain(s,3,4000))) throw new Error('invalid');
  // Only reviewed plain-text copy, never executable markup or config overrides.
  for(const [k,v] of Object.entries(copy)) if(!['title','lead','cutoff','scope','costs','adult','ruleParagraphs','privacyParagraphs'].includes(k)) throw new Error('invalid');
 }
 return value;
}
