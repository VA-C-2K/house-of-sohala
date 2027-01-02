begin;

drop table if exists me;
create temp table me on commit drop as
select
lower('you@example.com') as email,
'0000000000' as phone,
(now() at time zone 'Asia/Kolkata')::date as today;

do $$ begin
if exists (select 1 from me where email = 'you@example.com' or phone !~ '^[1-9][0-9]{9}$') then
raise exception 'Fill in your email and 10 digit phone number at the top';
end if;
end $$;

create or replace function pg_temp.day(n int) returns date language sql stable
as 'select today + n from me';
create or replace function pg_temp.at(n int, t time) returns timestamptz language sql stable
as $$ select (today + n + t) at time zone 'Asia/Kolkata' from me $$;

delete from blocked_days where lead_id between 900000 and 999999 or id between 900000 and 999999;
delete from booking_requests where lead_id between 900000 and 999999;
delete from booking_slots where lead_id between 900000 and 999999;
delete from lead_items where lead_id between 900000 and 999999;
delete from lender_members where id between 900000 and 999999;
delete from feedback where id between 900000 and 999999;
delete from fees where lender_id between 900000 and 999999;
delete from daily_counts where is_demo and id between 900000 and 999999;

insert into users (id, email, name, phone, is_demo) values
('dddddddd-0000-4000-9000-000000000001', 'dummy.1@example.com', 'Rohan S.', (select phone from me), true),
('dddddddd-0000-4000-9000-000000000002', 'dummy.2@example.com', 'Amit P.', (select phone from me), true),
('dddddddd-0000-4000-9000-000000000003', 'dummy.3@example.com', 'Sagar D.', (select phone from me), true),
('dddddddd-0000-4000-9000-000000000004', 'dummy.4@example.com', 'Nikhil J.', (select phone from me), true),
('dddddddd-0000-4000-9000-000000000005', 'dummy.5@example.com', 'Omkar T.', (select phone from me), true),
('dddddddd-0000-4000-9000-000000000006', 'dummy.6@example.com', 'Kunal M.', (select phone from me), true),
('dddddddd-0000-4000-9000-000000000007', 'dummy.7@example.com', 'Sneha K.', (select phone from me), true),
('dddddddd-0000-4000-9000-000000000008', 'dummy.8@example.com', 'Pooja R.', (select phone from me), true),
('dddddddd-0000-4000-9000-000000000009', 'dummy.9@example.com', 'Neha S.', (select phone from me), true),
('dddddddd-0000-4000-9000-000000000010', 'dummy.10@example.com', 'Vikas B.', (select phone from me), true),
('dddddddd-0000-4000-9000-000000000011', 'dummy.11@example.com', 'Harish G.', (select phone from me), true),
('dddddddd-0000-4000-9000-000000000012', 'dummy.12@example.com', 'Tushar W.', (select phone from me), true),
('dddddddd-0000-4000-9000-000000000013', 'dummy.13@example.com', 'Ajay N.', (select phone from me), true),
('dddddddd-0000-4000-9000-000000000014', 'dummy.14@example.com', 'Isha M.', (select phone from me), true),
('dddddddd-0000-4000-9000-000000000015', 'dummy.15@example.com', 'Kavya P.', (select phone from me), true),
('dddddddd-0000-4000-9000-000000000016', 'dummy.16@example.com', 'Ritu D.', (select phone from me), true),
('dddddddd-0000-4000-9000-000000000017', 'dummy.17@example.com', 'Anjali V.', (select phone from me), true),
('dddddddd-0000-4000-9000-000000000018', 'dummy.18@example.com', 'Shreya B.', (select phone from me), true),
('dddddddd-0000-4000-9000-000000000019', 'dummy.19@example.com', 'Rahul V.', (select phone from me), true),
('dddddddd-0000-4000-9000-000000000020', 'dummy.20@example.com', 'Neha R.', (select phone from me), true),
('dddddddd-0000-4000-9000-000000000021', 'dummy.21@example.com', 'Pooja K.', (select phone from me), true),
('dddddddd-0000-4000-9000-000000000901', 'dummy.901@example.com', 'Raj Sherwani House', (select phone from me), true),
('dddddddd-0000-4000-9000-000000000902', 'dummy.902@example.com', 'Rang Mahal Lehengas', (select phone from me), true),
('dddddddd-0000-4000-9000-000000000903', 'dummy.903@example.com', 'Gold Leaf Rentals', (select phone from me), true),
('dddddddd-0000-4000-9000-000000000904', 'dummy.904@example.com', 'Kundan Kala', (select phone from me), true),
('dddddddd-0000-4000-9000-000000000905', 'dummy.905@example.com', 'Anil Feta Artist', (select phone from me), true),
('dddddddd-0000-4000-9000-000000000906', 'dummy.906@example.com', 'Patil Feta Works', (select phone from me), true),
('dddddddd-0000-4000-9000-000000000907', 'dummy.907@example.com', 'Meera Bridal Makeup', (select phone from me), true),
('dddddddd-0000-4000-9000-000000000908', 'dummy.908@example.com', 'Studio Aarya Makeup', (select phone from me), true),
('dddddddd-0000-4000-9000-000000000920', 'dummy.920@example.com', 'Shree Jewels', (select phone from me), true),
('dddddddd-0000-4000-9000-000000001001', 'dummy.1001@example.com', 'Isha Bridal Makeup', (select phone from me), true),
('dddddddd-0000-4000-9000-000000001002', 'dummy.1002@example.com', 'Shinde Feta Kala', (select phone from me), true),
('dddddddd-0000-4000-9000-000000001003', 'dummy.1003@example.com', 'Zari Lehenga House', (select phone from me), true)
on conflict (id) do update set email = excluded.email, name = excluded.name, phone = excluded.phone, is_demo = excluded.is_demo;

insert into lenders (id, kind, name, area, address, phone, whatsapp, cover_photo_key, styles, teams, profile, status, approved_at, reject_reason, plan, next_plan, plan_starts_on, is_demo, created_at, updated_at) values
(900001, 'shop', 'Raj Sherwani House', 'Lake Road', 'Shop 4, Lake Road', (select phone from me), (select phone from me), '900001/dddddddd-0000-4000-8000-000000000033', '{}', '[]'::jsonb, '{"about":"Groom wear on rent since 2014. Sherwani, achkan, jodhpuri and Indo-western.","hours":"Daily, 10 am to 9 pm","photos":["900001/dddddddd-0000-4000-8000-000000000035"]}'::jsonb, 'approved', now() - interval '230 days', null, 'full', null, null, true, now() - interval '232 days', now()),
(900002, 'shop', 'Rang Mahal Lehengas', 'Station Road', 'Shop 2, Station Road', (select phone from me), (select phone from me), '900002/dddddddd-0000-4000-8000-000000000027', '{}', '[]'::jsonb, '{"hours":"Daily, 10 am to 9 pm"}'::jsonb, 'approved', now() - interval '19 days', null, 'full', null, null, true, now() - interval '21 days', now()),
(900003, 'shop', 'Gold Leaf Rentals', 'Market Road', 'Shop 9, Market Road', (select phone from me), (select phone from me), '900003/dddddddd-0000-4000-8000-000000000016', '{}', '[]'::jsonb, '{"about":"Bridal and groom jewellery on rent. Kundan, polki and pearl sets.","hours":"Daily, 11 am to 8 pm","photos":["900003/dddddddd-0000-4000-8000-000000000028"]}'::jsonb, 'approved', now() - interval '19 days', null, 'full', null, null, true, now() - interval '21 days', now()),
(900004, 'shop', 'Kundan Kala', 'Old Town', 'Shop 6, Old Town', (select phone from me), (select phone from me), '900004/dddddddd-0000-4000-8000-000000000000', '{}', '[]'::jsonb, '{"hours":"Daily, 11 am to 8 pm"}'::jsonb, 'approved', now() - interval '230 days', null, 'full', null, null, true, now() - interval '232 days', now()),
(900005, 'feta', 'Anil Feta Artist', 'Garden Colony', 'Garden Colony', (select phone from me), (select phone from me), null, array['Peshwai', 'Traditional', 'Rajasthani'], '[{"id":1,"name":"Anil","active":true},{"id":2,"name":"Sameer","active":true}]'::jsonb, '{"about":"Feta tying for the groom, family and baraat. Talwar and katyar on rent.","years":12,"team":5,"travelKm":60,"photos":["900005/dddddddd-0000-4000-8000-000000000002","900005/dddddddd-0000-4000-8000-000000000012","900005/dddddddd-0000-4000-8000-000000000003","900005/dddddddd-0000-4000-8000-000000000004","900005/dddddddd-0000-4000-8000-000000000005","900005/dddddddd-0000-4000-8000-000000000006","900005/dddddddd-0000-4000-8000-000000000007","900005/dddddddd-0000-4000-8000-000000000008","900005/dddddddd-0000-4000-8000-000000000009"]}'::jsonb, 'approved', now() - interval '19 days', null, 'full', null, null, true, now() - interval '21 days', now()),
(900006, 'feta', 'Patil Feta Works', 'Temple Road', 'Temple Road', (select phone from me), (select phone from me), null, array['Peshwai', 'Traditional'], '[{"id":1,"name":"Patil Feta Works","active":true}]'::jsonb, '{"years":6,"team":4,"travelKm":30,"photos":["900006/dddddddd-0000-4000-8000-000000000001","900006/dddddddd-0000-4000-8000-000000000010","900006/dddddddd-0000-4000-8000-000000000011"]}'::jsonb, 'approved', now() - interval '230 days', null, 'full', null, null, true, now() - interval '232 days', now()),
(900007, 'makeup', 'Meera Bridal Makeup', 'Old Town', 'Old Town', (select phone from me), (select phone from me), null, array['Bridal', 'HD', 'Engagement'], '[{"id":1,"name":"Meera Bridal Makeup","active":true}]'::jsonb, '{"about":"Bridal, engagement and family makeup. 8 years of work.","years":8,"team":3,"travelKm":40,"photos":["900007/dddddddd-0000-4000-8000-000000000017","900007/dddddddd-0000-4000-8000-000000000018","900007/dddddddd-0000-4000-8000-000000000019","900007/dddddddd-0000-4000-8000-000000000020","900007/dddddddd-0000-4000-8000-000000000021","900007/dddddddd-0000-4000-8000-000000000022"]}'::jsonb, 'approved', now() - interval '19 days', null, 'full', null, null, true, now() - interval '21 days', now()),
(900008, 'makeup', 'Studio Aarya Makeup', 'Lake Road', 'Lake Road', (select phone from me), (select phone from me), null, array['HD', 'Party', 'Bridal'], '[{"id":1,"name":"Studio Aarya Makeup","active":true}]'::jsonb, '{"years":5,"team":2,"travelKm":25,"photos":["900008/dddddddd-0000-4000-8000-000000000023","900008/dddddddd-0000-4000-8000-000000000024","900008/dddddddd-0000-4000-8000-000000000025","900008/dddddddd-0000-4000-8000-000000000026"]}'::jsonb, 'approved', now() - interval '19 days', null, 'full', null, null, true, now() - interval '21 days', now()),
(900020, 'shop', 'Shree Jewels', 'Lake Road', 'Lake Road', (select phone from me), (select phone from me), null, '{}', '[]'::jsonb, '{}'::jsonb, 'approved', now() - interval '230 days', null, 'full', null, null, true, now() - interval '232 days', now()),
(900101, 'makeup', 'Isha Bridal Makeup', 'Lake Road', 'Lake Road', (select phone from me), (select phone from me), null, '{}', '[{"id":1,"name":"Isha Bridal Makeup","active":true}]'::jsonb, '{"photos":["900101/dddddddd-0000-4000-8000-000000000018","900101/dddddddd-0000-4000-8000-000000000019","900101/dddddddd-0000-4000-8000-000000000022"]}'::jsonb, 'pending', null, null, 'full', null, null, true, now() - interval '9 days', now()),
(900102, 'feta', 'Shinde Feta Kala', 'Temple Road', 'Temple Road', (select phone from me), (select phone from me), null, '{}', '[{"id":1,"name":"Shinde Feta Kala","active":true}]'::jsonb, '{"photos":["900102/dddddddd-0000-4000-8000-000000000003","900102/dddddddd-0000-4000-8000-000000000005","900102/dddddddd-0000-4000-8000-000000000006","900102/dddddddd-0000-4000-8000-000000000007","900102/dddddddd-0000-4000-8000-000000000008","900102/dddddddd-0000-4000-8000-000000000004"]}'::jsonb, 'pending', null, null, 'full', null, null, true, now() - interval '8 days', now()),
(900103, 'shop', 'Zari Lehenga House', 'Station Road', 'Station Road', (select phone from me), (select phone from me), '900103/dddddddd-0000-4000-8000-000000000029', '{}', '[]'::jsonb, '{}'::jsonb, 'approved', now() - interval '60 days', null, 'basic', null, null, true, now() - interval '62 days', now())
on conflict (id) do update set kind = excluded.kind, name = excluded.name, area = excluded.area, address = excluded.address, phone = excluded.phone, whatsapp = excluded.whatsapp, cover_photo_key = excluded.cover_photo_key, styles = excluded.styles, teams = excluded.teams, profile = excluded.profile, status = excluded.status, approved_at = excluded.approved_at, reject_reason = excluded.reject_reason, plan = excluded.plan, next_plan = excluded.next_plan, plan_starts_on = excluded.plan_starts_on, is_demo = excluded.is_demo, created_at = excluded.created_at, updated_at = excluded.updated_at;

insert into lender_members (id, lender_id, email, user_id, role, status, is_demo) values
(900001, 900001, (select email from me), (select id from users where lower(email) = (select email from me)), 'owner', 'active', true),
(900002, 900002, (select email from me), (select id from users where lower(email) = (select email from me)), 'owner', 'active', true),
(900003, 900003, (select email from me), (select id from users where lower(email) = (select email from me)), 'staff', 'active', true),
(900004, 900004, (select email from me), (select id from users where lower(email) = (select email from me)), 'owner', 'active', true),
(900005, 900005, (select email from me), (select id from users where lower(email) = (select email from me)), 'owner', 'active', true),
(900006, 900006, (select email from me), (select id from users where lower(email) = (select email from me)), 'owner', 'active', true),
(900007, 900007, (select email from me), (select id from users where lower(email) = (select email from me)), 'owner', 'active', true),
(900008, 900008, (select email from me), (select id from users where lower(email) = (select email from me)), 'owner', 'active', true),
(900009, 900020, (select email from me), (select id from users where lower(email) = (select email from me)), 'owner', 'active', true),
(900010, 900101, (select email from me), (select id from users where lower(email) = (select email from me)), 'owner', 'active', true),
(900011, 900102, (select email from me), (select id from users where lower(email) = (select email from me)), 'owner', 'active', true),
(900012, 900103, (select email from me), (select id from users where lower(email) = (select email from me)), 'owner', 'active', true),
(900013, 900003, 'dummy.903@example.com', 'dddddddd-0000-4000-9000-000000000903', 'owner', 'active', true),
(900014, 900001, 'dummy.21@example.com', 'dddddddd-0000-4000-9000-000000000021', 'staff', 'active', true)
on conflict (lender_id, email) do update set user_id = coalesce(lender_members.user_id, excluded.user_id), role = excluded.role, status = excluded.status, is_demo = excluded.is_demo;

insert into listings (id, lender_id, name, category, person, type, colour, code, is_private, price, worth, deposit, note, venue, included, occasions, photos, status, is_demo, updated_at) values
(900001, 900001, 'White silk sherwani', 'clothes', 'him', 'Sherwani', 'White with gold work', 'SH-01', false, 3000, 15000, 2000, null, null, '{}', array['wedding', 'engagement'], array['900001/dddddddd-0000-4000-8000-000000000035'], 'live', true, now()),
(900002, 900002, 'Maroon bridal lehenga', 'clothes', 'her', 'Lehenga', 'Maroon', null, false, 5500, 28000, 2000, null, null, '{}', array['wedding', 'reception'], array['900002/dddddddd-0000-4000-8000-000000000027'], 'live', true, now()),
(900003, 900003, 'Kundan bridal set', 'jewellery', 'her', 'Necklace set', 'Gold', null, false, 2500, 12000, 3000, null, null, array['Necklace', 'Earrings', 'Maang tikka', 'Nath'], array['wedding', 'reception'], array['900003/dddddddd-0000-4000-8000-000000000016'], 'live', true, now()),
(900004, 900001, 'Ivory achkan set', 'clothes', 'him', 'Achkan', 'Ivory', 'AC-04', false, 2800, 14000, 2000, null, null, '{}', array['wedding', 'mehendi'], array['900001/dddddddd-0000-4000-8000-000000000013'], 'live', true, now()),
(900005, 900003, 'Pearl groom mala', 'jewellery', 'him', 'Groom mala', 'Pearl white', null, false, 800, 4000, 1000, null, null, array['Necklace'], array['wedding', 'reception'], array['900003/dddddddd-0000-4000-8000-000000000028'], 'live', true, now()),
(900006, 900001, 'White jodhpuri suit', 'clothes', 'him', 'Jodhpuri', 'White', null, false, 2500, 12500, 2000, null, null, '{}', array['engagement', 'haldi', 'sangeet', 'reception', 'navratri'], array['900001/dddddddd-0000-4000-8000-000000000034'], 'paused', true, now()),
(900007, 900001, 'Ivory set, red stole', 'clothes', 'him', 'Indo-western', 'Ivory with red stole', 'IW-07', false, 2200, 11000, 2000, null, null, '{}', array['sangeet', 'navratri'], array['900001/dddddddd-0000-4000-8000-000000000015'], 'live', true, now()),
(900008, 900004, 'Antique gold set', 'jewellery', 'her', 'Necklace set', 'Antique gold', null, false, 1800, 9000, 3000, null, null, array['Necklace', 'Earrings'], array['wedding', 'reception'], array['900004/dddddddd-0000-4000-8000-000000000000'], 'live', true, now()),
(900009, 900002, 'Red navratri ghagra', 'clothes', 'her', 'Ghagra choli', 'Red', null, false, 1200, 6000, 1000, null, null, '{}', array['mehendi', 'haldi', 'sangeet', 'navratri'], array['900002/dddddddd-0000-4000-8000-000000000031'], 'live', true, now()),
(900010, 900002, 'Red and gold lehenga', 'clothes', 'her', 'Lehenga', 'Red and gold', null, false, 2400, 11000, 2000, null, null, '{}', array['wedding', 'mehendi', 'navratri'], array['900002/dddddddd-0000-4000-8000-000000000029'], 'live', true, now()),
(900011, 900002, 'Red floral lehenga', 'clothes', 'her', 'Lehenga', 'Red', null, false, 900, 4500, 1000, null, null, '{}', array['engagement', 'haldi', 'navratri'], array['900002/dddddddd-0000-4000-8000-000000000030'], 'live', true, now()),
(900012, 900001, 'Ivory and gold set', 'clothes', 'him', 'Tuxedo or suit', 'Ivory and gold', null, false, 3500, 18000, 2000, null, null, '{}', array['wedding', 'engagement', 'reception'], array['900001/dddddddd-0000-4000-8000-000000000014'], 'live', true, now()),
(900013, 900002, 'Wine sequin lehenga', 'clothes', 'her', 'Lehenga', 'Wine', null, false, 4800, 24000, 2000, null, null, '{}', array['engagement', 'sangeet', 'reception'], array['900002/dddddddd-0000-4000-8000-000000000036'], 'live', true, now()),
(900014, 900002, 'Red peacock lehenga', 'clothes', 'her', 'Lehenga', 'Red', null, false, 4200, 21000, 2000, null, null, '{}', array['sangeet', 'reception'], array['900002/dddddddd-0000-4000-8000-000000000032'], 'live', true, now()),
(900015, 900001, 'Ivory silk sherwani', 'clothes', 'him', 'Sherwani', 'Ivory', 'SH-15', false, 3200, 16000, 2000, null, null, '{}', array['wedding', 'engagement'], array['900001/dddddddd-0000-4000-8000-000000000013'], 'live', true, now()),
(900016, 900003, 'Temple choker set', 'jewellery', 'her', 'Choker', 'Gold', null, false, 1500, 8000, 3000, null, null, array['Necklace', 'Earrings'], array['wedding', 'sangeet', 'navratri'], array['900003/dddddddd-0000-4000-8000-000000000016'], 'live', true, now()),
(900030, 900001, 'Navy bandhgala', 'clothes', 'him', 'Jodhpuri', null, 'BG-30', true, null, null, 0, null, null, '{}', '{}', '{}', 'live', true, now()),
(900031, 900001, 'Gold brooch', 'jewellery', 'him', 'Necklace set', null, null, true, 150, null, 0, null, null, '{}', '{}', '{}', 'live', true, now()),
(900032, 900020, 'Polki necklace', 'jewellery', 'her', 'Necklace set', null, null, true, 2200, null, 0, null, null, '{}', '{}', '{}', 'live', true, now()),
(900040, 900103, 'Red and gold bridal lehenga', 'clothes', 'her', 'Lehenga', 'Red and gold', null, false, 3000, 15000, 2000, null, null, '{}', array['wedding'], array['900103/dddddddd-0000-4000-8000-000000000029'], 'live', true, now()),
(900041, 900103, 'Floral sangeet lehenga', 'clothes', 'her', 'Lehenga', 'Red', null, false, 1500, 7000, 1000, null, null, '{}', array['sangeet'], array['900103/dddddddd-0000-4000-8000-000000000030'], 'live', true, now()),
(900042, 900103, 'Wine reception lehenga', 'clothes', 'her', 'Lehenga', 'Wine', null, false, 3800, 19000, 2000, null, null, '{}', array['reception'], array['900103/dddddddd-0000-4000-8000-000000000036'], 'live', true, now()),
(900101, 900005, 'Groom feta tying', 'feta', 'him', null, null, null, false, 800, null, null, 'Cloth and kalgi included', 'both', '{}', '{}', '{}', 'live', true, now()),
(900102, 900005, 'Groom talwar', 'feta', 'him', null, null, null, false, 500, null, null, 'On rent for one day', 'both', '{}', '{}', '{}', 'live', true, now()),
(900103, 900005, 'Baraat fetas', 'feta', 'him', null, null, null, false, 5000, null, null, 'Up to 40 people', 'both', '{}', '{}', '{}', 'live', true, now()),
(900104, 900006, 'Groom feta tying', 'feta', 'him', null, null, null, false, 600, null, null, 'At the venue', 'venue', '{}', '{}', '{}', 'live', true, now()),
(900105, 900006, 'Baraat fetas', 'feta', 'him', null, null, null, false, 3600, null, null, 'Up to 30 people', 'both', '{}', '{}', '{}', 'live', true, now()),
(900106, 900007, 'Bridal makeup', 'makeup', 'her', null, null, null, false, 6000, null, null, 'Hair styling and draping', 'both', '{}', '{}', '{}', 'live', true, now()),
(900107, 900007, 'Engagement makeup', 'makeup', 'her', null, null, null, false, 3500, null, null, 'Hair styling', 'both', '{}', '{}', '{}', 'live', true, now()),
(900108, 900007, 'Family and guests', 'makeup', 'both', null, null, null, false, 4500, null, null, 'Up to 3 people', 'both', '{}', '{}', '{}', 'live', true, now()),
(900109, 900008, 'Bridal makeup', 'makeup', 'her', null, null, null, false, 5000, null, null, 'Hair styling and draping', 'both', '{}', '{}', '{}', 'live', true, now()),
(900110, 900008, 'Party makeup', 'makeup', 'her', null, null, null, false, 2000, null, null, 'One person', 'both', '{}', '{}', '{}', 'live', true, now()),
(900111, 900101, 'Bridal makeup', 'makeup', 'her', null, null, null, false, 4500, null, null, null, 'both', array['Hair styling'], '{}', '{}', 'live', true, now()),
(900112, 900102, 'Groom feta tying', 'feta', 'him', null, null, null, false, 700, null, null, null, 'both', array['Cloth'], '{}', '{}', 'live', true, now())
on conflict (id) do update set lender_id = excluded.lender_id, name = excluded.name, category = excluded.category, person = excluded.person, type = excluded.type, colour = excluded.colour, code = excluded.code, is_private = excluded.is_private, price = excluded.price, worth = excluded.worth, deposit = excluded.deposit, note = excluded.note, venue = excluded.venue, included = excluded.included, occasions = excluded.occasions, photos = excluded.photos, status = excluded.status, is_demo = excluded.is_demo, updated_at = excluded.updated_at;

insert into listing_sizes (id, listing_id, size, pieces, is_available, is_demo) values
(900001, 900001, '38', 1, true, true),
(900002, 900001, '40', 3, true, true),
(900003, 900001, '42', 2, true, true),
(900004, 900002, 'S', 1, true, true),
(900005, 900002, 'M', 2, true, true),
(900006, 900002, 'L', 1, true, true),
(900007, 900003, '', 2, true, true),
(900008, 900004, '40', 2, true, true),
(900009, 900004, '42', 1, true, true),
(900010, 900004, '44', 1, true, true),
(900011, 900005, '', 1, true, true),
(900012, 900006, '40', 1, true, true),
(900013, 900006, '42', 1, true, true),
(900014, 900006, '44', 1, true, true),
(900015, 900006, '46', 1, true, true),
(900016, 900007, '38', 1, true, true),
(900017, 900007, '40', 1, true, true),
(900018, 900007, '42', 1, true, true),
(900019, 900008, '', 1, true, true),
(900020, 900009, 'S', 1, true, true),
(900021, 900009, 'M', 1, true, true),
(900022, 900009, 'L', 1, true, true),
(900023, 900010, 'S', 1, true, true),
(900024, 900010, 'M', 1, true, true),
(900025, 900010, 'L', 1, true, true),
(900026, 900011, 'S', 1, true, true),
(900027, 900011, 'M', 1, true, true),
(900028, 900011, 'L', 1, true, true),
(900029, 900012, '38', 1, true, true),
(900030, 900012, '40', 1, true, true),
(900031, 900012, '42', 1, true, true),
(900032, 900012, '44', 1, true, true),
(900033, 900013, 'S', 1, true, true),
(900034, 900013, 'M', 1, true, true),
(900035, 900013, 'L', 1, true, true),
(900036, 900014, 'S', 1, true, true),
(900037, 900014, 'M', 1, true, true),
(900038, 900014, 'L', 1, true, true),
(900039, 900015, 'S', 1, true, true),
(900040, 900015, 'M', 1, true, true),
(900041, 900015, 'L', 1, true, true),
(900042, 900015, 'XL', 1, true, true),
(900043, 900015, 'XXL', 1, true, true),
(900044, 900016, '', 1, true, true),
(900045, 900030, 'M', 1, true, true),
(900046, 900030, 'L', 1, true, true),
(900047, 900030, 'XL', 1, true, true),
(900048, 900031, '', 1, true, true),
(900049, 900032, '', 1, true, true),
(900050, 900040, 'S', 1, true, true),
(900051, 900040, 'M', 1, true, true),
(900052, 900041, 'M', 1, true, true),
(900053, 900041, 'L', 1, true, true),
(900054, 900042, 'M', 1, true, true),
(900055, 900101, '', 1, true, true),
(900056, 900102, '', 1, true, true),
(900057, 900103, '', 1, true, true),
(900058, 900104, '', 1, true, true),
(900059, 900105, '', 1, true, true),
(900060, 900106, '', 1, true, true),
(900061, 900107, '', 1, true, true),
(900062, 900108, '', 1, true, true),
(900063, 900109, '', 1, true, true),
(900064, 900110, '', 1, true, true),
(900065, 900111, '', 1, true, true),
(900066, 900112, '', 1, true, true)
on conflict (listing_id, size) do update set pieces = excluded.pieces, is_available = excluded.is_available, is_demo = excluded.is_demo;

insert into leads (id, ref, customer_id, customer_name, customer_phone, added_by, lender_id, channel, event_date, event_time, days, out_on, back_on, status, booked_at, amount, cleaning_marked, payments, reply_by, listed_total, lender_says, customer_says, admin_says, rating, review_comment, reviewed_at, is_demo, created_at, updated_at) values
(900916, 'HS-900916', null, 'Vikram J.', (select phone from me), 'dddddddd-0000-4000-9000-000000000901', 900001, 'shop', pg_temp.day(0), null, 3, pg_temp.day(0), pg_temp.day(2), 'booked', now() - interval '12 days', 8000, null, jsonb_build_array(jsonb_build_object('id', 1, 'kind', 'advance', 'amount', 3000, 'method', 'upi', 'date', pg_temp.day(-6), 'addedBy', 'dddddddd-0000-4000-9000-000000000901')), null, 8850, null, null, null, null, null, null, true, now() - interval '3 days', now()),
(900915, 'HS-900915', null, 'Prakash M.', (select phone from me), 'dddddddd-0000-4000-9000-000000000901', 900001, 'shop', pg_temp.day(-2), null, 3, pg_temp.day(-2), pg_temp.day(0), 'booked', now() - interval '12 days', 24000, null, jsonb_build_array(jsonb_build_object('id', 1, 'kind', 'advance', 'amount', 10000, 'method', 'cash', 'date', pg_temp.day(-12), 'addedBy', 'dddddddd-0000-4000-9000-000000000901'), jsonb_build_object('id', 2, 'kind', 'rent', 'amount', 14000, 'method', 'upi', 'date', pg_temp.day(-2), 'addedBy', 'dddddddd-0000-4000-9000-000000000901'), jsonb_build_object('id', 3, 'kind', 'deposit', 'amount', 5000, 'method', 'cash', 'date', pg_temp.day(-2), 'addedBy', 'dddddddd-0000-4000-9000-000000000901')), null, 24000, null, null, null, null, null, null, true, now() - interval '3 days', now()),
(900914, 'HS-900914', null, 'Deepak R.', (select phone from me), 'dddddddd-0000-4000-9000-000000000901', 900001, 'shop', pg_temp.day(-5), null, 4, pg_temp.day(-5), pg_temp.day(-2), 'booked', now() - interval '12 days', 9600, null, jsonb_build_array(jsonb_build_object('id', 1, 'kind', 'advance', 'amount', 4000, 'method', 'cash', 'date', pg_temp.day(-10), 'addedBy', 'dddddddd-0000-4000-9000-000000000901'), jsonb_build_object('id', 2, 'kind', 'deposit', 'amount', 2000, 'method', 'cash', 'date', pg_temp.day(-5), 'addedBy', 'dddddddd-0000-4000-9000-000000000901')), null, 12800, null, null, null, null, null, null, true, now() - interval '3 days', now()),
(900913, 'HS-900913', null, 'Suresh K.', (select phone from me), 'dddddddd-0000-4000-9000-000000000901', 900001, 'shop', pg_temp.day(-9), null, 2, pg_temp.day(-9), pg_temp.day(-8), 'booked', now() - interval '12 days', 6000, null, jsonb_build_array(jsonb_build_object('id', 1, 'kind', 'rent', 'amount', 6000, 'method', 'upi', 'date', pg_temp.day(-9), 'addedBy', 'dddddddd-0000-4000-9000-000000000901')), null, 6000, null, null, null, null, null, null, true, now() - interval '3 days', now()),
(900900, 'HS-900900', null, 'Arun W.', (select phone from me), 'dddddddd-0000-4000-9000-000000000901', 900001, 'shop', pg_temp.day(-40), null, 2, pg_temp.day(-40), pg_temp.day(-39), 'booked', now() - interval '12 days', 4400, null, jsonb_build_array(jsonb_build_object('id', 1, 'kind', 'rent', 'amount', 4400, 'method', 'cash', 'date', pg_temp.day(-40), 'addedBy', 'dddddddd-0000-4000-9000-000000000901')), null, 4400, null, null, null, null, null, null, true, now() - interval '3 days', now()),
(900912, 'HS-900912', null, 'Mahesh T.', (select phone from me), 'dddddddd-0000-4000-9000-000000000901', 900001, 'shop', pg_temp.day(7), null, 1, pg_temp.day(7), pg_temp.day(7), 'booked', now() - interval '12 days', 3000, null, '[]', null, 3000, null, null, null, null, null, null, true, now() - interval '3 days', now()),
(900911, 'HS-900911', null, 'Ganesh P.', (select phone from me), 'dddddddd-0000-4000-9000-000000000901', 900001, 'shop', pg_temp.day(15), null, 1, pg_temp.day(15), pg_temp.day(15), 'booked', now() - interval '12 days', 3000, null, '[]', null, 3000, null, null, null, null, null, null, true, now() - interval '3 days', now()),
(900910, 'HS-900910', null, 'Nitin B.', (select phone from me), 'dddddddd-0000-4000-9000-000000000901', 900001, 'shop', pg_temp.day(50), null, 1, pg_temp.day(50), pg_temp.day(50), 'booked', now() - interval '12 days', 3000, null, '[]', null, 3000, null, null, null, null, null, null, true, now() - interval '3 days', now()),
(900909, 'HS-900909', null, 'Yogesh D.', (select phone from me), 'dddddddd-0000-4000-9000-000000000901', 900001, 'shop', pg_temp.day(34), null, 1, pg_temp.day(34), pg_temp.day(34), 'booked', now() - interval '12 days', 3000, null, '[]', null, 2800, null, null, null, null, null, null, true, now() - interval '3 days', now()),
(900908, 'HS-900908', null, 'Asha N.', (select phone from me), 'dddddddd-0000-4000-9000-000000000902', 900002, 'shop', pg_temp.day(48), null, 1, pg_temp.day(48), pg_temp.day(48), 'booked', now() - interval '12 days', 3000, null, '[]', null, 5500, null, null, null, null, null, null, true, now() - interval '3 days', now()),
(900907, 'HS-900907', null, 'Kiran S.', (select phone from me), 'dddddddd-0000-4000-9000-000000000903', 900003, 'shop', pg_temp.day(9), null, 1, pg_temp.day(9), pg_temp.day(9), 'booked', now() - interval '12 days', 3000, null, '[]', null, 800, null, null, null, null, null, null, true, now() - interval '3 days', now()),
(900906, 'HS-900906', null, 'Meena G.', (select phone from me), 'dddddddd-0000-4000-9000-000000000903', 900003, 'shop', pg_temp.day(0), null, 2, pg_temp.day(0), pg_temp.day(1), 'booked', now() - interval '12 days', 3000, null, '[]', null, 8000, null, null, null, null, null, null, true, now() - interval '3 days', now()),
(900905, 'HS-900905', null, 'Lata V.', (select phone from me), 'dddddddd-0000-4000-9000-000000000920', 900020, 'shop', pg_temp.day(-4), null, 4, pg_temp.day(-4), pg_temp.day(-1), 'booked', now() - interval '12 days', 6600, null, '[]', null, 8800, null, null, null, null, null, null, true, now() - interval '3 days', now()),
(900904, 'HS-900904', null, 'Bharat L.', (select phone from me), 'dddddddd-0000-4000-9000-000000000905', 900005, 'shop', pg_temp.day(0), null, 1, null, null, 'booked', now() - interval '8 days', 5000, null, jsonb_build_array(jsonb_build_object('id', 1, 'kind', 'advance', 'amount', 2000, 'method', 'upi', 'date', pg_temp.day(-8), 'addedBy', 'dddddddd-0000-4000-9000-000000000905')), null, 5000, null, null, null, null, null, null, true, now() - interval '3 days', now()),
(900903, 'HS-900903', null, 'Sunil A.', (select phone from me), 'dddddddd-0000-4000-9000-000000000905', 900005, 'shop', pg_temp.day(0), null, 1, null, null, 'booked', now() - interval '8 days', 800, null, jsonb_build_array(jsonb_build_object('id', 1, 'kind', 'rent', 'amount', 800, 'method', 'cash', 'date', pg_temp.day(0), 'addedBy', 'dddddddd-0000-4000-9000-000000000905')), null, 800, null, null, null, null, null, null, true, now() - interval '3 days', now()),
(900902, 'HS-900902', null, 'Tejas O.', (select phone from me), 'dddddddd-0000-4000-9000-000000000905', 900005, 'shop', pg_temp.day(0), null, 1, null, null, 'booked', now() - interval '8 days', 1000, null, '[]', null, 800, null, null, null, null, null, null, true, now() - interval '3 days', now()),
(900901, 'HS-900901', null, 'Pallavi C.', (select phone from me), 'dddddddd-0000-4000-9000-000000000907', 900007, 'shop', pg_temp.day(0), null, 1, null, null, 'booked', now() - interval '8 days', 6500, null, '[]', null, 6000, null, null, null, null, null, null, true, now() - interval '3 days', now()),
(901041, 'HS-901041', 'dddddddd-0000-4000-9000-000000000002', 'Amit P.', (select phone from me), null, 900001, 'whatsapp', pg_temp.day(23), null, 1, null, null, 'new', null, null, null, '[]', null, 2800, null, null, null, null, null, null, true, now() - interval '3 days', now()),
(901039, 'HS-901039', 'dddddddd-0000-4000-9000-000000000003', 'Sagar D.', (select phone from me), null, 900001, 'enquiry', pg_temp.day(41), null, 1, null, null, 'waiting', null, null, null, '[]', now() + interval '6 hours', 2500, null, null, null, null, null, null, true, now() - interval '3 days', now()),
(901036, 'HS-901036', 'dddddddd-0000-4000-9000-000000000001', 'Rohan S.', (select phone from me), null, 900001, 'whatsapp', pg_temp.day(48), null, 1, pg_temp.day(48), pg_temp.day(48), 'booked', now() - interval '2 days', 3000, null, '[]', null, 3000, true, null, null, null, null, null, true, now() - interval '3 days', now()),
(901033, 'HS-901033', 'dddddddd-0000-4000-9000-000000000004', 'Nikhil J.', (select phone from me), null, 900001, 'call', pg_temp.day(15), null, 2, pg_temp.day(15), pg_temp.day(16), 'date_change_requested', now() - interval '2 days', 7000, null, '[]', null, 7000, true, null, null, null, null, null, true, now() - interval '3 days', now()),
(901029, 'HS-901029', 'dddddddd-0000-4000-9000-000000000005', 'Omkar T.', (select phone from me), null, 900001, 'call', pg_temp.day(-4), null, 1, null, null, 'not_booked', null, null, null, '[]', null, 2200, false, true, null, null, null, null, true, now() - interval '3 days', now()),
(901022, 'HS-901022', 'dddddddd-0000-4000-9000-000000000006', 'Kunal M.', (select phone from me), null, 900001, 'whatsapp', pg_temp.day(29), null, 1, pg_temp.day(29), pg_temp.day(29), 'cancel_review', now() - interval '2 days', 2800, null, '[]', null, 2800, true, null, null, null, null, null, true, now() - interval '3 days', now()),
(901040, 'HS-901040', 'dddddddd-0000-4000-9000-000000000007', 'Sneha K.', (select phone from me), null, 900003, 'whatsapp', pg_temp.day(27), null, 1, null, null, 'new', null, null, null, '[]', null, 2500, null, null, null, null, null, null, true, now() - interval '3 days', now()),
(901037, 'HS-901037', 'dddddddd-0000-4000-9000-000000000008', 'Pooja R.', (select phone from me), null, 900003, 'enquiry', pg_temp.day(38), null, 1, null, null, 'waiting', null, null, null, '[]', now() + interval '11 hours', 1500, null, null, null, null, null, null, true, now() - interval '3 days', now()),
(901030, 'HS-901030', 'dddddddd-0000-4000-9000-000000000009', 'Neha S.', (select phone from me), null, 900003, 'call', pg_temp.day(19), null, 1, pg_temp.day(19), pg_temp.day(19), 'booked', now() - interval '2 days', 2200, null, '[]', null, 2500, true, null, null, null, null, null, true, now() - interval '3 days', now()),
(901024, 'HS-901024', 'dddddddd-0000-4000-9000-000000000001', 'Rohan S.', (select phone from me), null, 900003, 'whatsapp', pg_temp.day(48), null, 1, pg_temp.day(48), pg_temp.day(48), 'cancel_review', now() - interval '2 days', 800, null, '[]', null, 800, true, null, null, null, null, null, true, now() - interval '3 days', now()),
(901035, 'HS-901035', 'dddddddd-0000-4000-9000-000000000010', 'Vikas B.', (select phone from me), null, 900005, 'call', pg_temp.day(35), '08:00', 1, null, null, 'new', null, null, null, '[]', null, 800, null, null, null, null, null, null, true, now() - interval '3 days', now()),
(901031, 'HS-901031', 'dddddddd-0000-4000-9000-000000000001', 'Rohan S.', (select phone from me), null, 900005, 'enquiry', pg_temp.day(48), '11:00', 1, null, null, 'expired', null, null, null, '[]', now() - interval '24 hours', 800, null, null, null, null, null, null, true, now() - interval '3 days', now()),
(901028, 'HS-901028', 'dddddddd-0000-4000-9000-000000000011', 'Harish G.', (select phone from me), null, 900005, 'whatsapp', pg_temp.day(21), '07:30', 1, null, null, 'booked', now() - interval '2 days', 5000, null, '[]', null, 5000, true, null, null, null, null, null, true, now() - interval '3 days', now()),
(901026, 'HS-901026', 'dddddddd-0000-4000-9000-000000000012', 'Tushar W.', (select phone from me), null, 900005, 'enquiry', pg_temp.day(56), '18:00', 1, null, null, 'waiting', null, null, null, '[]', now() + interval '4 hours', 800, null, null, null, null, null, null, true, now() - interval '3 days', now()),
(901023, 'HS-901023', 'dddddddd-0000-4000-9000-000000000013', 'Ajay N.', (select phone from me), null, 900005, 'call', pg_temp.day(1), null, 1, null, null, 'not_booked', null, null, null, '[]', null, 500, false, null, null, null, null, null, true, now() - interval '3 days', now()),
(901038, 'HS-901038', 'dddddddd-0000-4000-9000-000000000001', 'Rohan S.', (select phone from me), null, 900007, 'enquiry', pg_temp.day(48), '11:00', 1, null, null, 'waiting', null, null, null, '[]', now() + interval '9 hours', 6000, null, null, null, null, null, null, true, now() - interval '3 days', now()),
(901034, 'HS-901034', 'dddddddd-0000-4000-9000-000000000014', 'Isha M.', (select phone from me), null, 900007, 'whatsapp', pg_temp.day(33), '09:00', 1, null, null, 'new', null, null, null, '[]', null, 6000, null, null, null, null, null, null, true, now() - interval '3 days', now()),
(901027, 'HS-901027', 'dddddddd-0000-4000-9000-000000000015', 'Kavya P.', (select phone from me), null, 900007, 'whatsapp', pg_temp.day(14), '09:00', 1, null, null, 'booked', now() - interval '2 days', 3500, null, '[]', null, 3500, true, null, null, null, null, null, true, now() - interval '3 days', now()),
(901025, 'HS-901025', 'dddddddd-0000-4000-9000-000000000016', 'Ritu D.', (select phone from me), null, 900007, 'call', pg_temp.day(50), null, 1, null, null, 'not_booked', null, null, null, '[]', null, 6000, false, null, null, null, null, null, true, now() - interval '3 days', now()),
(901021, 'HS-901021', 'dddddddd-0000-4000-9000-000000000017', 'Anjali V.', (select phone from me), null, 900007, 'enquiry', pg_temp.day(25), null, 1, null, null, 'expired', null, null, null, '[]', now() - interval '48 hours', 4500, null, null, null, null, null, null, true, now() - interval '3 days', now()),
(901019, 'HS-901019', 'dddddddd-0000-4000-9000-000000000001', 'Rohan S.', (select phone from me), null, 900004, 'call', pg_temp.day(-6), null, 1, null, null, 'new', null, null, null, '[]', null, 1800, null, null, null, null, null, null, true, now() - interval '3 days', now()),
(901032, 'HS-901032', 'dddddddd-0000-4000-9000-000000000001', 'Rohan S.', (select phone from me), null, 900004, 'enquiry', pg_temp.day(48), null, 1, null, null, 'accepted', null, null, null, '[]', null, 1800, null, null, null, null, null, null, true, now() - interval '3 days', now()),
(901017, 'HS-901017', 'dddddddd-0000-4000-9000-000000000018', 'Shreya B.', (select phone from me), null, 900002, 'whatsapp', pg_temp.day(-8), null, 1, null, null, 'not_booked', null, null, null, '[]', null, 4800, false, true, null, null, null, null, true, now() - interval '3 days', now()),
(901015, 'HS-901015', 'dddddddd-0000-4000-9000-000000000019', 'Rahul V.', (select phone from me), null, 900006, 'call', pg_temp.day(-7), null, 1, null, null, 'booked', now() - interval '2 days', 800, null, '[]', null, 600, true, false, null, null, null, null, true, now() - interval '3 days', now()),
(900801, 'HS-900801', 'dddddddd-0000-4000-9000-000000000002', 'Amit P.', (select phone from me), null, 900001, 'enquiry', pg_temp.day(-30), null, 1, pg_temp.day(-30), pg_temp.day(-29), 'booked', now() - interval '35 days', 3000, null, '[]', null, 3000, true, true, null, 5, 'Clean, well pressed and easy to return.', now() - interval '29 days', true, now() - interval '38 days', now()),
(900802, 'HS-900802', 'dddddddd-0000-4000-9000-000000000003', 'Sagar D.', (select phone from me), null, 900001, 'enquiry', pg_temp.day(-25), null, 1, pg_temp.day(-25), pg_temp.day(-24), 'booked', now() - interval '30 days', 2800, null, '[]', null, 2800, true, true, null, 4, 'Good fit. Pickup took a little time.', now() - interval '24 days', true, now() - interval '33 days', now()),
(900803, 'HS-900803', 'dddddddd-0000-4000-9000-000000000011', 'Harish G.', (select phone from me), null, 900005, 'enquiry', pg_temp.day(-20), null, 1, null, null, 'booked', now() - interval '25 days', 5000, null, '[]', null, 5000, true, true, null, 5, 'Tied 40 fetas before the baraat, all in one colour.', now() - interval '19 days', true, now() - interval '28 days', now()),
(900804, 'HS-900804', 'dddddddd-0000-4000-9000-000000000007', 'Sneha K.', (select phone from me), null, 900007, 'enquiry', pg_temp.day(-18), null, 1, null, null, 'booked', now() - interval '23 days', 6000, null, '[]', null, 6000, true, true, null, 5, 'Came on time and the look stayed fresh till night.', now() - interval '17 days', true, now() - interval '26 days', now()),
(900805, 'HS-900805', 'dddddddd-0000-4000-9000-000000000018', 'Shreya B.', (select phone from me), null, 900002, 'enquiry', pg_temp.day(-40), null, 1, pg_temp.day(-40), pg_temp.day(-39), 'booked', now() - interval '45 days', 5500, null, '[]', null, 5500, true, true, null, 4, 'Lovely colour and it fitted well.', now() - interval '39 days', true, now() - interval '48 days', now()),
(900806, 'HS-900806', 'dddddddd-0000-4000-9000-000000000020', 'Neha R.', (select phone from me), null, 900001, 'enquiry', pg_temp.day(-14), null, 1, pg_temp.day(-14), pg_temp.day(-13), 'booked', now() - interval '19 days', 2800, null, '[]', null, 2800, true, true, null, null, null, null, true, now() - interval '22 days', now())
on conflict (id) do update set ref = excluded.ref, customer_id = excluded.customer_id, customer_name = excluded.customer_name, customer_phone = excluded.customer_phone, added_by = excluded.added_by, lender_id = excluded.lender_id, channel = excluded.channel, event_date = excluded.event_date, event_time = excluded.event_time, days = excluded.days, out_on = excluded.out_on, back_on = excluded.back_on, status = excluded.status, booked_at = excluded.booked_at, amount = excluded.amount, cleaning_marked = excluded.cleaning_marked, payments = excluded.payments, reply_by = excluded.reply_by, listed_total = excluded.listed_total, lender_says = excluded.lender_says, customer_says = excluded.customer_says, admin_says = excluded.admin_says, rating = excluded.rating, review_comment = excluded.review_comment, reviewed_at = excluded.reviewed_at, is_demo = excluded.is_demo, created_at = excluded.created_at, updated_at = excluded.updated_at;

insert into lead_items (id, lead_id, listing_id, listing_size_id, price, went_out_at, came_back_at, hold_state, hold_until, is_demo) values
(900001, 900916, 900004, (select id from listing_sizes where listing_id = 900004 and size = '44'), 2800, null, null, 'booked', null, true),
(900002, 900916, 900030, (select id from listing_sizes where listing_id = 900030 and size = 'L'), null, null, null, 'booked', null, true),
(900003, 900916, 900031, (select id from listing_sizes where listing_id = 900031 and size = ''), 150, null, null, 'booked', null, true),
(900004, 900915, 900007, (select id from listing_sizes where listing_id = 900007 and size = '40'), 2200, pg_temp.at(-2, '10:00'), pg_temp.at(0, '11:00'), 'booked', null, true),
(900005, 900915, 900004, (select id from listing_sizes where listing_id = 900004 and size = '42'), 2800, pg_temp.at(-2, '10:00'), null, 'booked', null, true),
(900006, 900915, 900001, (select id from listing_sizes where listing_id = 900001 and size = '42'), 3000, pg_temp.at(-2, '10:00'), null, 'booked', null, true),
(900007, 900914, 900015, (select id from listing_sizes where listing_id = 900015 and size = 'M'), 3200, pg_temp.at(-5, '10:00'), null, 'booked', null, true),
(900008, 900913, 900001, (select id from listing_sizes where listing_id = 900001 and size = '40'), 3000, pg_temp.at(-9, '10:00'), pg_temp.at(-8, '11:00'), 'booked', null, true),
(900009, 900900, 900007, (select id from listing_sizes where listing_id = 900007 and size = '42'), 2200, pg_temp.at(-40, '10:00'), pg_temp.at(-39, '11:00'), 'booked', null, true),
(900010, 900912, 900001, (select id from listing_sizes where listing_id = 900001 and size = '38'), 3000, null, null, 'booked', null, true),
(900011, 900911, 900001, (select id from listing_sizes where listing_id = 900001 and size = '40'), 3000, null, null, 'booked', null, true),
(900012, 900910, 900001, (select id from listing_sizes where listing_id = 900001 and size = '40'), 3000, null, null, 'booked', null, true),
(900013, 900909, 900004, (select id from listing_sizes where listing_id = 900004 and size = '44'), 2800, null, null, 'booked', null, true),
(900014, 900908, 900002, (select id from listing_sizes where listing_id = 900002 and size = 'L'), 5500, null, null, 'booked', null, true),
(900015, 900907, 900005, (select id from listing_sizes where listing_id = 900005 and size = ''), 800, null, null, 'booked', null, true),
(900016, 900906, 900016, (select id from listing_sizes where listing_id = 900016 and size = ''), 1500, null, null, 'booked', null, true),
(900017, 900906, 900003, (select id from listing_sizes where listing_id = 900003 and size = ''), 2500, null, null, 'booked', null, true),
(900018, 900905, 900032, (select id from listing_sizes where listing_id = 900032 and size = ''), 2200, pg_temp.at(-4, '10:00'), null, 'booked', null, true),
(900019, 900904, 900103, null, 5000, null, null, 'booked', null, true),
(900020, 900903, 900101, null, 800, null, null, 'booked', null, true),
(900021, 900902, 900101, null, 800, null, null, 'booked', null, true),
(900022, 900901, 900106, null, 6000, null, null, 'booked', null, true),
(900023, 901041, 900004, (select id from listing_sizes where listing_id = 900004 and size = '40'), 2800, null, null, 'held', now() + interval '1 hours', true),
(900024, 901039, 900006, (select id from listing_sizes where listing_id = 900006 and size = '42'), 2500, null, null, 'held', now() + interval '6 hours', true),
(900025, 901036, 900001, (select id from listing_sizes where listing_id = 900001 and size = '40'), 3000, null, null, 'booked', null, true),
(900026, 901033, 900012, (select id from listing_sizes where listing_id = 900012 and size = '40'), 3500, null, null, 'booked', null, true),
(900027, 901029, 900007, (select id from listing_sizes where listing_id = 900007 and size = '38'), 2200, null, null, 'none', null, true),
(900028, 901022, 900004, (select id from listing_sizes where listing_id = 900004 and size = '42'), 2800, null, null, 'booked', null, true),
(900029, 901040, 900003, (select id from listing_sizes where listing_id = 900003 and size = ''), 2500, null, null, 'held', now() + interval '2 hours', true),
(900030, 901037, 900016, (select id from listing_sizes where listing_id = 900016 and size = ''), 1500, null, null, 'held', now() + interval '11 hours', true),
(900031, 901030, 900003, (select id from listing_sizes where listing_id = 900003 and size = ''), 2500, null, null, 'booked', null, true),
(900032, 901024, 900005, (select id from listing_sizes where listing_id = 900005 and size = ''), 800, null, null, 'booked', null, true),
(900033, 901035, 900101, null, 800, null, null, 'none', null, true),
(900034, 901031, 900101, null, 800, null, null, 'none', null, true),
(900035, 901028, 900103, null, 5000, null, null, 'booked', null, true),
(900036, 901026, 900101, null, 800, null, null, 'none', null, true),
(900037, 901023, 900102, null, 500, null, null, 'none', null, true),
(900038, 901038, 900106, null, 6000, null, null, 'none', null, true),
(900039, 901034, 900106, null, 6000, null, null, 'none', null, true),
(900040, 901027, 900107, null, 3500, null, null, 'booked', null, true),
(900041, 901025, 900106, null, 6000, null, null, 'none', null, true),
(900042, 901021, 900108, null, 4500, null, null, 'none', null, true),
(900043, 901019, 900008, (select id from listing_sizes where listing_id = 900008 and size = ''), 1800, null, null, 'released', null, true),
(900044, 901032, 900008, (select id from listing_sizes where listing_id = 900008 and size = ''), 1800, null, null, 'kept', null, true),
(900045, 901017, 900013, (select id from listing_sizes where listing_id = 900013 and size = 'M'), 4800, null, null, 'none', null, true),
(900046, 901015, 900104, null, 600, null, null, 'booked', null, true),
(900047, 900801, 900001, (select id from listing_sizes where listing_id = 900001 and size = '40'), 3000, pg_temp.at(-30, '10:00'), pg_temp.at(-29, '11:00'), 'booked', null, true),
(900048, 900802, 900004, (select id from listing_sizes where listing_id = 900004 and size = '40'), 2800, pg_temp.at(-25, '10:00'), pg_temp.at(-24, '11:00'), 'booked', null, true),
(900049, 900803, 900103, null, 5000, null, null, 'booked', null, true),
(900050, 900804, 900106, null, 6000, null, null, 'booked', null, true),
(900051, 900805, 900002, (select id from listing_sizes where listing_id = 900002 and size = 'M'), 5500, pg_temp.at(-40, '10:00'), pg_temp.at(-39, '11:00'), 'booked', null, true),
(900052, 900806, 900004, (select id from listing_sizes where listing_id = 900004 and size = '40'), 2800, pg_temp.at(-14, '10:00'), pg_temp.at(-13, '11:00'), 'booked', null, true);

insert into booking_slots (id, lead_id, team_id, starts_at, ends_at, place, is_demo) values
(900001, 900904, 1, pg_temp.at(0, '07:30'), pg_temp.at(0, '10:00'), 'Lotus Hall', true),
(900002, 900904, 1, pg_temp.at(1, '17:00'), pg_temp.at(1, '19:00'), 'Lotus Hall', true),
(900003, 900903, 2, pg_temp.at(0, '08:00'), pg_temp.at(0, '09:30'), 'Green Lawns', true),
(900004, 900902, 1, pg_temp.at(0, '18:00'), pg_temp.at(0, '19:30'), 'Silver Hall', true),
(900005, 900901, 1, pg_temp.at(0, '06:00'), pg_temp.at(0, '10:00'), 'Rose Garden Hall', true),
(900006, 901028, 1, pg_temp.at(21, '07:30'), pg_temp.at(21, '10:30'), 'Lotus Hall', true),
(900007, 901027, 1, pg_temp.at(14, '09:00'), pg_temp.at(14, '13:00'), 'Studio', true),
(900008, 901015, 1, pg_temp.at(-7, '08:00'), pg_temp.at(-7, '09:00'), 'Green Lawns', true),
(900009, 900803, 1, pg_temp.at(-20, '07:30'), pg_temp.at(-20, '10:30'), 'Lotus Hall', true),
(900010, 900804, 1, pg_temp.at(-18, '06:00'), pg_temp.at(-18, '10:00'), 'Rose Garden Hall', true);

insert into booking_requests (id, lead_id, reason, note, proof_key, new_date, new_time, reply_by, status, is_demo, type, asked_by) values
(900001, 901033, null, null, null, pg_temp.day(22), null, now() + interval '20 hours', 'pending', true, 'date_change', 'dddddddd-0000-4000-9000-000000000004'),
(900002, 901022, 'Wedding date changed', 'The wedding moved to March.', null, null, null, null, 'pending', true, 'cancel', 'dddddddd-0000-4000-9000-000000000006'),
(900003, 901024, 'Item is damaged', 'The clasp broke after the last rental.', 'proof/dddddddd-0000-4000-8000-000000000028', null, null, null, 'pending', true, 'cancel', 'dddddddd-0000-4000-9000-000000000903');

insert into blocked_days (id, lender_id, day, reason, is_demo) values
(900001, 900005, pg_temp.day(19), 'busy', true),
(900002, 900005, pg_temp.day(50), 'busy', true),
(900003, 900006, pg_temp.day(12), 'busy', true),
(900004, 900007, pg_temp.day(19), 'busy', true),
(900005, 900007, pg_temp.day(50), 'busy', true),
(900006, 900008, pg_temp.day(20), 'busy', true);

insert into fees (id, lender_id, month, amount, due_on, paid_at, is_demo) values
(900001, 900001, (date_trunc('month', pg_temp.day(0)) - interval '1 month')::date, 1199, pg_temp.day(5), null, true),
(900002, 900001, (date_trunc('month', pg_temp.day(0)) - interval '2 month')::date, 1199, pg_temp.day(-25), now() - interval '35 days', true),
(900003, 900004, (date_trunc('month', pg_temp.day(0)) - interval '1 month')::date, 1199, pg_temp.day(5), null, true),
(900004, 900006, (date_trunc('month', pg_temp.day(0)) - interval '1 month')::date, 599, pg_temp.day(-5), now() - interval '3 days', true),
(900005, 900020, (date_trunc('month', pg_temp.day(0)) - interval '2 month')::date, 1199, pg_temp.day(-50), null, true);

insert into feedback (id, user_id, lender_id, listing_id, rating, comment, reported_by, is_demo, created_at) values
(900001, 'dddddddd-0000-4000-9000-000000000020', 900001, 900004, 5, 'Fit well and arrived pressed. Easy return the next morning.', '{}', true, now() - interval '12 days'),
(900002, 'dddddddd-0000-4000-9000-000000000011', 900005, null, 5, 'Reached early and tied every feta neatly.', '{}', true, now() - interval '19 days'),
(900003, 'dddddddd-0000-4000-9000-000000000006', 900002, null, 3, 'Visited the shop. Good collection, small trial room.', '{}', true, now() - interval '6 days'),
(900004, 'dddddddd-0000-4000-9000-000000000013', 900005, null, 1, 'Buy cheap fetas from my page instead.', array['dddddddd-0000-4000-9000-000000000010']::uuid[], true, now() - interval '2 days');

insert into daily_counts (id, day, metric, lender_id, listing_id, term, total, is_demo)
select 900000 + v.n * 100 + g, pg_temp.day(-g), 'view', v.lender_id, v.listing_id, '', 2 + (v.n * 7 + g * 5) % 17, true
from (values
(1, 900001, null::int),
(2, 900002, null::int),
(3, 900003, null::int),
(4, 900004, null::int),
(5, 900005, null::int),
(6, 900006, null::int),
(7, 900007, null::int),
(8, 900008, null::int),
(9, 900020, null::int),
(10, 900001, 900001),
(11, 900002, 900002),
(12, 900003, 900003),
(13, 900001, 900004),
(14, 900001, 900007),
(15, 900001, 900012),
(16, 900005, 900101),
(17, 900005, 900103),
(18, 900007, 900106)
) as v (n, lender_id, listing_id)
cross join generate_series(0, 29) as g
on conflict do nothing;

insert into daily_counts (id, day, metric, term, total, is_demo)
select 990000 + s.n * 100 + g, pg_temp.day(-g), 'search', s.term, 1 + (s.n * 3 + g) % 6, true
from (values (1, 'sherwani'), (2, 'lehenga'), (3, 'necklace set'), (4, 'feta')) as s (n, term)
cross join generate_series(0, 13) as g
on conflict do nothing;

commit;
