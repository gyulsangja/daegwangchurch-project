BEGIN;
CREATE TABLE ministry.unit_minutes (
 church_id text NOT NULL REFERENCES ministry.churches(id), organization_id text NOT NULL,
 year integer NOT NULL, id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 meeting_date date NOT NULL, title text NOT NULL CHECK(length(trim(title)) BETWEEN 1 AND 100),
 body text NOT NULL CHECK(length(trim(body)) BETWEEN 1 AND 12000),
 published boolean NOT NULL, version integer NOT NULL DEFAULT 1,
 created_by uuid NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
 updated_by uuid NOT NULL, updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK(extract(year from meeting_date)=year)
);
CREATE INDEX unit_board_idx ON ministry.unit_minutes(church_id,organization_id,year,meeting_date DESC,id);
ALTER TABLE ministry.unit_minutes ENABLE ROW LEVEL SECURITY;
ALTER TABLE ministry.unit_minutes FORCE ROW LEVEL SECURITY;
REVOKE ALL ON ministry.unit_minutes FROM PUBLIC,anon,authenticated,service_role,daegwang_ministry_runtime;

CREATE FUNCTION ministry.unit_scope() RETURNS TABLE(id text,name text,year integer,officer boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 WITH ctx AS (SELECT current_setting('ministry.church_id') c,current_setting('ministry.user_id')::uuid u)
 SELECT o->>'id',o->>'name',y.id::int,coalesce(o->>'id'=ANY(g.organization_ids),false)
 FROM ctx JOIN ministry.years y ON y.church_id=c AND y.payload->>'state'='ACTIVE'
 CROSS JOIN LATERAL jsonb_array_elements(y.payload->'organizations') o
 LEFT JOIN ministry.access_grants g ON g.church_id=c AND g.user_id=u AND g.active AND g.role='LEADER' AND g.scope_year=y.id::int
 WHERE o->>'id'=ANY(g.organization_ids) OR EXISTS (
 SELECT 1 FROM ministry.account_links l JOIN ministry.members m ON m.church_id=l.church_id AND m.id=l.member_id
 JOIN public.church_memberships h ON h."ownerId"=l.user_id AND h.status='CONFIRMED'
 WHERE l.church_id=c AND l.user_id=u AND m.payload->>'status' NOT IN ('DECEASED','TRANSFERRED')
 AND (m.payload->'organizationIds') ? (o->>'id'))
$$;

CREATE FUNCTION ministry.unit_board(p jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE c text:=current_setting('ministry.church_id'); u uuid:=current_setting('ministry.user_id')::uuid;
 org text:=p->>'organizationId'; y int; editor boolean; saved uuid; result jsonb;
BEGIN
 IF p->>'action'='list' THEN
  RETURN (SELECT coalesce(jsonb_agg(to_jsonb(s) ORDER BY officer DESC,name),'[]') FROM ministry.unit_scope() s);
 END IF;
 IF p->>'action'='write' THEN
  PERFORM 1 FROM ministry.access_grants WHERE church_id=c AND user_id=u FOR SHARE;
  PERFORM 1 FROM ministry.years WHERE church_id=c AND payload->>'state'='ACTIVE' FOR SHARE;
 END IF;
 SELECT year,officer INTO y,editor FROM ministry.unit_scope() WHERE id=org AND year=(p->>'year')::int;
 IF NOT FOUND THEN RAISE EXCEPTION 'UNIT_DENIED'; END IF;
 IF p->>'action'='minutes' THEN
  SELECT coalesce(jsonb_agg(to_jsonb(r) ORDER BY r.date DESC,r.id),'[]') INTO result FROM (
   SELECT id,meeting_date AS date,title,published,version FROM ministry.unit_minutes
   WHERE church_id=c AND organization_id=org AND year=y AND (published OR editor)
   ORDER BY meeting_date DESC,id LIMIT 31 OFFSET greatest(0,(p->>'page')::int)*30) r;
  RETURN result;
 ELSIF p->>'action'='detail' THEN
  SELECT jsonb_build_object('id',id,'date',meeting_date,'title',title,'body',body,'published',published,'version',version)
   INTO result FROM ministry.unit_minutes WHERE church_id=c AND organization_id=org AND year=y AND id=(p->>'id')::uuid AND (published OR editor);
  IF result IS NULL THEN RAISE EXCEPTION 'UNIT_DENIED'; END IF;
  RETURN result;
 ELSIF p->>'action'='write' AND editor THEN
  IF (p->>'version')::int=0 AND p->>'id' IS NULL THEN
   INSERT INTO ministry.unit_minutes(church_id,organization_id,year,meeting_date,title,body,published,created_by,updated_by)
   VALUES(c,org,y,(p->>'date')::date,p->>'title',p->>'body',(p->>'published')::boolean,u,u) RETURNING id INTO saved;
  ELSE
   UPDATE ministry.unit_minutes SET meeting_date=(p->>'date')::date,title=p->>'title',body=p->>'body',
    published=(p->>'published')::boolean,updated_at=now(),updated_by=u,version=version+1
   WHERE church_id=c AND organization_id=org AND year=y AND id=(p->>'id')::uuid AND version=(p->>'version')::int RETURNING id INTO saved;
   IF NOT FOUND THEN RAISE EXCEPTION 'UNIT_CONFLICT'; END IF;
  END IF;
  RETURN jsonb_build_object('id',saved);
 END IF;
 RAISE EXCEPTION 'UNIT_DENIED';
END $$;
REVOKE ALL ON FUNCTION ministry.unit_board(jsonb),ministry.unit_scope() FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION ministry.unit_board(jsonb) TO daegwang_ministry_runtime;
COMMIT;