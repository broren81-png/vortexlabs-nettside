// Supabase returns the TOTP QR code as an SVG data URI (raw, percent-encoded or base64),
// sometimes without an SVG namespace, which <img> refuses to render. Normalize it.
export function qrImage(value) {
 const raw=String(value || '').trim(),m=raw.match(/^data:image\/svg\+xml([^,]*),(.*)$/s);
 if(!m && !raw.startsWith('<')) return raw;
 let svg=!m?raw:m[1].includes(';base64')?atob(m[2]):m[2];
 if(!svg.includes('<')) { try { svg=decodeURIComponent(svg); } catch { return raw; } }
 if(!/<svg[^>]*\sxmlns=/.test(svg)) svg=svg.replace(/<svg\b/,'<svg xmlns="http://www.w3.org/2000/svg"');
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
}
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
    enrollment={qr:qrImage(enrolled.totp.qr_code),secret:enrolled.totp.secret};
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
