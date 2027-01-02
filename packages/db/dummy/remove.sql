with shops as (select id from lenders where is_demo and id between 900000 and 999999),
people as (select id from users where is_demo and id::text like 'dddddddd-0000-4000-9000-%'),
bookings as (select id, is_demo from leads where lender_id in (select id from shops))
select 'shops' as row_type, count(*) as total, 0 as added_by_app from shops
union all select 'dummy customers', count(*), 0 from people
union all select 'items', count(*), count(*) filter (where not is_demo) from listings where lender_id in (select id from shops)
union all select 'bookings', count(*), count(*) filter (where not is_demo) from bookings
union all select 'members', count(*), count(*) filter (where not is_demo) from lender_members where lender_id in (select id from shops)
union all select 'feedback', count(*), count(*) filter (where not is_demo) from feedback where lender_id in (select id from shops)
union all select 'fees', count(*), count(*) filter (where not is_demo) from fees where lender_id in (select id from shops)
union all select 'notifications', count(*), count(*) filter (where not is_demo) from notifications
	where user_id in (select id from people)
	or link in (select 'lead/' || ref from leads where lender_id in (select id from shops))
	or link in (select 'listing/' || id from listings where lender_id in (select id from shops));

begin;

drop table if exists gone_shops, gone_people, gone_items;
create temp table gone_shops on commit drop as
select id from lenders where is_demo and id between 900000 and 999999;
create temp table gone_people on commit drop as
select id from users where is_demo and id::text like 'dddddddd-0000-4000-9000-%';
create temp table gone_items on commit drop as
select id from listings where lender_id in (select id from gone_shops);

update users set cart = coalesce((
	select jsonb_agg(line) from jsonb_array_elements(cart) as line
	where (line->>'listingId')::int not in (select id from gone_items)
), '[]')
where exists (
	select 1 from jsonb_array_elements(cart) as line
	where (line->>'listingId')::int in (select id from gone_items)
);

update users set likes = coalesce((
	select jsonb_agg(liked) from jsonb_array_elements(likes) as liked
	where not (
		(liked->>'kind' = 'listing' and (liked->>'id')::int in (select id from gone_items))
		or (liked->>'kind' = 'business' and (liked->>'id')::int in (select id from gone_shops))
	)
), '[]')
where exists (
	select 1 from jsonb_array_elements(likes) as liked
	where (liked->>'kind' = 'listing' and (liked->>'id')::int in (select id from gone_items))
	or (liked->>'kind' = 'business' and (liked->>'id')::int in (select id from gone_shops))
);

delete from notifications
where link in (select 'lead/' || ref from leads where lender_id in (select id from gone_shops))
or link in (select 'listing/' || id from gone_items);
delete from leads where lender_id in (select id from gone_shops);
delete from blocked_days where lender_id in (select id from gone_shops);
delete from fees where lender_id in (select id from gone_shops);
delete from feedback where lender_id in (select id from gone_shops);
delete from daily_counts
where lender_id in (select id from gone_shops)
or listing_id in (select id from gone_items)
or (is_demo and id between 900000 and 999999);
delete from lender_members where lender_id in (select id from gone_shops);
delete from listings where id in (select id from gone_items);
delete from lenders where id in (select id from gone_shops);
delete from users where id in (select id from gone_people);

commit;
