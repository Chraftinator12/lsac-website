ALTER TABLE public.rp_company_requests DROP CONSTRAINT rp_company_requests_check, ADD CONSTRAINT rp_company_requests_check CHECK ((company='dynasty8' AND kind IN ('Besichtigung','Immobiliensuche','Verkauf','Vermietung','Karriere')) OR (company='securoserv' AND kind IN ('Objektschutz','Veranstaltungsschutz','Personenschutz','Begleitschutz','Sicherheitsberatung','Karriere')) OR (company='lsac' AND kind IN ('Fahrzeugkauf','Fahrzeugverkauf','Reparatur','Wartung','Fahrzeugberatung','Karriere')));
ALTER TABLE private.psrp_character_roles DROP CONSTRAINT psrp_character_roles_organization_check, ADD CONSTRAINT psrp_character_roles_organization_check CHECK ((organization = ANY (ARRAY['sasp'::text, 'lspd'::text, 'bcso'::text, 'usms'::text, 'da'::text, 'sadoc'::text, 'sadoj'::text, 'sadmv'::text, 'sago'::text, 'supremecourt'::text, 'dynasty8'::text, 'securoserv'::text, 'lsac'::text])));
ALTER TABLE government.credentials DROP CONSTRAINT credentials_agency_check, ADD CONSTRAINT credentials_agency_check CHECK ((agency = ANY (ARRAY['sasp'::text, 'lspd'::text, 'bcso'::text, 'usms'::text, 'supremecourt'::text, 'da'::text, 'sadoc'::text, 'sadoj'::text, 'sadmv'::text, 'sago'::text, 'government'::text, 'immigration'::text, 'dynasty8'::text, 'securoserv'::text, 'lsac'::text])));
ALTER TABLE public.rp_company_files DROP CONSTRAINT rp_company_files_company_check, ADD CONSTRAINT rp_company_files_company_check CHECK ((company = ANY (ARRAY['dynasty8'::text, 'securoserv'::text, 'lsac'::text])));
ALTER TABLE public.rp_company_files DROP CONSTRAINT rp_company_files_check1, ADD CONSTRAINT rp_company_files_check1 CHECK (category <> 'operation' OR company IN ('securoserv','lsac'));
ALTER TABLE public.rp_company_members DROP CONSTRAINT rp_company_members_company_check, ADD CONSTRAINT rp_company_members_company_check CHECK ((company = ANY (ARRAY['dynasty8'::text, 'securoserv'::text, 'lsac'::text])));
ALTER TABLE public.rp_company_requests DROP CONSTRAINT rp_company_requests_company_check, ADD CONSTRAINT rp_company_requests_company_check CHECK ((company = ANY (ARRAY['dynasty8'::text, 'securoserv'::text, 'lsac'::text])));
CREATE OR REPLACE FUNCTION private.psrp_account_admin(org text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select coalesce(private.is_active() and case
 when org='sasp' then exists(select 1 from public.profiles p where p.id=auth.uid() and p.role_key='admin')
 when org='supremecourt' then exists(select 1 from private.court_members m where m.user_id=auth.uid() and m.role='court_admin')
 when org in ('dynasty8','securoserv','lsac') then exists(select 1 from public.rp_company_members m where m.company=org and m.user_id=auth.uid() and m.is_admin)
 else exists(select 1 from agency_network.memberships m where m.agency=org and m.user_id=auth.uid() and m.role='admin' and m.active)
 end,false)
$function$
;
CREATE OR REPLACE FUNCTION private.psrp_make_contract(org text, src uuid, u uuid, c uuid, pos text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare n text; employer text;
begin
 n:=private.psrp_character_name(c,u);
 employer:=case org when 'dynasty8' then 'Dynasty 8 Real Estate Agency' when 'securoserv' then 'SecuroServ Security' when 'lsac' then 'Los Santos Auto Center' when 'sasp' then 'San Andreas State Police' else (select name from agency_network.organizations where code=org) end;
 if employer is null then raise exception 'Unbekannter Arbeitgeber';end if;
 insert into private.psrp_employment_contracts(organization,source_id,applicant_id,character_id,employee_name,employer_name,position,reference)
 values(org,src,u,c,n,employer,left(coalesce(nullif(trim(pos),''),'Mitarbeiter'),180),'AV-'||upper(org)||'-'||upper(replace(src::text,'-','')))
 on conflict(organization,source_id) do nothing;
end $function$
;
CREATE OR REPLACE FUNCTION private.psrp_portal_roles(org text, act text, p jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u uuid:=auth.uid(); c uuid; roleval text; rankval text; divval text; titleval text; enabled boolean; target uuid; result jsonb;
begin
 if u is null or not private.is_active() or org is null or org not in ('sasp','lspd','bcso','usms','da','sadoc','sadoj','sadmv','sago','supremecourt','dynasty8','securoserv','lsac') then raise exception 'Nicht berechtigt' using errcode='42501';end if;
 if act='context' then
 return jsonb_build_object('characters',private.psrp_characters(),'selected_character_id',private.psrp_selected_character(),'admin',private.psrp_account_admin(org),'role',case when org='sasp' then private.psrp_sasp_role() else private.psrp_role_for(org) end);
 end if;
 if not private.psrp_account_admin(org) then raise exception 'Nur Portaladministratoren können RP-Rollen verwalten' using errcode='42501';end if;
 if act='list' then
 return jsonb_build_object('candidates',coalesce((select jsonb_agg(jsonb_build_object('id',i.id,'name',i.identity_data->>'name','account',a.display_name,'user_id',a.id) order by i.identity_data->>'name') from government.immigration i join public.profiles a on a.id=i.owner_id and a.active where i.status='approved'),'[]'::jsonb),
 'assignments',coalesce((select jsonb_agg(jsonb_build_object('character_id',i.id,'name',i.identity_data->>'name','account',a.display_name,'role',r.role,'active',r.active,'rank_key',r.rank_key,'division_key',r.division_key,'job_title',r.job_title) order by i.identity_data->>'name',r.role) from private.psrp_character_roles r join government.immigration i on i.id=r.character_id join public.profiles a on a.id=i.owner_id where r.organization=org),'[]'::jsonb));
 end if;
 if act not in ('assign','revoke') then raise exception 'Unbekannte Aktion';end if;
 c:=nullif(p->>'character_id','')::uuid;roleval:=p->>'role';enabled:=act='assign';
 select i.owner_id into target from government.immigration i join public.profiles a on a.id=i.owner_id and a.active where i.id=c and i.status='approved';
 if target is null then raise exception 'Genehmigten RP-Charakter auswählen';end if;
 if org='sasp' then
 if roleval is null or roleval in ('admin','citizen') or not exists(select 1 from public.roles r where r.key=roleval) then raise exception 'Ungültige RP-Rolle';end if;
 elsif org='supremecourt' then
 if roleval not in ('chief_justice','judge','clerk','prosecutor','defense_attorney') or roleval is null then raise exception 'Ungültige RP-Rolle';end if;
 elsif org in ('dynasty8','securoserv','lsac') then raise exception 'Mitarbeiterrollen werden über angenommene Bewerbungen vergeben';
 elsif roleval not in ('command','supervisor','member','hr','ia','investigations') or roleval is null then raise exception 'Ungültige RP-Rolle';end if;
 rankval:=nullif(p->>'rank_key','');divval:=nullif(p->>'division_key','');titleval:=left(coalesce(p->>'job_title',''),120);
 if rankval is not null then select label into titleval from agency_network.staff_ranks where agency=org and key=rankval;if not found then raise exception 'Ungültiger Dienstgrad';end if;end if;
 if divval is not null and not exists(select 1 from agency_network.staff_divisions where agency=org and key=divval) then raise exception 'Ungültige Division';end if;
 if enabled then
 if org<>'supremecourt' then delete from private.psrp_character_roles where organization=org and character_id=c;end if;
 insert into private.psrp_character_roles(organization,character_id,role,rank_key,division_key,job_title,active,granted_by)
 values(org,c,roleval,rankval,divval,coalesce(titleval,''),true,u)
 on conflict(organization,character_id,role) do update set rank_key=excluded.rank_key,division_key=excluded.division_key,job_title=excluded.job_title,active=true,granted_by=u,granted_at=now();
 else update private.psrp_character_roles set active=false,granted_by=u,granted_at=now() where organization=org and character_id=c and role=roleval;end if;
 return jsonb_build_object('ok',true,'character_id',c,'role',roleval,'active',enabled);
end$function$
;
CREATE OR REPLACE FUNCTION private.rp_company_management(c text, act text, character_id_arg uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u uuid:=auth.uid(); admin boolean; director boolean; current_id uuid; target record; r jsonb;
begin
 if c is null or c not in ('dynasty8','securoserv','lsac') or not private.rp_company_active() then
  raise exception 'Nicht berechtigt' using errcode='42501';
 end if;
 select exists(select 1 from public.rp_company_members m where m.company=c and m.user_id=u and m.is_admin) into admin;
 select exists(select 1 from public.rp_company_members m join government.immigration i on i.id=m.director_immigration_id and i.owner_id=m.user_id and i.status='approved' where m.company=c and m.user_id=u and m.director_immigration_id=private.psrp_selected_character()) into director;
 if act='status' then return jsonb_build_object('admin',admin,'staff',private.rp_company_staff(c),'director',director); end if;
 if not admin then raise exception 'Nur Unternehmensadministratoren können die Geschäftsführung verwalten' using errcode='42501';end if;
 if act='list' then
  return jsonb_build_object(
   'current',(select jsonb_build_object('id',i.id,'name',coalesce(nullif(i.identity_data->>'name',''),concat_ws(' ',i.identity_data->>'first_name',i.identity_data->>'family_name')),'account',p.display_name,'eligible',p.active and i.status='approved') from public.rp_company_members m join government.immigration i on i.id=m.director_immigration_id join public.profiles p on p.id=m.user_id where m.company=c),
   'candidates',coalesce((select jsonb_agg(jsonb_build_object('id',i.id,'name',coalesce(nullif(i.identity_data->>'name',''),concat_ws(' ',i.identity_data->>'first_name',i.identity_data->>'family_name')),'account',p.display_name) order by i.identity_data->>'name',p.display_name) from government.immigration i join public.profiles p on p.id=i.owner_id and p.active where i.status='approved' and coalesce(nullif(btrim(i.identity_data->>'name'),''),nullif(btrim(concat_ws(' ',i.identity_data->>'first_name',i.identity_data->>'family_name')),'')) is not null),'[]'::jsonb)
  );
 end if;
 if act not in ('assign','revoke') then raise exception 'Ungültige Aktion' using errcode='22023';end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('psrp-company-director:'||c,0));
 -- Re-check admin after acquiring the company lock.
 if not exists(select 1 from public.rp_company_members m where m.company=c and m.user_id=u and m.is_admin) then raise exception 'Nicht berechtigt' using errcode='42501';end if;
 select m.director_immigration_id into current_id from public.rp_company_members m where m.company=c and m.director_immigration_id is not null;
 if act='assign' then
  select i.id,i.owner_id into target from government.immigration i join public.profiles p on p.id=i.owner_id and p.active where i.id=character_id_arg and i.status='approved' and coalesce(nullif(btrim(i.identity_data->>'name'),''),nullif(btrim(concat_ws(' ',i.identity_data->>'first_name',i.identity_data->>'family_name')),'')) is not null;
  if not found then raise exception 'Bitte einen genehmigten RP-Charakter auswählen' using errcode='22023';end if;
  if current_id is not distinct from character_id_arg then return jsonb_build_object('ok',true,'unchanged',true);end if;
 elsif current_id is null then return jsonb_build_object('ok',true,'unchanged',true);
 end if;
 -- Remove only the former director assignment, preserving independent admin/staff rights.
 update public.rp_company_members set director_immigration_id=null where company=c and director_immigration_id is not null;
 delete from public.rp_company_members where company=c and not is_admin and not is_staff and director_immigration_id is null;
 if act='assign' then
  insert into public.rp_company_members(company,user_id,is_admin,is_staff,director_immigration_id)
  values(c,target.owner_id,false,false,character_id_arg)
  on conflict(company,user_id) do update set director_immigration_id=excluded.director_immigration_id;
 end if;
 insert into private.rp_company_director_audit(company,actor,action,character_id) values(c,u,act,case when act='assign' then character_id_arg else current_id end);
 return jsonb_build_object('ok',true);
end$function$
;

-- LSAC team and rank directory. Contact details are RP-only, private until explicitly published.
CREATE TABLE IF NOT EXISTS private.lsac_ranks (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 80),
 sort_order integer NOT NULL DEFAULT 100 CHECK(sort_order BETWEEN 0 AND 10000)
);
CREATE UNIQUE INDEX IF NOT EXISTS lsac_rank_name_unique ON private.lsac_ranks (lower(btrim(name)));
CREATE TABLE IF NOT EXISTS private.lsac_team (
 character_id uuid PRIMARY KEY REFERENCES government.immigration(id) ON DELETE CASCADE,
 rank_id uuid NOT NULL REFERENCES private.lsac_ranks(id) ON DELETE RESTRICT,
 contact text NOT NULL DEFAULT '' CHECK(length(contact)<=180),
 description text NOT NULL DEFAULT '' CHECK(length(description)<=500),
 published boolean NOT NULL DEFAULT false
);
CREATE INDEX IF NOT EXISTS lsac_team_rank_idx ON private.lsac_team(rank_id);
ALTER TABLE private.lsac_ranks ENABLE ROW LEVEL SECURITY;
ALTER TABLE private.lsac_team ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.lsac_ranks,private.lsac_team FROM PUBLIC,anon,authenticated;

CREATE OR REPLACE FUNCTION private.lsac_team_api(act text,p jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE c uuid; r uuid; nm text;
BEGIN
 IF NOT private.psrp_company_manager('lsac') THEN
  RAISE EXCEPTION 'Nur Geschäftsführung und Administratoren dürfen Team und Ränge verwalten' USING ERRCODE='42501';
 END IF;
 IF act='list' THEN
  RETURN jsonb_build_object(
   'ranks',coalesce((SELECT jsonb_agg(to_jsonb(rk) ORDER BY rk.sort_order,rk.name) FROM private.lsac_ranks rk),'[]'::jsonb),
   'team',coalesce((SELECT jsonb_agg(to_jsonb(t)||jsonb_build_object('name',coalesce(nullif(i.identity_data->>'name',''),concat_ws(' ',i.identity_data->>'first_name',i.identity_data->>'family_name'))) ORDER BY rk.sort_order,i.identity_data->>'name') FROM private.lsac_team t JOIN private.lsac_ranks rk ON rk.id=t.rank_id JOIN government.immigration i ON i.id=t.character_id),'[]'::jsonb),
   'candidates',coalesce((SELECT jsonb_agg(jsonb_build_object('id',i.id,'name',coalesce(nullif(i.identity_data->>'name',''),concat_ws(' ',i.identity_data->>'first_name',i.identity_data->>'family_name'))) ORDER BY i.identity_data->>'name') FROM government.immigration i JOIN public.profiles a ON a.id=i.owner_id AND a.active WHERE i.status='approved'),'[]'::jsonb)
  );
 ELSIF act='save_rank' THEN
  nm := btrim(p->>'name'); r:=nullif(p->>'id','')::uuid;
  IF r IS NULL THEN INSERT INTO private.lsac_ranks(name,sort_order) VALUES(nm,coalesce((p->>'sort_order')::integer,100));
  ELSE UPDATE private.lsac_ranks SET name=nm,sort_order=coalesce((p->>'sort_order')::integer,100) WHERE id=r;
   IF NOT FOUND THEN RAISE EXCEPTION 'Rang nicht gefunden'; END IF;
  END IF;
 ELSIF act='delete_rank' THEN
  r:=(p->>'id')::uuid;
  IF EXISTS(SELECT 1 FROM private.lsac_team WHERE rank_id=r) THEN RAISE EXCEPTION 'Rang ist Mitarbeitern zugewiesen. Bitte zuerst umstufen.'; END IF;
  DELETE FROM private.lsac_ranks WHERE id=r;
 ELSIF act='save_team' THEN
  c:=(p->>'character_id')::uuid; r:=(p->>'rank_id')::uuid;
  IF NOT EXISTS(SELECT 1 FROM government.immigration i JOIN public.profiles a ON a.id=i.owner_id AND a.active WHERE i.id=c AND i.status='approved') THEN RAISE EXCEPTION 'Genehmigten RP-Charakter auswählen'; END IF;
  INSERT INTO private.lsac_team(character_id,rank_id,contact,description,published)
  VALUES(c,r,coalesce(btrim(p->>'contact'),''),coalesce(btrim(p->>'description'),''),coalesce((p->>'published')::boolean,false))
  ON CONFLICT(character_id) DO UPDATE SET rank_id=excluded.rank_id,contact=excluded.contact,description=excluded.description,published=excluded.published;
 ELSIF act='delete_team' THEN DELETE FROM private.lsac_team WHERE character_id=(p->>'character_id')::uuid;
 ELSE RAISE EXCEPTION 'Ungültige Aktion' USING ERRCODE='22023';
 END IF;
 RETURN jsonb_build_object('ok',true);
END $$;
REVOKE ALL ON FUNCTION private.lsac_team_api(text,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION private.lsac_team_api(text,jsonb) TO authenticated;

CREATE OR REPLACE FUNCTION public.lsac_team(p_action text,p_data jsonb DEFAULT '{}'::jsonb)
RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path TO '' AS $$
 SELECT private.lsac_team_api(p_action,p_data)
$$;
REVOKE ALL ON FUNCTION public.lsac_team(text,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.lsac_team(text,jsonb) TO authenticated;

CREATE OR REPLACE FUNCTION private.lsac_public_directory()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
 SELECT coalesce(jsonb_agg(jsonb_build_object('name',coalesce(nullif(i.identity_data->>'name',''),concat_ws(' ',i.identity_data->>'first_name',i.identity_data->>'family_name')),'rank',rk.name,'contact',t.contact,'description',t.description) ORDER BY rk.sort_order,rk.name,i.identity_data->>'name'),'[]'::jsonb)
 FROM private.lsac_team t JOIN private.lsac_ranks rk ON rk.id=t.rank_id JOIN government.immigration i ON i.id=t.character_id AND i.status='approved' JOIN public.profiles a ON a.id=i.owner_id AND a.active WHERE t.published
$$;
REVOKE ALL ON FUNCTION private.lsac_public_directory() FROM PUBLIC,anon,authenticated;

CREATE OR REPLACE FUNCTION public.lsac_public_team()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
 SELECT private.lsac_public_directory()
$$;
REVOKE ALL ON FUNCTION public.lsac_public_team() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.lsac_public_team() TO anon,authenticated;
-- Private schema stays inaccessible to anonymous sessions.
NOTIFY pgrst, 'reload schema';
