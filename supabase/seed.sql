-- ============================================================================
-- AFROCOMICS N2 — Données synthétiques de test (100 % marquées is_demo = true)
-- À PURGER INTÉGRALEMENT avant le passage en N3 (Commercialisable) :
--   DELETE FROM public.work_pages WHERE is_demo = true;
--   DELETE FROM public.work_chapters WHERE is_demo = true;
--   DELETE FROM public.works WHERE is_demo = true;
--   DELETE FROM public.creators WHERE is_demo = true;
-- ============================================================================

insert into public.creators (id, display_name, bio, city, country, avatar_url, accent_hex, status, is_demo)
values
  ('11111111-1111-4111-8111-000000000001', 'Nafi Sarr', 'Basée à Dakar, elle imagine des récits de science-fiction solaire et d’action rythmés par l’architecture côtière.', 'Dakar', 'Sénégal', '/artworks/cover-niani.jpg', '#FF5336', 'published', true),
  ('11111111-1111-4111-8111-000000000002', 'Kofi Armah', 'Illustrateur à Accra passionné de mythes célestes, de combats chorégraphiés et de grandes fresques fantastiques.', 'Accra', 'Ghana', '/artworks/cover-tambour.jpg', '#F5B82E', 'published', true),
  ('11111111-1111-4111-8111-000000000003', 'Amara Diop', 'Autrice installée à Cotonou, spécialisée dans les récits d’aventure lumineux inspirés des lagunes et voyages.', 'Cotonou', 'Bénin', '/artworks/cover-sable.jpg', '#25C4A4', 'published', true),
  ('11111111-1111-4111-8111-000000000004', 'Zuri Nwosu', 'Dessinatrice à Lagos oscillant entre récits d’action nocturnes ultra-dynamiques et comédies spatiales décalées.', 'Lagos', 'Nigeria', '/artworks/cover-gardienne.jpg', '#1ED2A0', 'published', true),
  ('11111111-1111-4111-8111-000000000005', 'Aïcha Kaboré', 'Depuis Ouagadougou, elle explore le fantastique nocturne, les jeux d’ombres et les contes contemporains.', 'Ouagadougou', 'Burkina Faso', '/artworks/cover-carnaval.jpg', '#B56BFF', 'published', true),
  ('11111111-1111-4111-8111-000000000006', 'Sira Diallo', 'Basée à Porto-Novo, elle tisse des récits fantastiques riches en architecture ancienne et mondes parallèles.', 'Porto-Novo', 'Bénin', '/artworks/cover-palais.jpg', '#E5533D', 'published', true),
  ('11111111-1111-4111-8111-000000000007', 'Tunde Okafor', 'Scénariste et dessinateur de science-fiction urbaine, passionné de mégapoles futuristes et d’enquêtes nocturnes.', 'Lagos', 'Nigeria', '/artworks/cover-train.jpg', '#38BDF8', 'published', true),
  ('11111111-1111-4111-8111-000000000008', 'Idrissa Traoré', 'Créateur installé à Niamey, amoureux des grands horizons du Sahel et des aventures poétiques.', 'Niamey', 'Niger', '/artworks/cover-nuages.jpg', '#60A5FA', 'published', true),
  ('11111111-1111-4111-8111-000000000009', 'Lina Mensah', 'À Abidjan, elle dessine des romances sensibles au crépuscule et des récits d’amitié urbaine.', 'Abidjan', 'Côte d’Ivoire', '/artworks/cover-lucioles.jpg', '#F472B6', 'published', true)
on conflict (id) do nothing;

insert into public.works (
  id, slug, creator_id, title, creator_name, genre, summary, cover_url, accent_hex,
  pricing_model, price_cents, subscription_cadence, status, first_approved_at,
  popularity_rank, is_featured, is_demo, published_at
)
values
  ('22222222-2222-4222-8222-000000000001', 'les-jardins-de-niani', '11111111-1111-4111-8111-000000000001', 'Les Jardins de Niani', 'Nafi Sarr', 'Science-fiction', 'Aya découvre que les jardins suspendus bioluminescents de sa ville conservent la mémoire de ceux qui y ont vécu. Quand des drones menacent le grand baobab céleste, elle doit réveiller la voix des racines.', '/artworks/cover-niani.jpg', '#FF5336', 'subscription', 299, 'daily-1', 'published', now(), 1, true, true, now()),
  ('22222222-2222-4222-8222-000000000002', 'le-tambour-des-etoiles', '11111111-1111-4111-8111-000000000002', 'Le Tambour des étoiles', 'Kofi Armah', 'Fantasy', 'Quand un tambour ancien resurgit dans l’atelier de Kweku, la nuit s’embrase de constellations dorées. Chaque rythme ouvre un passage vers un royaume céleste oublié.', '/artworks/cover-tambour.jpg', '#F5B82E', 'purchase', 399, 'daily-1', 'published', now(), 2, true, true, now()),
  ('22222222-2222-4222-8222-000000000003', 'sable-et-lumiere', '11111111-1111-4111-8111-000000000003', 'Sable et lumière', 'Amara Diop', 'Aventure', 'Awa et Fanta pensent connaître chaque chenal et chaque maison sur pilotis de leur lagune. Une carte mystérieuse les entraîne pourtant dans une chasse au trésor qui révèle le secret de leur grand-mère.', '/artworks/cover-sable.jpg', '#25C4A4', 'free', 0, 'unlimited', 'published', now(), 3, true, true, now()),
  ('22222222-2222-4222-8222-000000000004', 'la-gardienne-du-marche', '11111111-1111-4111-8111-000000000004', 'La Gardienne du marché', 'Zuri Nwosu', 'Action', 'Chaque soir, Ada bondit au-dessus des allées illuminées pour repousser des créatures d’ombre invisibles aux passants. Le jour où son pouvoir attire des chasseurs rivaux, elle doit choisir son camp.', '/artworks/cover-gardienne.jpg', '#1ED2A0', 'purchase', 499, 'daily-1', 'published', now(), 4, true, true, now()),
  ('22222222-2222-4222-8222-000000000005', 'kora-contre-l-orage', '11111111-1111-4111-8111-000000000001', 'Kora contre l’orage', 'Nafi Sarr', 'Action', 'Chaque fréquence dessine une arme de lumière autour de Kora. Lorsqu’une tempête colossale menace d’engloutir la côte, elle devient le seul rempart de sa ville.', '/artworks/cover-kora.jpg', '#38BDF8', 'subscription', 299, 'unlimited', 'published', now(), 5, true, true, now()),
  ('22222222-2222-4222-8222-000000000006', 'le-palais-des-reflets', '11111111-1111-4111-8111-000000000006', 'Le Palais des reflets', 'Sira Diallo', 'Fantasy', 'En franchissant les portes scellées du vieux palais, Nènè découvre des miroirs de bronze ouvrant sur des mondes parallèles. Un seul chemin ramène chez elle — mais lequel mérite d’exister ?', '/artworks/cover-palais.jpg', '#E5533D', 'purchase', 399, 'daily-1', 'published', now(), 6, false, true, now()),
  ('22222222-2222-4222-8222-000000000007', 'apres-le-dernier-train', '11111111-1111-4111-8111-000000000007', 'Après le dernier train', 'Tunde Okafor', 'Science-fiction', 'Sola monte à bord du dernier maglev de minuit pour retrouver son frère disparu. Chaque station dévoile un étage interdit de la métropole et un indice explosif.', '/artworks/cover-train.jpg', '#38BDF8', 'purchase', 499, 'daily-1', 'published', now(), 7, false, true, now()),
  ('22222222-2222-4222-8222-000000000008', 'le-carnaval-des-ombres', '11111111-1111-4111-8111-000000000005', 'Le Carnaval des ombres', 'Aïcha Kaboré', 'Fantasy', 'Kadi remarque que son ombre ne lui obéit plus. Lanterne au poing, elle plonge au cœur d’une fête féerique où chaque masque dissimule une créature prête à négocier son nom.', '/artworks/cover-carnaval.jpg', '#B56BFF', 'purchase', 499, 'daily-1', 'published', now(), 8, false, true, now()),
  ('22222222-2222-4222-8222-000000000009', 'gombo-galaxy', '11111111-1111-4111-8111-000000000004', 'Gombo Galaxy', 'Zuri Nwosu', 'Humour', 'À bord de sa cantine orbitale, Bisi enflamme son wok pour impressionner les gourmets de toute la galaxie. L’arrivée d’un critique intergalactique redouté transforme son service en chaos hilarant.', '/artworks/cover-gombo.jpg', '#F5B82E', 'free', 0, 'unlimited', 'published', now(), 9, false, true, now()),
  ('22222222-2222-4222-8222-000000000010', 'l-atelier-des-nuages', '11111111-1111-4111-8111-000000000008', 'L’Atelier des nuages', 'Idrissa Traoré', 'Fantasy', 'Dans une vallée assoiffée, Issa intègre l’atelier céleste de la dernière tisseuse de nuages. Il découvre bientôt que chaque fil doré exige un souvenir en échange.', '/artworks/cover-nuages.jpg', '#60A5FA', 'subscription', 249, 'weekly-3', 'published', now(), 10, false, true, now()),
  ('22222222-2222-4222-8222-000000000011', 'l-ete-des-lucioles', '11111111-1111-4111-8111-000000000009', 'L’été des lucioles', 'Lina Mensah', 'Romance', 'De retour au quartier après des années d’absence, Aya retrouve Yao sous une pluie de lucioles dorées. Il a oublié leur promesse d’enfance, mais jamais son éclat de rire.', '/artworks/cover-lucioles.jpg', '#F472B6', 'purchase', 349, 'daily-1', 'published', now(), 11, false, true, now())
on conflict (id) do nothing;

-- Chapitres de démonstration (vente chapitre par chapitre en F CFA + aperçu 2 planches)
insert into public.work_chapters (
  id, work_id, chapter_number, title, summary, status, is_free,
  price_amount, price_currency, free_preview_pages, is_demo
)
select
  extensions.uuid_generate_v5('6ba7b810-9dad-11d1-80b4-00c04fd430c8'::uuid, w.slug || '-ch-' || gs.n),
  w.id,
  gs.n,
  case
    when gs.n = 1 then 'Chapitre 1 — Ouverture'
    when gs.n = 2 then 'Chapitre 2 — L’Épreuve'
    else 'Chapitre ' || gs.n
  end,
  case
    when gs.n = 1 then 'Premier épisode de la série : plongez dans l’univers et découvrez les origines du récit.'
    when gs.n = 2 then 'La suite directe de l’intrigue : de nouveaux enjeux bouleversent le parcours des héros.'
    else 'Un nouvel épisode décisif dans la continuité de la série.'
  end,
  'published',
  case
    when w.pricing_model = 'free' then true
    when w.slug in ('le-tambour-des-etoiles', 'la-gardienne-du-marche') then false
    else (gs.n = 1)
  end,
  case
    when w.pricing_model = 'free' then 0
    when w.slug = 'le-tambour-des-etoiles' and gs.n = 1 then 1700
    when w.slug = 'le-tambour-des-etoiles' and gs.n >= 2 then 2000
    when w.slug = 'la-gardienne-du-marche' and gs.n = 1 then 1000
    when w.slug = 'la-gardienne-du-marche' and gs.n >= 2 then 2000
    when gs.n = 1 then 0
    when gs.n = 2 then 1500
    else 2000
  end,
  'XOF',
  case
    when w.pricing_model = 'free' then 0
    when w.slug in ('le-tambour-des-etoiles', 'la-gardienne-du-marche') and gs.n = 1 then 2
    when gs.n >= 2 then 2
    else 0
  end,
  true
from public.works w
cross join lateral generate_series(1, case when w.slug in ('sable-et-lumiere', 'le-palais-des-reflets') then 1 else 3 end) as gs(n)
where w.is_demo = true
on conflict (id) do nothing;

-- Planches illustrées de démonstration pour chaque chapitre seedé
insert into public.work_pages (id, chapter_id, work_id, page_number, storage_path, file_name, origin, is_demo)
select
  extensions.uuid_generate_v5('6ba7b810-9dad-11d1-80b4-00c04fd430c8'::uuid, wc.id::text || '-p-' || p.num),
  wc.id,
  wc.work_id,
  p.num,
  case p.num
    when 1 then '/artworks/page-niani-01.jpg'
    when 2 then w.cover_url
    else '/artworks/cover-kora.jpg'
  end,
  'planche-0' || p.num || '.jpg',
  'preset',
  true
from public.work_chapters wc
join public.works w on w.id = wc.work_id
cross join (values (1), (2), (3)) as p(num)
where wc.is_demo = true
on conflict (id) do nothing;
