-- DEMO DATA. Brands are invented; every product name ends in "(Demo)" and has is_demo = true.
-- Prices, GST rates, HSN codes and schedules are samples: have your pharmacist and accountant set the real ones.
-- Safe to run more than once.
begin;
-- Demo ids are derived from the slug, so rebuilding the database doesn't invalidate cached pages.
create extension if not exists "uuid-ossp" with schema extensions;

insert into public.store_settings (address, state, state_code, phone, whatsapp, email, map_url, hours,
  drug_licence_no, gstin, pharmacist_name, pharmacist_reg_no, is_placeholder)
values ('[Shop address], New Delhi 110001', 'Delhi', '07', '+910000000000', '910000000000', 'hello@example.com',
  'https://maps.google.com/?q=New+Delhi+110001',
  '[{"days":"Mon-Sat","open":"09:00","close":"21:30"},{"days":"Sun","open":"10:00","close":"14:00"}]',
  '[DRUG LICENCE NO.]', '[GSTIN]', '[PHARMACIST NAME]', '[REGISTRATION NO.]', true)
on conflict (id) do nothing;

insert into public.categories (id, slug, name, name_hi, description, description_hi, sort) select extensions.uuid_generate_v5(extensions.uuid_ns_url(), 'vaidora/category/' || slug), v.* from (values
  ('everyday-care', 'Everyday Care', 'रोज़मर्रा की देखभाल', 'Common needs for the home shelf', 'घर में रखने की आम ज़रूरतें', 1),
  ('vitamins', 'Vitamins', 'विटामिन', 'Vitamins, minerals and nutrition', 'विटामिन, मिनरल और पोषण', 2),
  ('baby-care', 'Baby Care', 'शिशु देखभाल', 'Gentle basics for little ones', 'छोटे बच्चों के लिए कोमल चीज़ें', 3),
  ('skin-care', 'Skin Care', 'त्वचा की देखभाल', 'Cleansers, creams and sun care', 'क्लींज़र, क्रीम और सन केयर', 4),
  ('devices', 'Devices', 'उपकरण', 'Home health monitors and supports', 'घर पर जाँच के उपकरण और सपोर्ट', 5),
  ('first-aid', 'First Aid', 'प्राथमिक उपचार', 'Dressings and antiseptics', 'पट्टियाँ और एंटीसेप्टिक', 6),
  ('prescription', 'Prescription Medicines', 'प्रिस्क्रिप्शन दवाएँ', 'Supplied after a pharmacist checks your prescription', 'फ़ार्मासिस्ट द्वारा प्रिस्क्रिप्शन जाँचने के बाद', 7)) v(slug, name, name_hi, description, description_hi, sort)
on conflict (slug) do nothing;

insert into public.brands (id, slug, name) select extensions.uuid_generate_v5(extensions.uuid_ns_url(), 'vaidora/brand/' || slug), slug, name from (values
  ('zelvora', 'Zelvora'), ('marunex', 'Marunex'), ('kivanta', 'Kivanta'),
  ('tulwick', 'Tulwick'), ('ombrixa', 'Ombrixa'), ('praxeta', 'Praxeta')) v(slug, name)
on conflict (slug) do nothing;

create temp table s (slug text, name text, brand text, cat text, salts text, form text, pack text, sched text,
  mrp int, price int, gst numeric, hsn text, kind text, colour text, featured boolean) on commit drop;
insert into s values
-- Everyday care
('zelvora-paracetamol-500','Zelvora Paracetamol 500','zelvora','everyday-care','Paracetamol|500 mg','tablet','Strip of 15 tablets','OTC',2100,1890,5,'3004','strip','#0084D6',true),
('marunex-paracetamol-500','Marunex Paracetamol 500','marunex','everyday-care','Paracetamol|500 mg','tablet','Strip of 10 tablets','OTC',1600,1500,5,'3004','strip','#E5401B',false),
('kivanta-antacid-gel','Kivanta Antacid Gel Mint','kivanta','everyday-care','Aluminium Hydroxide|250 mg/5 ml;Magnesium Hydroxide|250 mg/5 ml','syrup','Bottle of 170 ml','OTC',13500,12150,5,'3004','bottle','#00A562',true),
('zelvora-ors-orange','Zelvora ORS Orange','zelvora','everyday-care','Oral Rehydration Salts|21.8 g','sachet','Box of 5 sachets','OTC',11000,10200,5,'3004','box','#FF8A1F',true),
('tulwick-herbal-lozenges','Tulwick Honey Ginger Lozenges','tulwick','everyday-care','','lozenge','Box of 20 lozenges','OTC',9500,8900,5,'3004','box','#F2A100',false),
('marunex-pain-balm','Marunex Warming Balm','marunex','everyday-care','Menthol|5% w/w;Methyl Salicylate|15% w/w','balm','Tube of 30 g','OTC',12000,10800,5,'3004','tube','#D6246E',false),
('praxeta-hand-sanitiser','Praxeta Hand Sanitiser','praxeta','everyday-care','Ethyl Alcohol|70% v/v','gel','Bottle of 200 ml','OTC',10000,8500,18,'3808','bottle','#00A3B4',false),
-- Vitamins
('kivanta-vitamin-c-500','Kivanta Vitamin C 500 Chewable','kivanta','vitamins','Ascorbic Acid|500 mg','tablet','Bottle of 60 tablets','OTC',24000,20900,5,'3004','bottle','#FFB000',true),
('zelvora-vitamin-c-500','Zelvora Vitamin C 500','zelvora','vitamins','Ascorbic Acid|500 mg','tablet','Strip of 15 tablets','OTC',6500,5900,5,'3004','strip','#FF7A1A',false),
('kivanta-calcium-d3','Kivanta Calcium + D3','kivanta','vitamins','Calcium Carbonate|1250 mg;Vitamin D3|250 IU','tablet','Bottle of 60 tablets','OTC',32000,28500,5,'3004','bottle','#3B8BEB',false),
('tulwick-multivitamin','Tulwick Daily Multivitamin','tulwick','vitamins','','tablet','Bottle of 90 tablets','OTC',54000,47900,5,'2106','bottle','#4CAF2E',false),
('praxeta-omega-3','Praxeta Omega 3 Softgels','praxeta','vitamins','Omega-3 Fatty Acids|1000 mg','capsule','Bottle of 60 capsules','OTC',69900,59900,5,'2106','bottle','#1166D8',false),
('marunex-zinc-50','Marunex Zinc 50','marunex','vitamins','Zinc Gluconate|50 mg','tablet','Strip of 15 tablets','OTC',9900,8900,5,'2106','strip','#5B7486',false),
-- Baby care
('ombrixa-baby-lotion','Ombrixa Baby Lotion','ombrixa','baby-care','','lotion','Bottle of 200 ml','OTC',22500,19900,5,'3304','bottle','#4DB8E8',true),
('ombrixa-baby-wash','Ombrixa Baby Wash','ombrixa','baby-care','','wash','Bottle of 200 ml','OTC',24900,22400,5,'3401','bottle','#52C48A',false),
('ombrixa-nappy-cream','Ombrixa Nappy Cream','ombrixa','baby-care','Zinc Oxide|10% w/w','cream','Tube of 50 g','OTC',17500,15700,5,'3304','tube','#FF7FA3',false),
('tulwick-baby-wipes','Tulwick Water Wipes','tulwick','baby-care','','wipes','Box of 72 wipes','OTC',19900,16900,18,'3401','box','#2FA9D9',false),
('praxeta-nasal-saline-infant','Praxeta Infant Saline Drops','praxeta','baby-care','Sodium Chloride|0.65% w/v','drops','Bottle of 20 ml','OTC',7800,7200,5,'3004','bottle','#2979E0',false),
-- Skin care
('ombrixa-gentle-cleanser','Ombrixa Gentle Cleanser','ombrixa','skin-care','','cleanser','Bottle of 150 ml','OTC',34900,29900,18,'3304','bottle','#12B39A',true),
('ombrixa-sunscreen-50','Ombrixa Sunscreen SPF 50','ombrixa','skin-care','','cream','Tube of 50 g','OTC',49900,42900,18,'3304','tube','#FFA91F',false),
('kivanta-urea-cream','Kivanta Urea Cream 10%','kivanta','skin-care','Urea|10% w/w','cream','Tube of 60 g','OTC',28000,25200,18,'3304','tube','#009E8E',false),
('tulwick-aloe-gel','Tulwick Aloe Gel','tulwick','skin-care','','gel','Tube of 100 g','OTC',18000,14900,18,'3304','tube','#2FB457',false),
('marunex-calamine','Marunex Calamine Lotion','marunex','skin-care','Calamine|8% w/v;Zinc Oxide|8% w/v','lotion','Bottle of 100 ml','OTC',14500,13200,5,'3004','bottle','#F0608A',false),
-- Devices
('praxeta-digital-thermometer','Praxeta Digital Thermometer','praxeta','devices','','device','1 thermometer','OTC',29900,22900,5,'9025','device','#00A562',true),
('praxeta-bp-monitor','Praxeta Upper Arm BP Monitor','praxeta','devices','','device','1 monitor with cuff','OTC',249900,189900,5,'9018','device','#1C6FE0',false),
('praxeta-pulse-oximeter','Praxeta Pulse Oximeter','praxeta','devices','','device','1 oximeter','OTC',149900,109900,5,'9018','device','#3A86FF',false),
('praxeta-glucose-meter','Praxeta Glucose Meter Kit','praxeta','devices','','device','1 meter and 25 strips','OTC',129900,99900,5,'9027','device','#F04E2C',false),
('marunex-steam-inhaler','Marunex Steam Inhaler','marunex','devices','','device','1 inhaler','OTC',59900,44900,5,'9019','device','#1FA2D6',false),
-- First aid
('marunex-povidone-ointment','Marunex Povidone Iodine 5%','marunex','first-aid','Povidone Iodine|5% w/w','ointment','Tube of 20 g','OTC',7400,6700,5,'3004','tube','#D93A12',true),
('zelvora-antiseptic-liquid','Zelvora Antiseptic Liquid','zelvora','first-aid','Chloroxylenol|4.8% w/v','liquid','Bottle of 250 ml','OTC',14900,13400,5,'3004','bottle','#D97A00',false),
('tulwick-adhesive-bandages','Tulwick Adhesive Bandages','tulwick','first-aid','','dressing','Box of 50 strips','OTC',12000,9900,5,'3005','box','#FF9A3D',false),
('tulwick-crepe-bandage','Tulwick Crepe Bandage 8 cm','tulwick','first-aid','','dressing','Box of 1 roll','OTC',21000,18500,5,'3005','box','#F27F5B',false),
('tulwick-sterile-gauze','Tulwick Sterile Gauze Pads','tulwick','first-aid','','dressing','Box of 25 pads','OTC',15000,13500,5,'3005','box','#16B39A',false),
-- Prescription only
('zelvora-amoxicillin-500','Zelvora Amoxicillin 500','zelvora','prescription','Amoxicillin|500 mg','capsule','Strip of 10 capsules','H',10500,9900,5,'3004','strip','#D11F4A',false),
('marunex-amoxicillin-500','Marunex Amoxicillin 500','marunex','prescription','Amoxicillin|500 mg','capsule','Strip of 10 capsules','H',9200,8800,5,'3004','strip','#2A63D6',false),
('kivanta-metformin-500','Kivanta Metformin 500','kivanta','prescription','Metformin|500 mg','tablet','Strip of 15 tablets','H',4200,3900,5,'3004','strip','#00958A',false),
('zelvora-amlodipine-5','Zelvora Amlodipine 5','zelvora','prescription','Amlodipine|5 mg','tablet','Strip of 15 tablets','H',4800,4400,5,'3004','strip','#0077B8',false),
('kivanta-cefixime-200','Kivanta Cefixime 200','kivanta','prescription','Cefixime|200 mg','tablet','Strip of 10 tablets','H1',11800,11200,5,'3004','strip','#E0601A',false),
('marunex-levofloxacin-500','Marunex Levofloxacin 500','marunex','prescription','Levofloxacin|500 mg','tablet','Strip of 10 tablets','H1',9800,9300,5,'3004','strip','#0B7FB5',false),
('praxeta-methylphenidate-10','Praxeta Methylphenidate 10','praxeta','prescription','Methylphenidate|10 mg','tablet','Strip of 10 tablets','X',18000,18000,5,'3004','strip','#52606B',false);

insert into public.salts (name)
  select distinct split_part(x, '|', 1) from s, unnest(string_to_array(s.salts, ';')) x where s.salts <> ''
on conflict (name) do nothing;

insert into public.products (id, slug, name, brand_id, category_id, manufacturer, composition, form, pack_size, schedule,
  mrp, price, gst_rate, hsn, storage, storage_hi, usage_info, usage_info_hi, pack_type_3d, label_colour, is_featured, is_demo)
select extensions.uuid_generate_v5(extensions.uuid_ns_url(), 'vaidora/product/' || s.slug), s.slug, s.name || ' (Demo)', b.id, c.id, b.name || ' Demo Labs, India',
  nullif(replace(replace(s.salts, '|', ' '), ';', ' + '), ''), s.form, s.pack, s.sched::public.drug_schedule,
  s.mrp, s.price, s.gst, s.hsn,
  case when s.form = 'device' then 'Keep clean and dry.' else 'Store in a cool, dry place below 30°C, away from sunlight. Keep out of reach of children.' end,
  case when s.form = 'device' then 'साफ़ और सूखा रखें।' else '30°C से कम तापमान पर ठंडी, सूखी जगह में, धूप से दूर रखें। बच्चों की पहुँच से दूर रखें।' end,
  case when s.sched <> 'OTC' then 'Take only as prescribed by your doctor. Do not share this medicine or stop it early without asking them.'
       when s.form = 'device' then 'Read the instruction booklet before first use. Readings at home do not replace a medical check.'
       else 'Read the label and leaflet before use. If you are pregnant, unwell or taking other medicines, ask a pharmacist first.' end,
  case when s.sched <> 'OTC' then 'केवल डॉक्टर के बताए अनुसार लें। यह दवा किसी और को न दें और डॉक्टर से पूछे बिना बंद न करें।'
       when s.form = 'device' then 'पहली बार इस्तेमाल से पहले निर्देश पुस्तिका पढ़ें। घर की रीडिंग डॉक्टर की जाँच की जगह नहीं लेती।'
       else 'इस्तेमाल से पहले लेबल और पर्चा पढ़ें। गर्भावस्था, बीमारी या दूसरी दवाओं के साथ लेने से पहले फ़ार्मासिस्ट से पूछें।' end,
  s.kind::public.pack_type, s.colour, s.featured, true
from s join public.brands b on b.slug = s.brand join public.categories c on c.slug = s.cat
on conflict (slug) do nothing;

insert into public.product_salts (product_id, salt_id, strength)
select p.id, sa.id, split_part(x, '|', 2)
from s cross join unnest(string_to_array(s.salts, ';')) x
join public.products p on p.slug = s.slug join public.salts sa on sa.name = split_part(x, '|', 1)
where s.salts <> '' on conflict do nothing;

-- Two batches each. The first set covers the 30/60/90 day alerts and one already expired batch.
with n as (select p.id, p.mrp, p.price, p.slug, row_number() over (order by p.slug) as i from public.products p join s on s.slug = p.slug),
b as (
  insert into public.batches (product_id, batch_no, expiry, mrp, qty_on_hand)
  select id, 'DEMO-A' || lpad(i::text, 3, '0'),
    private.today() + case when slug = 'marunex-zinc-50' then -10 when i % 10 = 1 then 25 when i % 10 = 4 then 50 when i % 10 = 7 then 80 else 240 end::int,
    mrp, 20 from n
  union all
  select id, 'DEMO-B' || lpad(i::text, 3, '0'), private.today() + 540, mrp, case when i % 9 = 0 then 4 else 40 end
  from n where slug not in ('marunex-zinc-50', 'marunex-steam-inhaler')
  on conflict (product_id, batch_no) do nothing returning id, product_id
)
insert into public.batch_costs (batch_id, purchase_price) select b.id, (n.price * 0.72)::int from b join n on n.id = b.product_id;

insert into public.delivery_pincodes (pincode, area, fee, free_above, eta_days, cod_allowed) values
  ('110001', 'Connaught Place (sample)', 3000, 50000, 1, true),
  ('110003', 'Lodhi Road (sample)', 3000, 50000, 1, true),
  ('110016', 'Hauz Khas (sample)', 4000, 70000, 1, true),
  ('110092', 'Laxmi Nagar (sample)', 5000, 90000, 2, false)
on conflict (pincode) do nothing;

insert into public.coupons (code, type, value, min_subtotal, max_discount)
values ('DEMO10', 'percent', 10, 30000, 10000) on conflict (code) do nothing;

insert into public.faqs (question, question_hi, answer, answer_hi, sort)
select * from (values
  ('Do I need a prescription?', 'क्या मुझे प्रिस्क्रिप्शन चाहिए?', 'Items marked "Rx required" need a valid prescription. A registered pharmacist checks it before we confirm your order.', '"Rx ज़रूरी" वाली दवाओं के लिए मान्य प्रिस्क्रिप्शन चाहिए। ऑर्डर पक्का होने से पहले पंजीकृत फ़ार्मासिस्ट उसकी जाँच करते हैं।', 1),
  ('Why can''t I buy some medicines online?', 'कुछ दवाएँ ऑनलाइन क्यों नहीं मिलतीं?', 'We never sell Schedule X medicines online. Please visit the store with your prescription.', 'हम शेड्यूल X दवाएँ ऑनलाइन नहीं बेचते। कृपया प्रिस्क्रिप्शन लेकर स्टोर पर आएँ।', 2),
  ('Who can see my prescription?', 'मेरा प्रिस्क्रिप्शन कौन देख सकता है?', 'Only you, our pharmacists and the store owner.', 'केवल आप, हमारे फ़ार्मासिस्ट और स्टोर के मालिक।', 3)
) v where not exists (select 1 from public.faqs);
commit;
