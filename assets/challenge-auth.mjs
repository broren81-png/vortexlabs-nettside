// Public Auth REST API; no signup, no token storage, no automatic refresh.
export function createAdminAuth(endpoint,publishableKey,fetcher=fetch) {
 const base=endpoint?new URL(endpoint).origin+'/auth/v1':'';
 let token='',factor='',challenge='',generation=0;
 async function call(path,data,bearer=token) {
  const version=generation;
  if(!base || !publishableKey) throw new Error('Administratorinnlogging er ikke konfigurert.');
  const r=await fetcher(base+path,{method:'POST',headers:{apikey:publishableKey,'Content-Type':'application/json',...(bearer?{Authorization:`Bearer ${bearer}`}:{})},body:JSON.stringify(data),signal:AbortSignal.timeout(15000)});
  const result=await r.json().catch(()=>({}));if(version!==generation) throw new Error('Økten er avsluttet.');if(!r.ok) throw new Error('Innlogging mislyktes. Kontroller opplysningene og tofaktorkoden.');return result;
 }
 return {
  async signIn(email,password) {
   generation++;
   const result=await call('/token?grant_type=password',{email,password});token=result.access_token;
   const factors=(result.user?.factors || []).filter(f=>f.factor_type==='totp' && f.status==='verified');
   if(!token || !factors.length) {await this.signOut();throw new Error('En godkjent TOTP-faktor må være satt opp på forhånd.');}
   factor=factors[0].id;challenge=(await call(`/factors/${factor}/challenge`,{})).id;
  },
  async verify(code) {
   if(!/^\d{6}$/.test(code) || !factor || !challenge) throw new Error('Oppgi en gyldig tofaktorkode.');
   const result=await call(`/factors/${factor}/verify`,{challenge_id:challenge,code});token=result.access_token;
   if(!token) throw new Error('Innlogging mislyktes.');return token;
  },
  async signOut() {
   const previous=token;generation++;token='';factor='';challenge='';
   if(previous) await call('/logout?scope=local',{},previous);
  }
 };
}
