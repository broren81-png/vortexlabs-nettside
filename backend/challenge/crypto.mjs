const enc = new TextEncoder();
export const hex = bytes => [...bytes].map(n => n.toString(16).padStart(2,'0')).join('');
export const randomHex = (size=32) => hex(crypto.getRandomValues(new Uint8Array(size)));
export const sha = async text => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(text))));
export const hmac = async (secret,text) => {
 const key=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 return hex(new Uint8Array(await crypto.subtle.sign('HMAC',key,enc.encode(text))));
};
export function normalizeEmail(value) {
 const email=String(value ?? '').trim().toLowerCase();
 if (email.length>254 || !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,63}$/.test(email)) throw new Error('invalid');
 return email;
}
export function identityEmail(email) {
 let [local,host]=normalizeEmail(email).split('@');
 if (host==='googlemail.com') host='gmail.com';
 if (host==='gmail.com') local=local.split('+')[0].replaceAll('.','');
 return `${local}@${host}`;
}
const b64 = bytes => btoa(String.fromCharCode(...bytes));
const un64 = text => Uint8Array.from(atob(text),c=>c.charCodeAt(0));
export async function cipher(secret) {
 const raw=un64(secret);
 if(raw.length!==32) throw new Error('encryption_key');
 const key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);
 return {
  async seal(text, context) {
   const iv=crypto.getRandomValues(new Uint8Array(12));
   const data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(context)},key,enc.encode(text));
   return `v1.${b64(iv)}.${b64(new Uint8Array(data))}`;
  },
  async open(text, context) {
   const [version,iv,data]=text.split('.');
   if(version!=='v1') throw new Error('invalid_cipher');
   return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(iv),additionalData:enc.encode(context)},key,un64(data)));
  }
 };
}
