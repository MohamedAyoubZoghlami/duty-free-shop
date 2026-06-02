-- Rich seed data — run after schema.sql + seed.sql
-- Adds more categories and ~60 products with images
USE duty_free_db;

-- ─── Extra Categories ───────────────────────────────────────────────
INSERT INTO categories (name, description) VALUES
  ('Vins & Champagnes',   'Vins fins, rosés et champagnes de prestige'),
  ('Montres & Bijoux',    'Montres de luxe, bracelets et accessoires'),
  ('Lunettes de Soleil',  'Lunettes de soleil et optique de marque'),
  ('Alimentation Gourmet','Épicerie fine, huiles, conserves et spécialités'),
  ('Accessoires Voyage',  'Bagagerie, adaptateurs et accessoires pratiques'),
  ('Enfants & Jouets',    'Jeux, peluches et cadeaux pour enfants')
ON DUPLICATE KEY UPDATE name = name;

-- ─── PARFUMS (category 1) ───────────────────────────────────────────
INSERT INTO products (name, description, price, category_id, stock, sku, age_restricted, country_of_origin, image) VALUES
  ('Chanel Coco Mademoiselle EDP 100ml',   'Floral oriental — l\'élégance parisienne par excellence',        175.00, 1, 42, 'PRF-005', 0, 'France',   'https://picsum.photos/seed/prf005/400/400'),
  ('Dior J\'adore EDP 100ml',              'Bouquet floral lumineux, icône de la féminité',                  195.00, 1, 38, 'PRF-006', 0, 'France',   'https://picsum.photos/seed/prf006/400/400'),
  ('Tom Ford Black Orchid EDP 100ml',      'Oriental boisé profond — signature luxueuse',                    255.00, 1, 22, 'PRF-007', 0, 'USA',      'https://picsum.photos/seed/prf007/400/400'),
  ('Versace Eros EDT 100ml',               'Eau de toilette fraîche et sensuelle pour homme',                120.00, 1, 50, 'PRF-008', 0, 'Italie',   'https://picsum.photos/seed/prf008/400/400'),
  ('Giorgio Armani Acqua di Giò 100ml',    'Aquatique et frais — le classique méditerranéen',                135.00, 1, 45, 'PRF-009', 0, 'Italie',   'https://picsum.photos/seed/prf009/400/400'),
  ('Gucci Guilty Pour Femme EDP 90ml',     'Floral flou et désirable, une sensualité moderne',               148.00, 1, 30, 'PRF-010', 0, 'Italie',   'https://picsum.photos/seed/prf010/400/400'),
  ('Paco Rabanne 1 Million EDT 100ml',     'Boisé-épicé audacieux — le best-seller masculin',               138.00, 1, 55, 'PRF-011', 0, 'France',   'https://picsum.photos/seed/prf011/400/400'),
  ('Hermès Terre d\'Hermès EDT 100ml',     'Minéral et boisé, une ode à la nature',                         168.00, 1, 28, 'PRF-012', 0, 'France',   'https://picsum.photos/seed/prf012/400/400')
ON DUPLICATE KEY UPDATE name = name;

-- ─── ALCOOL (category 2) ────────────────────────────────────────────
INSERT INTO products (name, description, price, category_id, stock, sku, age_restricted, alcohol_volume_ml, alcohol_percentage, country_of_origin, image) VALUES
  ('Jameson Irish Whiskey 1L',             'Whiskey irlandais triple distillé, doux et accessible',          68.00, 2, 70, 'ALC-005', 1, 1000, 40.00, 'Irlande',  'https://picsum.photos/seed/alc005/400/400'),
  ('Absolut Vodka 1L',                     'Vodka suédoise pure, distillée en continu',                      52.00, 2, 90, 'ALC-006', 1, 1000, 40.00, 'Suède',    'https://picsum.photos/seed/alc006/400/400'),
  ('Bacardi Carta Blanca Rum 1L',          'Rhum blanc cubain léger et polyvalent',                          48.00, 2, 65, 'ALC-007', 1, 1000, 37.50, 'Cuba',     'https://picsum.photos/seed/alc007/400/400'),
  ('Jack Daniel\'s Old No.7 1L',           'Tennessee Whiskey — charcoal mellowed',                          85.00, 2, 55, 'ALC-008', 1, 1000, 40.00, 'USA',      'https://picsum.photos/seed/alc008/400/400'),
  ('Baileys Original Irish Cream 1L',      'Crème de whiskey irlandais onctueux',                            58.00, 2, 40, 'ALC-009', 1, 1000, 17.00, 'Irlande',  'https://picsum.photos/seed/alc009/400/400'),
  ('Martell VS Cognac 700ml',              'Cognac VS à la robe ambrée, fruité et souple',                   75.00, 2, 35, 'ALC-010', 1,  700, 40.00, 'France',   'https://picsum.photos/seed/alc010/400/400')
ON DUPLICATE KEY UPDATE name = name;

-- ─── VINS & CHAMPAGNES (category 8) ────────────────────────────────
INSERT INTO products (name, description, price, category_id, stock, sku, age_restricted, alcohol_volume_ml, alcohol_percentage, country_of_origin, image) VALUES
  ('Veuve Clicquot Brut Yellow Label 750ml','Champagne emblématique, sec et fruité',                         105.00, 8, 30, 'VIN-001', 1,  750, 12.50, 'France',  'https://picsum.photos/seed/vin001/400/400'),
  ('Dom Pérignon Vintage 2013 750ml',       'Cuvée de prestige Moët & Chandon',                              420.00, 8, 10, 'VIN-002', 1,  750, 12.50, 'France',  'https://picsum.photos/seed/vin002/400/400'),
  ('Whispering Angel Rosé 750ml',           'Côtes de Provence rosé pâle et élégant',                         62.00, 8, 40, 'VIN-003', 1,  750, 13.00, 'France',  'https://picsum.photos/seed/vin003/400/400'),
  ('Masi Amarone della Valpolicella 750ml', 'Grand vin rouge italien intense et velouté',                     88.00, 8, 25, 'VIN-004', 1,  750, 15.00, 'Italie',  'https://picsum.photos/seed/vin004/400/400'),
  ('Concha y Toro Casillero del Diablo 750ml','Cabernet Sauvignon chilien fruité et corsé',                   32.00, 8, 80, 'VIN-005', 1,  750, 13.50, 'Chili',   'https://picsum.photos/seed/vin005/400/400')
ON DUPLICATE KEY UPDATE name = name;

-- ─── TABAC (category 3) ─────────────────────────────────────────────
INSERT INTO products (name, description, price, category_id, stock, sku, age_restricted, image) VALUES
  ('Winston Red x200',                     'Cigarettes Winston Red — cartouche 200',                         38.00, 3, 120, 'TAB-003', 1, 'https://picsum.photos/seed/tab003/400/400'),
  ('Camel Blue x200',                      'Cigarettes Camel Blue légères — cartouche 200',                  38.00, 3, 110, 'TAB-004', 1, 'https://picsum.photos/seed/tab004/400/400'),
  ('Davidoff Gold x200',                   'Cigarettes Davidoff Gold premium — cartouche 200',               45.00, 3,  80, 'TAB-005', 1, 'https://picsum.photos/seed/tab005/400/400'),
  ('Romeo y Julieta Petit Churchills x25', 'Cigares cubains Romeo y Julieta, boîte 25',                     185.00, 3,  15, 'TAB-006', 1, 'https://picsum.photos/seed/tab006/400/400')
ON DUPLICATE KEY UPDATE name = name;

-- ─── COSMÉTIQUES (category 4) ───────────────────────────────────────
INSERT INTO products (name, description, price, category_id, stock, sku, age_restricted, image) VALUES
  ('Clinique Dramatically Different Moisturising Lotion 200ml','Lotion hydratante culte, formule légère',      72.00, 4, 50, 'COS-004', 0, 'https://picsum.photos/seed/cos004/400/400'),
  ('Charlotte Tilbury Pillow Talk Lipstick',                   'Rouge à lèvres nude rose emblématique',        55.00, 4, 45, 'COS-005', 0, 'https://picsum.photos/seed/cos005/400/400'),
  ('Benefit Gimme Brow+ Volumizing Gel',                       'Gel teinté sourcils volumisant naturel',       42.00, 4, 60, 'COS-006', 0, 'https://picsum.photos/seed/cos006/400/400'),
  ('NARS Radiant Creamy Concealer',                            'Correcteur crémeux couvrance naturelle',       48.00, 4, 55, 'COS-007', 0, 'https://picsum.photos/seed/cos007/400/400'),
  ('Clarins Double Serum 50ml',                                'Sérum anti-âge concentré double phase',       145.00, 4, 32, 'COS-008', 0, 'https://picsum.photos/seed/cos008/400/400'),
  ('Dior Addict Lip Glow 001 Pink',                            'Baume à lèvres teinte personnalisée',          48.00, 4, 70, 'COS-009', 0, 'https://picsum.photos/seed/cos009/400/400')
ON DUPLICATE KEY UPDATE name = name;

-- ─── CONFISERIE (category 5) ────────────────────────────────────────
INSERT INTO products (name, description, price, category_id, stock, sku, age_restricted, image) VALUES
  ('Godiva Assorted Chocolates 250g',      'Coffret pralinés Godiva assortis, 250g',                         45.00, 5, 60, 'CON-004', 0, 'https://picsum.photos/seed/con004/400/400'),
  ('Haribo Goldbears 900g',                'Sachet géant oursons Haribo, 900g',                              22.00, 5,100, 'CON-005', 0, 'https://picsum.photos/seed/con005/400/400'),
  ('Kinder Bueno Dark x30',                'Pack familial Kinder Bueno chocolat noir, 30 barres',             35.00, 5, 90, 'CON-006', 0, 'https://picsum.photos/seed/con006/400/400'),
  ('Côte d\'Or Mignonnettes x32',          'Assortiment mignonnettes Côte d\'Or, boîte 32',                  28.00, 5, 75, 'CON-007', 0, 'https://picsum.photos/seed/con007/400/400'),
  ('Merci Finest Assortment 400g',         'Coffret chocolats allemands assortis, 400g',                     24.00, 5, 85, 'CON-008', 0, 'https://picsum.photos/seed/con008/400/400')
ON DUPLICATE KEY UPDATE name = name;

-- ─── ÉLECTRONIQUE (category 6) ──────────────────────────────────────
INSERT INTO products (name, description, price, category_id, stock, sku, age_restricted, image) VALUES
  ('Apple AirPods Pro (2nd Gen)',           'Écouteurs sans fil à réduction de bruit active',                  329.00, 6, 25, 'ELC-003', 0, 'https://picsum.photos/seed/elc003/400/400'),
  ('Sony WH-1000XM5 Headphones',           'Casque premium à réduction de bruit leader du marché',            379.00, 6, 18, 'ELC-004', 0, 'https://picsum.photos/seed/elc004/400/400'),
  ('Bose SoundLink Flex Bluetooth Speaker','Enceinte portable résistante à l\'eau, son 360°',                 175.00, 6, 30, 'ELC-005', 0, 'https://picsum.photos/seed/elc005/400/400'),
  ('Anker Nano Charger 65W USB-C',         'Chargeur compact GaN 65W, ultra-portable',                         42.00, 6, 80, 'ELC-006', 0, 'https://picsum.photos/seed/elc006/400/400'),
  ('Universal Travel Adapter All-in-One',  'Adaptateur universel 150 pays, 2 USB-A + 1 USB-C',                38.00, 6, 95, 'ELC-007', 0, 'https://picsum.photos/seed/elc007/400/400'),
  ('JBL Go 4 Bluetooth Speaker',           'Enceinte Bluetooth ultra-compacte IP67',                          65.00, 6, 55, 'ELC-008', 0, 'https://picsum.photos/seed/elc008/400/400')
ON DUPLICATE KEY UPDATE name = name;

-- ─── MODE & ACCESSOIRES (category 7) ────────────────────────────────
INSERT INTO products (name, description, price, category_id, stock, sku, age_restricted, image) VALUES
  ('Hermès Carré de Soie Twilly',          'Ruban de soie Hermès, motifs exclusifs 2024',                    165.00, 7, 20, 'MOD-001', 0, 'https://picsum.photos/seed/mod001/400/400'),
  ('Longchamp Le Pliage Tote M',           'Sac cabas pliable classique, nylon et cuir',                     125.00, 7, 35, 'MOD-002', 0, 'https://picsum.photos/seed/mod002/400/400'),
  ('Lacoste Polo Classic L.12.12 S',       'Polo Lacoste original — coupe slim, coton piqué',                  95.00, 7, 40, 'MOD-003', 0, 'https://picsum.photos/seed/mod003/400/400'),
  ('Tommy Hilfiger Canvas Tote Bag',       'Tote bag logo Tommy en toile renforcée',                           55.00, 7, 50, 'MOD-004', 0, 'https://picsum.photos/seed/mod004/400/400')
ON DUPLICATE KEY UPDATE name = name;

-- ─── MONTRES & BIJOUX (category 9) ──────────────────────────────────
INSERT INTO products (name, description, price, category_id, stock, sku, age_restricted, image) VALUES
  ('Tissot T-Classic PR 516',              'Montre automatique suisse, bracelet acier',                       425.00, 9, 12, 'MON-001', 0, 'https://picsum.photos/seed/mon001/400/400'),
  ('Swarovski Crystal Bracelet Constella', 'Bracelet cristal Swarovski, or rosé',                            148.00, 9, 25, 'MON-002', 0, 'https://picsum.photos/seed/mon002/400/400'),
  ('Michael Kors Parker Gold Watch',       'Montre quartz dorée chronographe, 39mm',                         285.00, 9, 18, 'MON-003', 0, 'https://picsum.photos/seed/mon003/400/400'),
  ('Pandora Moments Charm Bracelet',       'Bracelet Pandora en argent sterling 925',                         95.00, 9, 30, 'MON-004', 0, 'https://picsum.photos/seed/mon004/400/400'),
  ('Fossil Gen 6 Smartwatch 44mm',         'Montre connectée Wear OS, suivi santé',                           265.00, 9, 15, 'MON-005', 0, 'https://picsum.photos/seed/mon005/400/400')
ON DUPLICATE KEY UPDATE name = name;

-- ─── LUNETTES DE SOLEIL (category 10) ───────────────────────────────
INSERT INTO products (name, description, price, category_id, stock, sku, age_restricted, image) VALUES
  ('Ray-Ban Aviator Classic RB3025',       'Lunettes aviateur classiques, verres verts G-15',                 198.00, 10, 30, 'LUN-001', 0, 'https://picsum.photos/seed/lun001/400/400'),
  ('Ray-Ban Wayfarer RB2140',              'Lunettes Wayfarer iconiques, monture noire',                      175.00, 10, 35, 'LUN-002', 0, 'https://picsum.photos/seed/lun002/400/400'),
  ('Oakley Holbrook Polarized',            'Lunettes sport Oakley, verres polarisés',                         215.00, 10, 20, 'LUN-003', 0, 'https://picsum.photos/seed/lun003/400/400'),
  ('Carrera 1021/S',                       'Lunettes de soleil sportives tendance, monture noire',            155.00, 10, 28, 'LUN-004', 0, 'https://picsum.photos/seed/lun004/400/400'),
  ('Gucci GG0061S Round',                  'Lunettes rondes Gucci, monture dorée tortoise',                   385.00, 10, 12, 'LUN-005', 0, 'https://picsum.photos/seed/lun005/400/400')
ON DUPLICATE KEY UPDATE name = name;

-- ─── ALIMENTATION GOURMET (category 11) ─────────────────────────────
INSERT INTO products (name, description, price, category_id, stock, sku, age_restricted, image) VALUES
  ('Huile d\'Olive Terre Bormane 500ml',   'Huile d\'olive extra vierge tunisienne primée',                   22.00, 11, 120, 'ALI-001', 0, 'https://picsum.photos/seed/ali001/400/400'),
  ('Harissa Maison Traditionnelle 200g',   'Harissa artisanale tunisienne, piment doux et fort',               12.00, 11, 200, 'ALI-002', 0, 'https://picsum.photos/seed/ali002/400/400'),
  ('Thon à l\'Huile d\'Olive Mahjoub x3', 'Pack 3 boîtes de thon blanc premium à l\'huile d\'olive',         28.00, 11, 90, 'ALI-003', 0, 'https://picsum.photos/seed/ali003/400/400'),
  ('Délices Tunisiens Assortiment 500g',   'Makroudh, date-filled sweets & assorted Tunisian pastries',       35.00, 11, 60, 'ALI-004', 0, 'https://picsum.photos/seed/ali004/400/400'),
  ('Dattes Deglet Nour Premium 500g',      'Dattes Deglet Nour de Tozeur, conditionnement luxe',              18.00, 11, 150, 'ALI-005', 0, 'https://picsum.photos/seed/ali005/400/400'),
  ('Café Carthage Expresso Ground 250g',   'Mélange café arabica de spécialité, torréfaction artisanale',     16.00, 11, 100, 'ALI-006', 0, 'https://picsum.photos/seed/ali006/400/400')
ON DUPLICATE KEY UPDATE name = name;

-- ─── ACCESSOIRES VOYAGE (category 12) ───────────────────────────────
INSERT INTO products (name, description, price, category_id, stock, sku, age_restricted, image) VALUES
  ('Samsonite Spinner 55cm Cabin',         'Valise cabine rigide Samsonite, 4 roues',                        285.00, 12, 20, 'VOY-001', 0, 'https://picsum.photos/seed/voy001/400/400'),
  ('Tumi Alpha 3 Expandable Backpack',     'Sac à dos business expandable, 15" laptop',                      425.00, 12, 15, 'VOY-002', 0, 'https://picsum.photos/seed/voy002/400/400'),
  ('Neck Pillow Memory Foam Premium',      'Oreiller de voyage ergonomique mémoire de forme',                  28.00, 12, 80, 'VOY-003', 0, 'https://picsum.photos/seed/voy003/400/400'),
  ('Luggage Lock TSA-Approved x2',         'Pack 2 cadenas TSA numérotés pour bagages',                       18.00, 12,120, 'VOY-004', 0, 'https://picsum.photos/seed/voy004/400/400'),
  ('Compression Packing Cubes Set 5pcs',  'Set 5 cubes de rangement compressibles',                           32.00, 12, 65, 'VOY-005', 0, 'https://picsum.photos/seed/voy005/400/400'),
  ('Eye Mask & Earplugs Travel Kit',       'Kit voyage masque de nuit satiné + bouchons d\'oreilles',          12.00, 12,150, 'VOY-006', 0, 'https://picsum.photos/seed/voy006/400/400')
ON DUPLICATE KEY UPDATE name = name;

-- ─── ENFANTS & JOUETS (category 13) ─────────────────────────────────
INSERT INTO products (name, description, price, category_id, stock, sku, age_restricted, image) VALUES
  ('LEGO Classic Creative Bricks 484pcs',  'Boîte LEGO classique pour constructions libres',                  65.00, 13, 30, 'ENF-001', 0, 'https://picsum.photos/seed/enf001/400/400'),
  ('Playmobil Airport Set 120pcs',         'Set playmobil aéroport — parfait souvenir de voyage',              48.00, 13, 25, 'ENF-002', 0, 'https://picsum.photos/seed/enf002/400/400'),
  ('Doudou Peluche Lapin 30cm',            'Peluche lapin doux coton bio, idéal 0-36 mois',                   22.00, 13, 50, 'ENF-003', 0, 'https://picsum.photos/seed/enf003/400/400'),
  ('Crayons Staedtler Aquarelle 24 coul.', 'Crayons aquarelle 24 couleurs pour enfants',                      18.00, 13, 70, 'ENF-004', 0, 'https://picsum.photos/seed/enf004/400/400'),
  ('Ravensburger Puzzle 500pcs Tunisia',   'Puzzle panoramique Tunisie — médina de Tunis',                    35.00, 13, 40, 'ENF-005', 0, 'https://picsum.photos/seed/enf005/400/400')
ON DUPLICATE KEY UPDATE name = name;

-- ─── Update existing products to have images ────────────────────────
UPDATE products SET image = 'https://picsum.photos/seed/prf001/400/400' WHERE sku = 'PRF-001' AND (image IS NULL OR image = '');
UPDATE products SET image = 'https://picsum.photos/seed/prf002/400/400' WHERE sku = 'PRF-002' AND (image IS NULL OR image = '');
UPDATE products SET image = 'https://picsum.photos/seed/prf003/400/400' WHERE sku = 'PRF-003' AND (image IS NULL OR image = '');
UPDATE products SET image = 'https://picsum.photos/seed/prf004/400/400' WHERE sku = 'PRF-004' AND (image IS NULL OR image = '');
UPDATE products SET image = 'https://picsum.photos/seed/alc001/400/400' WHERE sku = 'ALC-001' AND (image IS NULL OR image = '');
UPDATE products SET image = 'https://picsum.photos/seed/alc002/400/400' WHERE sku = 'ALC-002' AND (image IS NULL OR image = '');
UPDATE products SET image = 'https://picsum.photos/seed/alc003/400/400' WHERE sku = 'ALC-003' AND (image IS NULL OR image = '');
UPDATE products SET image = 'https://picsum.photos/seed/alc004/400/400' WHERE sku = 'ALC-004' AND (image IS NULL OR image = '');
UPDATE products SET image = 'https://picsum.photos/seed/tab001/400/400' WHERE sku = 'TAB-001' AND (image IS NULL OR image = '');
UPDATE products SET image = 'https://picsum.photos/seed/tab002/400/400' WHERE sku = 'TAB-002' AND (image IS NULL OR image = '');
UPDATE products SET image = 'https://picsum.photos/seed/cos001/400/400' WHERE sku = 'COS-001' AND (image IS NULL OR image = '');
UPDATE products SET image = 'https://picsum.photos/seed/cos002/400/400' WHERE sku = 'COS-002' AND (image IS NULL OR image = '');
UPDATE products SET image = 'https://picsum.photos/seed/cos003/400/400' WHERE sku = 'COS-003' AND (image IS NULL OR image = '');
UPDATE products SET image = 'https://picsum.photos/seed/con001/400/400' WHERE sku = 'CON-001' AND (image IS NULL OR image = '');
UPDATE products SET image = 'https://picsum.photos/seed/con002/400/400' WHERE sku = 'CON-002' AND (image IS NULL OR image = '');
UPDATE products SET image = 'https://picsum.photos/seed/con003/400/400' WHERE sku = 'CON-003' AND (image IS NULL OR image = '');
UPDATE products SET image = 'https://picsum.photos/seed/elc001/400/400' WHERE sku = 'ELC-001' AND (image IS NULL OR image = '');
UPDATE products SET image = 'https://picsum.photos/seed/elc002/400/400' WHERE sku = 'ELC-002' AND (image IS NULL OR image = '');
