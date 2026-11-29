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
   if(!token) {await this.signOut();throw new Error('Innlogging mislyktes.');}
   const factors=(result.user?.factors || []).filter(f=>f.factor_type==='totp' && f.status==='verified');
   let enrollment=null;
   if(factors.length) factor=factors[0].id;
   else {
    // First sign-in: enroll a TOTP factor. It only becomes usable after a correct code (AAL2).
    const enrolled=await call('/factors',{factor_type:'totp',friendly_name:`Vortex Challenge ${Date.now()}`});
    if(!enrolled.id || !enrolled.totp?.qr_code) {await this.signOut();throw new Error('Kunne ikke starte oppsett av tofaktor.');}
    factor=enrolled.id;
    // Supabase returns a raw SVG after "data:image/svg+xml;utf-8,"; encode it so <img> can render it.
    const raw=String(enrolled.totp.qr_code),m=raw.match(/^data:image\/svg\+xml;[^,]*,(.*)$/s);
    enrollment={qr:m?'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(m[1].startsWith('%3C')?decodeURIComponent(m[1]):m[1]):raw,secret:enrolled.totp.secret};
   }
   challenge=(await call(`/factors/${factor}/challenge`,{})).id;
   return enrollment;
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
