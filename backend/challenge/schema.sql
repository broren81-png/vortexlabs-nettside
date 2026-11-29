-- REVIEW CANDIDATE ONLY. Run on an isolated test database first. Never auto-apply.
-- No references to, or changes in, existing application tables.
begin;
create schema vortex_challenge_private;
revoke all on schema vortex_challenge_private from public, anon, authenticated;
grant usage on schema vortex_challenge_private to service_role;

create table vortex_challenge_private.campaigns (
 id text primary key,
 config jsonb not null,
 revision integer not null default 0,
 opened boolean not null default false,
 closed_at timestamptz,
 closed_reason text,
 created_at timestamptz not null default clock_timestamp(),
 check ((config->>'target')::integer between 1 and 10000),
 check (jsonb_typeof(config->'allowedCountries') = 'array'),
 check (config ?& array['target','closesAt','allowedCountries','rulesVersion','privacyVersion','marketingVersion','categories','retention']),
 check (not opened or coalesce((config->>'launchApproved')::boolean = true and jsonb_array_length(config->'allowedCountries')>0,false))
);
create table vortex_challenge_private.admins (
 user_id uuid primary key, enabled boolean not null default true
);
create table vortex_challenge_private.entries (
 id uuid primary key default gen_random_uuid(),
 campaign text not null references vortex_challenge_private.campaigns(id),
 email_key text not null check(length(email_key)=64),
 email_cipher text not null,
 idea_cipher text not null,
 token_cipher text not null,
 mail_sent_at timestamptz,
 country text not null,
 locale text not null check(locale in ('nb','en','de')),
 rules_version text not null, privacy_version text not null,
 marketing_version text not null, marketing boolean not null default false,
 marketing_withdrawn_at timestamptz,
 concepts jsonb not null default '{"heart":false,"innovation":false}',
 concepts_version text,
 -- Separate, versioned acceptance of the non-exclusive commercial idea licence (Vortex Innovation).
 license_accepted boolean not null default false, license_version text,
 terms_accepted_at timestamptz,
 created_at timestamptz not null default clock_timestamp(),
 token_hash text not null unique check(length(token_hash)=64),
 token_expires timestamptz not null,
 verified_at timestamptz,
 status text not null default 'pending' check(status in ('pending','approved','rejected','withdrawn')),
 category text,
 moderated_at timestamptz,
 unique(campaign,id),
 unique(campaign,email_key)
);
create index challenge_entries_queue on vortex_challenge_private.entries(campaign,status,verified_at);
create table vortex_challenge_private.rate_limits (
 bucket text primary key, hits integer not null, expires_at timestamptz not null
);
create table vortex_challenge_private.used_tokens (
 hash text primary key, expires_at timestamptz not null
);
create table vortex_challenge_private.audit (
 seq bigint generated always as identity primary key,
 campaign text not null references vortex_challenge_private.campaigns(id),
 actor uuid, action text not null, subject uuid,
 detail jsonb not null default '{}', at timestamptz not null default clock_timestamp(),
 previous_hash text not null, hash text not null, payload text not null
);
create table vortex_challenge_private.draws (
 campaign text primary key references vortex_challenge_private.campaigns(id),
 ids uuid[] not null, snapshot_hash text not null, seed text not null,
 commitment text not null, prepared_by uuid not null, prepared_at timestamptz not null default clock_timestamp(),
 winner uuid, revealed_at timestamptz, revealed_by uuid,
 algorithm text not null default 'sha256-min-v1'
);

-- Assessments are deliberately separate from participant eligibility and draw data.
create table vortex_challenge_private.idea_groups (
 id uuid primary key default gen_random_uuid(), campaign text not null references vortex_challenge_private.campaigns(id),
 label text not null check(length(label) between 3 and 80), unique(campaign,id), unique(campaign,label)
);
create table vortex_challenge_private.assessments (
 campaign text not null, entry_id uuid not null, group_id uuid,
 human_benefit integer check(human_benefit between 0 and 5),
 commercial_potential integer check(commercial_potential between 0 and 5),
 feasibility integer check(feasibility between 0 and 5), notes_cipher text not null default '',
 heart_stage text not null default 'none' check(heart_stage in ('none','consider','contacted','agreed')),
 innovation_stage text not null default 'none' check(innovation_stage in ('none','consider','contacted','agreed')),
 agreement_ref text not null default '', premium_promise boolean not null default false,
 revision integer not null default 1, updated_at timestamptz not null default clock_timestamp(), updated_by uuid not null,
 primary key(campaign,entry_id),
 foreign key(campaign,entry_id) references vortex_challenge_private.entries(campaign,id) on delete cascade,
 foreign key(campaign,group_id) references vortex_challenge_private.idea_groups(campaign,id),
 check((heart_stage <> 'agreed' and innovation_stage <> 'agreed') or length(agreement_ref)>=3),
 check(innovation_stage <> 'agreed' or premium_promise)
);
-- Vortex Innovation: products Vortex Labs develops from licensed ideas. Several
-- similar ideas from different participants can be linked to the same product;
-- each original creator gets an individual premium-access entitlement record.
create table vortex_challenge_private.products (
 id uuid primary key default gen_random_uuid(), campaign text not null references vortex_challenge_private.campaigns(id),
 name text not null check(length(name) between 2 and 100),
 status text not null default 'planned' check(status in ('planned','in_development','offered','discontinued')),
 premium_scope text not null default '' check(length(premium_scope)<=300),
 revision integer not null default 1, updated_at timestamptz not null default clock_timestamp(), updated_by uuid not null,
 unique(campaign,id), unique(campaign,name)
);
create table vortex_challenge_private.commercial_links (
 campaign text not null, entry_id uuid not null, product_id uuid not null,
 basis text not null check(basis in ('license','agreement')),
 premium_entitled boolean not null default true,
 premium_status text not null default 'pending' check(premium_status in ('pending','granted','revoked','ended')),
 premium_ref text not null default '' check(length(premium_ref)<=120),
 revision integer not null default 1, updated_at timestamptz not null default clock_timestamp(), updated_by uuid not null,
 primary key(campaign,entry_id,product_id),
 foreign key(campaign,entry_id) references vortex_challenge_private.entries(campaign,id),
 foreign key(campaign,product_id) references vortex_challenge_private.products(campaign,id),
 check(premium_status <> 'granted' or premium_entitled)
);
alter table vortex_challenge_private.products enable row level security;
alter table vortex_challenge_private.commercial_links enable row level security;
alter table vortex_challenge_private.idea_groups enable row level security;
alter table vortex_challenge_private.assessments enable row level security;

-- RLS denies all browser roles. Backend service role bypass is intentional;
-- no service key or private data is ever delivered to public pages.
alter table vortex_challenge_private.campaigns enable row level security;
alter table vortex_challenge_private.admins enable row level security;
alter table vortex_challenge_private.entries enable row level security;
alter table vortex_challenge_private.rate_limits enable row level security;
alter table vortex_challenge_private.used_tokens enable row level security;
alter table vortex_challenge_private.audit enable row level security;
alter table vortex_challenge_private.draws enable row level security;
grant select, insert, update, delete on all tables in schema vortex_challenge_private to service_role;
grant usage, select on all sequences in schema vortex_challenge_private to service_role;

create function vortex_challenge_private.immutable() returns trigger
language plpgsql set search_path = '' as $$
begin raise exception 'immutable_record'; end $$;
create trigger challenge_audit_immutable before update or delete on vortex_challenge_private.audit
for each row execute function vortex_challenge_private.immutable();

create function vortex_challenge_private.protect_draw() returns trigger
language plpgsql set search_path = '' as $$
begin
 if tg_op='DELETE' then raise exception 'immutable_draw'; end if;
 if old.revealed_at is not null or new.winner is null or new.revealed_at is null or new.revealed_by is null
   or not (new.winner=any(old.ids))
   or (to_jsonb(new)-'winner'-'revealed_at'-'revealed_by') is distinct from (to_jsonb(old)-'winner'-'revealed_at'-'revealed_by')
 then raise exception 'immutable_draw'; end if;
 return new;
end $$;
create trigger challenge_draw_immutable before update or delete on vortex_challenge_private.draws
for each row execute function vortex_challenge_private.protect_draw();

create function vortex_challenge_private.log_event(c text, a uuid, event text, subject_id uuid, d jsonb default '{}')
returns void language plpgsql security invoker set search_path = '' as $$
declare prev text; payload jsonb; stamp timestamptz := clock_timestamp();
begin
 -- Caller holds the campaign row lock: event chain and mutations share one transaction.
 select hash into prev from vortex_challenge_private.audit where campaign=c order by seq desc limit 1;
 prev := coalesce(prev, repeat('0',64));
 payload := jsonb_build_object('campaign',c,'actor',a,'action',event,'subject',subject_id,'detail',d,'at',stamp);
 insert into vortex_challenge_private.audit(campaign,actor,action,subject,detail,at,previous_hash,hash,payload)
 values(c,a,event,subject_id,d,stamp,prev,encode(sha256(convert_to(prev || payload::text,'UTF8')),'hex'),payload::text);
end $$;

-- The only Data API entry point. No SECURITY DEFINER and no anonymous EXECUTE.
create function public.vortex_challenge(p_action text, p jsonb) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare
 c vortex_challenge_private.campaigns; e vortex_challenge_private.entries;
 d vortex_challenge_private.draws; n integer; t timestamptz; deadline timestamptz;
 uid uuid; sid uuid; eid uuid; result jsonb; ids uuid[]; seed text;
 b text; hits integer; cap integer; flag boolean; assessment vortex_challenge_private.assessments;
 prod vortex_challenge_private.products; link vortex_challenge_private.commercial_links;
begin
 if current_user <> 'service_role' then raise exception 'forbidden'; end if;
 if p_action='rate' then
   -- All keys are server-HMACed, include fixed time window and route.
   if length(p->>'bucket')>200 or (p->>'limit')::integer not between 1 and 100 then raise exception 'invalid'; end if;
   insert into vortex_challenge_private.rate_limits(bucket,hits,expires_at)
   values(p->>'bucket',1,clock_timestamp()+interval '25 hours')
   on conflict(bucket) do update set hits=vortex_challenge_private.rate_limits.hits+1
   returning rate_limits.hits into hits;
   return jsonb_build_object('allowed',hits <= (p->>'limit')::integer);
 end if;
 select * into c from vortex_challenge_private.campaigns where id=p->>'campaign' for update;
 if not found then raise exception 'unavailable'; end if;
 t := clock_timestamp(); deadline := (c.config->>'closesAt')::timestamptz;
 cap := (c.config->>'target')::integer;
 select count(*)::int into n from vortex_challenge_private.entries where campaign=c.id and status='approved' and verified_at is not null;
 if c.closed_at is null and t>=deadline then
   update vortex_challenge_private.campaigns set closed_at=deadline,closed_reason='deadline' where id=c.id returning * into c;
   perform vortex_challenge_private.log_event(c.id,null,'closed',null,jsonb_build_object('reason','deadline'));
 end if;
 if p_action='status' then
   return jsonb_build_object('count',n,'target',cap,'closesAt',deadline,'serverTime',t,
     'open',c.opened and c.closed_at is null and n<cap,
     'reason',case when not c.opened then 'not_open' else c.closed_reason end,
     'config',c.config - 'internal');
 end if;
 if p_action='mail_sent' then
   update vortex_challenge_private.entries set mail_sent_at=t where id=(p->>'id')::uuid and campaign=c.id;
   return jsonb_build_object('ok',true);
 end if;
 if p_action='submit' then
   if (c.config->>'formVersion')::int=2 and (p->>'conceptsVersion' is distinct from c.config->>'conceptsVersion'
    or jsonb_typeof(p->'concepts'->'heart') is distinct from 'boolean' or jsonb_typeof(p->'concepts'->'innovation') is distinct from 'boolean') then raise exception 'invalid'; end if;
   if not c.opened or c.closed_at is not null or n>=cap then raise exception 'closed'; end if;
   if not (c.config->'allowedCountries' ? (p->>'country')) or p->>'rulesVersion'<>c.config->>'rulesVersion'
     or p->>'privacyVersion'<>c.config->>'privacyVersion' or p->>'marketingVersion'<>c.config->>'marketingVersion'
     or p->>'adult'<>'true' or p->>'onePerson'<>'true' then raise exception 'invalid'; end if;
   -- Campaigns with a licence version require an explicit, separately versioned answer.
   if c.config ? 'licenseVersion' then
     if p->>'licenseVersion' is distinct from c.config->>'licenseVersion' or jsonb_typeof(p->'licenseAccepted') is distinct from 'boolean'
       or (coalesce(c.config->>'licenseMode','required')='required' and p->>'licenseAccepted'<>'true') then raise exception 'invalid'; end if;
   end if;
   insert into vortex_challenge_private.used_tokens values(p->>'turnstileHash',t+interval '10 minutes') on conflict do nothing;
   if not found then raise exception 'captcha_replay'; end if;
   -- Generic duplicate result never reveals whether an email has entered.
   insert into vortex_challenge_private.entries(campaign,email_key,email_cipher,idea_cipher,token_cipher,country,locale,created_at,
     rules_version,privacy_version,marketing_version,marketing,concepts,concepts_version,license_accepted,license_version,terms_accepted_at,token_hash,token_expires)
   values(c.id,p->>'emailKey',p->>'emailCipher',p->>'ideaCipher',p->>'tokenCipher',p->>'country',p->>'locale',t,
     p->>'rulesVersion',p->>'privacyVersion',p->>'marketingVersion',(p->>'marketing')::boolean,coalesce(p->'concepts','{"heart":false,"innovation":false}'::jsonb),p->>'conceptsVersion',coalesce((p->>'licenseAccepted')::boolean,false),p->>'licenseVersion',t,p->>'tokenHash',
     least(t+interval '48 hours',deadline)) on conflict(campaign,email_key) do nothing returning id into eid;
   if eid is not null then
     perform vortex_challenge_private.log_event(c.id,null,'submitted',eid,jsonb_build_object('rulesVersion',p->>'rulesVersion','privacyVersion',p->>'privacyVersion','marketingVersion',p->>'marketingVersion','marketing',(p->>'marketing')::boolean,'concepts',p->'concepts','conceptsVersion',p->>'conceptsVersion','licenseAccepted',coalesce((p->>'licenseAccepted')::boolean,false),'licenseVersion',p->>'licenseVersion','acceptedAt',t));
   end if;
   return jsonb_build_object('created',eid is not null,'id',eid);
 end if;
 if p_action in ('verify','withdraw','unsubscribe','withdraw_extras') then
   select * into e from vortex_challenge_private.entries where campaign=c.id and token_hash=p->>'tokenHash' for update;
   if not found then return jsonb_build_object('ok',false); end if;
   if p_action='withdraw_extras' then
     update vortex_challenge_private.entries set concepts='{"heart":false,"innovation":false}' where id=e.id;
     update vortex_challenge_private.assessments set human_benefit=null,commercial_potential=null,notes_cipher='',
       heart_stage=case when heart_stage='agreed' then 'agreed' else 'none' end,
       innovation_stage=case when innovation_stage='agreed' then 'agreed' else 'none' end,revision=revision+1,updated_at=t
       where campaign=c.id and entry_id=e.id;
   elsif p_action='unsubscribe' then
     update vortex_challenge_private.entries set marketing=false,marketing_withdrawn_at=t where id=e.id;
   elsif p_action='withdraw' then
     if exists(select 1 from vortex_challenge_private.draws where campaign=c.id) then raise exception 'frozen_contact_controller'; end if;
     update vortex_challenge_private.entries set status='withdrawn',email_cipher='',idea_cipher='',token_cipher='',marketing=false,concepts='{"heart":false,"innovation":false}' where id=e.id;
     delete from vortex_challenge_private.assessments where campaign=c.id and entry_id=e.id;
   else
     if e.verified_at is not null then return jsonb_build_object('ok',true); end if;
     if e.token_expires<=t or c.closed_at is not null or not c.opened or e.status<>'pending' then return jsonb_build_object('ok',false); end if;
     update vortex_challenge_private.entries set verified_at=t,token_cipher='' where id=e.id;
   end if;
   perform vortex_challenge_private.log_event(c.id,null,p_action,e.id);
   return jsonb_build_object('ok',true);
 end if;
 -- Every administration request uses a verified Auth user, a live session, an
 -- allowlist, and AAL2 checked again here. User metadata is never trusted.
 uid := (p->>'actor')::uuid; sid := (p->>'session')::uuid;
 if p->>'aal'<>'aal2' or not exists(select 1 from vortex_challenge_private.admins where user_id=uid and enabled)
   or not exists(select 1 from auth.sessions where id=sid and user_id=uid) then raise exception 'forbidden'; end if;
 if p_action='campaigns' then
   select coalesce(jsonb_agg(jsonb_build_object('id',id,'name',config->>'name','opened',opened,'copyReviewed',config->'copyReviewed') order by created_at),'[]') into result from vortex_challenge_private.campaigns;
   perform vortex_challenge_private.log_event(c.id,uid,'campaigns_read',null);
   return jsonb_build_object('campaigns',result);
 elsif p_action='campaign_config' then
   perform vortex_challenge_private.log_event(c.id,uid,'config_export',null);
   return jsonb_build_object('config',c.config,'revision',c.revision);
 elsif p_action='create_campaign' then
   if not (p->'config'->>'id' ~ '^[a-z0-9-]{3,80}$') or p->'config'->>'launchApproved' is distinct from 'false'
      or jsonb_array_length(p->'config'->'allowedCountries')<>0 then raise exception 'invalid'; end if;
   insert into vortex_challenge_private.campaigns(id,config,opened) values(p->'config'->>'id',p->'config',false) on conflict do nothing;
   if not found then raise exception 'already_exists'; end if;
   perform vortex_challenge_private.log_event(p->'config'->>'id',uid,'draft_created',null,jsonb_build_object('template',c.id,'configHash',encode(sha256(convert_to((p->'config')::text,'UTF8')),'hex')));
   perform vortex_challenge_private.log_event(c.id,uid,'draft_cloned',null,jsonb_build_object('draft',p->'config'->>'id'));
   return jsonb_build_object('id',p->'config'->>'id','opened',false);
 elsif p_action='save_campaign_copy' then
   if c.opened or exists(select 1 from vortex_challenge_private.entries where campaign=c.id) then raise exception 'draft_only'; end if;
   if (p->>'revision')::int is distinct from c.revision then raise exception 'conflict'; end if;
   if not (p->'copy' ?& array['nb','en','de']) then raise exception 'invalid'; end if;
   update vortex_challenge_private.campaigns set config=jsonb_set(jsonb_set(config,'{copy}',p->'copy'),'{copyReviewed}','true'::jsonb),revision=revision+1 where id=c.id;
   perform vortex_challenge_private.log_event(c.id,uid,'draft_copy_saved',null,jsonb_build_object('revision',c.revision+1,'copyHash',encode(sha256(convert_to((p->'copy')::text,'UTF8')),'hex')));
   return jsonb_build_object('ok',true,'revision',c.revision+1);
 elsif p_action='groups' then
   select coalesce(jsonb_agg(jsonb_build_object('id',g.id,'label',g.label,'members',(select count(*) from vortex_challenge_private.assessments a where a.campaign=c.id and a.group_id=g.id)) order by g.label),'[]') into result from vortex_challenge_private.idea_groups g where g.campaign=c.id;
   return jsonb_build_object('groups',result);
 elsif p_action='create_group' then
   if length(trim(p->>'label')) not between 3 and 80 then raise exception 'invalid'; end if;
   insert into vortex_challenge_private.idea_groups(campaign,label) values(c.id,trim(p->>'label')) on conflict(campaign,label) do update set label=excluded.label returning id into eid;
   perform vortex_challenge_private.log_event(c.id,uid,'group_created',eid);
   return jsonb_build_object('id',eid);
 elsif p_action='assess' then
   select * into e from vortex_challenge_private.entries where campaign=c.id and id=(p->>'id')::uuid;
   if not found or e.status in ('withdrawn','rejected') or e.verified_at is null then raise exception 'invalid'; end if;
   if ((p->>'humanBenefit' is not null or p->>'heartStage'<>'none') and e.concepts->>'heart'<>'true')
      or ((p->>'innovationStage'<>'none' or p->>'premiumPromise'='true') and e.concepts->>'innovation'<>'true')
      -- Commercial assessment is allowed under the accepted idea licence or the optional Innovation choice.
      or (p->>'commercialPotential' is not null and e.concepts->>'innovation'<>'true' and not e.license_accepted) then raise exception 'consent_required'; end if;
   if (p->>'heartStage'='agreed' or p->>'innovationStage'='agreed') and length(trim(p->>'agreementRef'))<3 then raise exception 'agreement_required'; end if;
   if p->>'innovationStage'='agreed' and p->>'premiumPromise'<>'true' then raise exception 'agreement_required'; end if;
   if (p->>'heartStage' in ('contacted','agreed') or p->>'innovationStage' in ('contacted','agreed')) and e.status<>'approved' then raise exception 'closed_or_ineligible'; end if;
   select * into assessment from vortex_challenge_private.assessments where campaign=c.id and entry_id=e.id for update;
   if coalesce(assessment.revision,0)<>(p->>'revision')::int then raise exception 'conflict'; end if;
   insert into vortex_challenge_private.assessments(campaign,entry_id,group_id,human_benefit,commercial_potential,feasibility,notes_cipher,heart_stage,innovation_stage,agreement_ref,premium_promise,updated_by)
   values(c.id,e.id,(p->>'groupId')::uuid,(p->>'humanBenefit')::int,(p->>'commercialPotential')::int,(p->>'feasibility')::int,coalesce(p->>'notesCipher',''),p->>'heartStage',p->>'innovationStage',coalesce(p->>'agreementRef',''),(p->>'premiumPromise')::boolean,uid)
   on conflict(campaign,entry_id) do update set group_id=excluded.group_id,human_benefit=excluded.human_benefit,commercial_potential=excluded.commercial_potential,feasibility=excluded.feasibility,notes_cipher=excluded.notes_cipher,heart_stage=excluded.heart_stage,innovation_stage=excluded.innovation_stage,agreement_ref=excluded.agreement_ref,premium_promise=excluded.premium_promise,revision=vortex_challenge_private.assessments.revision+1,updated_at=t,updated_by=uid;
   perform vortex_challenge_private.log_event(c.id,uid,'assess',e.id,jsonb_build_object('revision',coalesce(assessment.revision,0)+1,'groupId',p->>'groupId','humanBenefit',p->'humanBenefit','commercialPotential',p->'commercialPotential','feasibility',p->'feasibility','heartStage',p->>'heartStage','innovationStage',p->>'innovationStage','premiumPromise',p->'premiumPromise'));
   return jsonb_build_object('ok',true,'revision',coalesce(assessment.revision,0)+1);
 elsif p_action='products' then
   select coalesce(jsonb_agg(jsonb_build_object('id',pr.id,'name',pr.name,'status',pr.status,'premiumScope',pr.premium_scope,'revision',pr.revision,
     'creators',(select count(*) from vortex_challenge_private.commercial_links l where l.campaign=c.id and l.product_id=pr.id),
     'premiumGranted',(select count(*) from vortex_challenge_private.commercial_links l where l.campaign=c.id and l.product_id=pr.id and l.premium_status='granted')) order by pr.name),'[]')
     into result from vortex_challenge_private.products pr where pr.campaign=c.id;
   return jsonb_build_object('products',result);
 elsif p_action='save_product' then
   if length(trim(p->>'name')) not between 2 and 100 or p->>'status' not in ('planned','in_development','offered','discontinued') or length(coalesce(p->>'premiumScope',''))>300 then raise exception 'invalid'; end if;
   if p->>'productId' is null then
     insert into vortex_challenge_private.products(campaign,name,status,premium_scope,updated_by) values(c.id,trim(p->>'name'),p->>'status',coalesce(p->>'premiumScope',''),uid)
     on conflict(campaign,name) do nothing returning id into eid;
     if eid is null then raise exception 'already_exists'; end if;
   else
     select * into prod from vortex_challenge_private.products where campaign=c.id and id=(p->>'productId')::uuid for update;
     if not found then raise exception 'invalid'; end if;
     if prod.revision<>(p->>'revision')::int then raise exception 'conflict'; end if;
     update vortex_challenge_private.products set name=trim(p->>'name'),status=p->>'status',premium_scope=coalesce(p->>'premiumScope',''),revision=revision+1,updated_at=t,updated_by=uid where id=prod.id;
     eid := prod.id;
     -- A discontinued product ends every still-active premium entitlement.
     if p->>'status'='discontinued' then
       update vortex_challenge_private.commercial_links set premium_status='ended',revision=revision+1,updated_at=t,updated_by=uid where campaign=c.id and product_id=prod.id and premium_status in ('pending','granted');
     end if;
   end if;
   perform vortex_challenge_private.log_event(c.id,uid,'product_saved',eid,jsonb_build_object('name',trim(p->>'name'),'status',p->>'status'));
   return jsonb_build_object('id',eid);
 elsif p_action='link_product' then
   select * into e from vortex_challenge_private.entries where campaign=c.id and id=(p->>'id')::uuid for update;
   if not found or e.verified_at is null or e.status in ('withdrawn','rejected') then raise exception 'invalid'; end if;
   select * into prod from vortex_challenge_private.products where campaign=c.id and id=(p->>'productId')::uuid;
   if not found then raise exception 'invalid'; end if;
   if p->>'premiumStatus' not in ('pending','granted','revoked','ended') or jsonb_typeof(p->'premiumEntitled') is distinct from 'boolean'
      or length(coalesce(p->>'premiumRef',''))>120 or (p->>'premiumStatus'='granted' and p->>'premiumEntitled'<>'true') then raise exception 'invalid'; end if;
   -- Commercial selection needs the participant's versioned licence or a separately registered agreement.
   select * into assessment from vortex_challenge_private.assessments where campaign=c.id and entry_id=e.id;
   if not e.license_accepted and coalesce(assessment.innovation_stage,'none')<>'agreed' then raise exception 'consent_required'; end if;
   select * into link from vortex_challenge_private.commercial_links where campaign=c.id and entry_id=e.id and product_id=prod.id for update;
   if coalesce(link.revision,0)<>(p->>'revision')::int then raise exception 'conflict'; end if;
   insert into vortex_challenge_private.commercial_links(campaign,entry_id,product_id,basis,premium_entitled,premium_status,premium_ref,updated_by)
   values(c.id,e.id,prod.id,case when e.license_accepted then 'license' else 'agreement' end,(p->>'premiumEntitled')::boolean,p->>'premiumStatus',coalesce(trim(p->>'premiumRef'),''),uid)
   on conflict(campaign,entry_id,product_id) do update set premium_entitled=excluded.premium_entitled,premium_status=excluded.premium_status,premium_ref=excluded.premium_ref,revision=vortex_challenge_private.commercial_links.revision+1,updated_at=t,updated_by=uid;
   perform vortex_challenge_private.log_event(c.id,uid,'product_linked',e.id,jsonb_build_object('productId',prod.id,'premiumEntitled',p->'premiumEntitled','premiumStatus',p->>'premiumStatus','revision',coalesce(link.revision,0)+1));
   return jsonb_build_object('ok',true,'revision',coalesce(link.revision,0)+1);
 elsif p_action='maintenance' then
   delete from vortex_challenge_private.entries where campaign=c.id and verified_at is null and token_expires<t;
   get diagnostics hits = row_count;
   delete from vortex_challenge_private.rate_limits where expires_at<t;
   delete from vortex_challenge_private.used_tokens where expires_at<t;
   perform vortex_challenge_private.log_event(c.id,uid,'maintenance',null,jsonb_build_object('unverifiedDeleted',hits));
   return jsonb_build_object('deleted',hits);
 elsif p_action='pending_mail' then
   select coalesce(jsonb_agg(to_jsonb(x)),'[]') into result from (
    select id,email_cipher as "emailCipher",token_cipher as "tokenCipher",locale from vortex_challenge_private.entries
    where campaign=c.id and mail_sent_at is null and token_expires>t and verified_at is null and status='pending' limit 20
   ) x;
   perform vortex_challenge_private.log_event(c.id,uid,'pending_mail',null);
   return jsonb_build_object('entries',result);
 elsif p_action='list' then
   select coalesce(jsonb_agg(to_jsonb(x)),'[]') into result from (
     select id,country,locale,created_at,verified_at,status,category,moderated_at,marketing,license_accepted,license_version,
      (select count(*) from vortex_challenge_private.commercial_links l where l.campaign=c.id and l.entry_id=ent.id) as product_links
     from vortex_challenge_private.entries ent where campaign=c.id and (p->>'groupId' is null or exists(select 1 from vortex_challenge_private.assessments a where a.campaign=c.id and a.entry_id=ent.id and a.group_id=(p->>'groupId')::uuid)) order by created_at,id limit 50 offset greatest(0,least(10000,coalesce((p->>'offset')::int,0)))
   ) x;
   perform vortex_challenge_private.log_event(c.id,uid,'list',null,jsonb_build_object('offset',p->>'offset'));
   return jsonb_build_object('entries',result,'count',n);
 elsif p_action='detail' then
   select * into e from vortex_challenge_private.entries where id=(p->>'id')::uuid and campaign=c.id;
   if not found then raise exception 'missing'; end if;
   perform vortex_challenge_private.log_event(c.id,uid,'read',e.id);
   return jsonb_build_object('id',e.id,'emailCipher',e.email_cipher,'ideaCipher',e.idea_cipher,'concepts',e.concepts,'assessment',(select to_jsonb(a) from vortex_challenge_private.assessments a where a.campaign=c.id and a.entry_id=e.id),
     'terms',jsonb_build_object('rulesVersion',e.rules_version,'privacyVersion',e.privacy_version,'marketingVersion',e.marketing_version,'marketing',e.marketing,'conceptsVersion',e.concepts_version,'licenseAccepted',e.license_accepted,'licenseVersion',e.license_version,'acceptedAt',coalesce(e.terms_accepted_at,e.created_at)),
     'products',(select coalesce(jsonb_agg(jsonb_build_object('productId',l.product_id,'product',pr.name,'productStatus',pr.status,'basis',l.basis,'premiumEntitled',l.premium_entitled,'premiumStatus',l.premium_status,'premiumRef',l.premium_ref,'revision',l.revision)),'[]') from vortex_challenge_private.commercial_links l join vortex_challenge_private.products pr on pr.campaign=l.campaign and pr.id=l.product_id where l.campaign=c.id and l.entry_id=e.id));
 elsif p_action='moderate' then
   if exists(select 1 from vortex_challenge_private.draws where campaign=c.id) then raise exception 'frozen'; end if;
   select * into e from vortex_challenge_private.entries where id=(p->>'id')::uuid and campaign=c.id for update;
   if not found or e.status='withdrawn' or e.verified_at is null then raise exception 'invalid'; end if;
   if length(trim(p->>'reason')) not between 5 and 300 or not (c.config->'categories' ? (p->>'category'))
      or p->>'decision' not in ('approved','rejected') then raise exception 'invalid'; end if;
   if e.status=p->>'decision' and e.category=p->>'category' then return jsonb_build_object('ok',true); end if;
   if p->>'decision'='approved' and e.status<>'approved' then
     if n>=cap or c.closed_reason='capacity' or not c.opened or e.verified_at>=deadline or e.created_at>=deadline
       or p->>'eligibilityChecked'<>'true' then raise exception 'closed_or_ineligible'; end if;
     n:=n+1;
   end if;
   update vortex_challenge_private.entries set status=p->>'decision',category=p->>'category',moderated_at=t where id=e.id;
   perform vortex_challenge_private.log_event(c.id,uid,'moderate',e.id,jsonb_build_object('from',e.status,'to',p->>'decision','category',p->>'category','reason',p->>'reason','eligibilityChecked',p->>'eligibilityChecked'));
   if n>=cap and c.closed_at is null then
     update vortex_challenge_private.campaigns set closed_at=t,closed_reason='capacity' where id=c.id;
     perform vortex_challenge_private.log_event(c.id,uid,'closed',null,jsonb_build_object('reason','capacity'));
   end if;
   return jsonb_build_object('ok',true);
 elsif p_action='prepare_draw' then
   if c.closed_at is null or not c.opened or n=0 then raise exception 'not_ready'; end if;
   if exists(select 1 from vortex_challenge_private.draws where campaign=c.id) then raise exception 'already_prepared'; end if;
   if n<cap and exists(select 1 from vortex_challenge_private.entries where campaign=c.id and status='pending' and verified_at is not null) then raise exception 'unresolved_entries'; end if;
   if p->>'reviewComplete'<>'true' or length(p->>'seed')<>64 then raise exception 'invalid'; end if;
   -- Any overflow queue is resolved explicitly and audited at the irreversible cutoff.
   update vortex_challenge_private.entries set status='rejected',moderated_at=t where campaign=c.id and status='pending';
   get diagnostics hits = row_count;
   select array_agg(id order by id) into ids from vortex_challenge_private.entries where campaign=c.id and status='approved' and verified_at is not null;
   seed:=p->>'seed';
   insert into vortex_challenge_private.draws(campaign,ids,snapshot_hash,seed,commitment,prepared_by)
   values(c.id,ids,encode(sha256(convert_to(array_to_string(ids,','),'UTF8')),'hex'),seed,encode(sha256(convert_to(seed,'UTF8')),'hex'),uid);
   perform vortex_challenge_private.log_event(c.id,uid,'prepare_draw',null,jsonb_build_object('count',n,'resolvedPending',hits,'commitment',encode(sha256(convert_to(seed,'UTF8')),'hex')));
 elsif p_action='reveal_draw' then
   select * into d from vortex_challenge_private.draws where campaign=c.id for update;
   if not found then raise exception 'not_prepared'; end if;
   if d.revealed_at is not null then raise exception 'already_drawn'; end if;
   select x into eid from unnest(d.ids) x order by encode(sha256(convert_to(d.seed || ':' || x::text,'UTF8')),'hex'),x limit 1;
   update vortex_challenge_private.draws set winner=eid,revealed_at=t,revealed_by=uid where campaign=c.id;
   perform vortex_challenge_private.log_event(c.id,uid,'reveal_draw',eid,jsonb_build_object('algorithm',d.algorithm));
 elsif p_action='audit' then
   select coalesce(jsonb_agg(to_jsonb(x) order by x.seq),'[]') into result from vortex_challenge_private.audit x where campaign=c.id;
   return jsonb_build_object('events',result);
 elsif p_action='draw_record' then null;
 elsif p_action='purge' then
   if not exists(select 1 from vortex_challenge_private.draws where campaign=c.id and revealed_at is not null and revealed_at<t-make_interval(days=>(c.config->'retention'->>'afterDrawDays')::int)) then raise exception 'retention_not_due'; end if;
   -- Creators with a pending or granted premium entitlement keep email and idea:
   -- needed to deliver the access and to document the idea's origin (separate basis).
   update vortex_challenge_private.entries set email_cipher='',idea_cipher='',token_cipher='',marketing=false,
     email_key=encode(sha256(convert_to(gen_random_uuid()::text,'UTF8')),'hex'),
     token_hash=encode(sha256(convert_to(gen_random_uuid()::text,'UTF8')),'hex') where campaign=c.id
     and not exists(select 1 from vortex_challenge_private.commercial_links l where l.campaign=c.id and l.entry_id=entries.id and l.premium_entitled and l.premium_status in ('pending','granted'));
   update vortex_challenge_private.entries set token_cipher='',marketing=false,
     token_hash=encode(sha256(convert_to(gen_random_uuid()::text,'UTF8')),'hex') where campaign=c.id
     and exists(select 1 from vortex_challenge_private.commercial_links l where l.campaign=c.id and l.entry_id=entries.id and l.premium_entitled and l.premium_status in ('pending','granted'));
   delete from vortex_challenge_private.assessments where campaign=c.id;
   delete from vortex_challenge_private.idea_groups where campaign=c.id;
   delete from vortex_challenge_private.rate_limits where expires_at<t;
   delete from vortex_challenge_private.used_tokens where expires_at<t;
   perform vortex_challenge_private.log_event(c.id,uid,'purge',null);
   return jsonb_build_object('ok',true);
 else raise exception 'invalid_action'; end if;
 select * into d from vortex_challenge_private.draws where campaign=c.id;
 return jsonb_build_object('campaign',c.id,'ids',d.ids,'snapshotHash',d.snapshot_hash,'commitment',d.commitment,
  'seed',case when d.revealed_at is not null then d.seed else null end,'winner',d.winner,'preparedAt',d.prepared_at,'revealedAt',d.revealed_at,'algorithm',d.algorithm);
end $$;
revoke all on function public.vortex_challenge(text,jsonb) from public,anon,authenticated;
grant execute on function public.vortex_challenge(text,jsonb) to service_role;
revoke all on all functions in schema vortex_challenge_private from public,anon,authenticated;
grant execute on all functions in schema vortex_challenge_private to service_role;
-- Narrow read is needed for live admin-session revocation checks.
grant usage on schema auth to service_role;
grant select(id,user_id) on auth.sessions to service_role;
commit;
