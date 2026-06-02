-- Optional seed data — run after schema.sql
-- Airport: Tunis-Carthage International Airport (TUN)
USE duty_free_db;

-- Categories
INSERT INTO categories (name, description) VALUES
  ('Parfums', 'Parfums et eaux de toilette de grandes marques'),
  ('Alcool', 'Spiritueux, vins et champagnes'),
  ('Tabac', 'Cigarettes, cigares et tabac à rouler'),
  ('Cosmétiques', 'Soins visage, maquillage et accessoires beauté'),
  ('Confiserie', 'Chocolats, bonbons et spécialités sucrées'),
  ('Électronique', 'Accessoires tech et gadgets'),
  ('Mode & Accessoires', 'Lunettes, montres, foulards et maroquinerie')
ON DUPLICATE KEY UPDATE name = name;

-- Pickup points (duty-free counters at Tunis-Carthage)
INSERT INTO pickup_points (name, location_description, terminal, operating_hours) VALUES
  ('Comptoir A — Terminal 1', 'Hall des départs internationaux, Porte A3, Terminal 1', 'Terminal 1', '05:00-23:00'),
  ('Comptoir B — Terminal 2', 'Hall des départs, Porte B7, Terminal 2', 'Terminal 2', '06:00-22:00'),
  ('Zone Transit', 'Zone transit internationale, Niveau 2, entre les gates C et D', 'Transit', '00:00-23:59')
ON DUPLICATE KEY UPDATE name = name;

-- Duty-free limits (per IATA/customs regulations)
INSERT INTO duty_free_limits (category_name, max_quantity, max_volume_ml, max_units, min_age, notes) VALUES
  ('Alcool', NULL, 1000, NULL, 18, 'Maximum 1 litre de spiritueux par passager — règlement douanier'),
  ('Tabac', NULL, NULL, 200, 18, 'Maximum 200 cigarettes ou 50 cigares par passager'),
  ('Parfums', 3, NULL, NULL, NULL, 'Maximum 3 flacons par passager'),
  ('Électronique', 2, NULL, NULL, NULL, 'Maximum 2 articles électroniques par passager'),
  ('Confiserie', 5, NULL, NULL, NULL, 'Maximum 5 kg de confiserie par passager')
ON DUPLICATE KEY UPDATE category_name = category_name;

-- Sample products
-- Parfums
INSERT INTO products (name, description, price, category_id, stock, sku, age_restricted, country_of_origin) VALUES
  ('Chanel N°5 EDP 100ml', 'Eau de parfum iconique, flacon 100ml', 189.00, 1, 50, 'PRF-001', 0, 'France'),
  ('Dior Sauvage EDT 100ml', 'Eau de toilette fraîche et boisée, 100ml', 145.00, 1, 40, 'PRF-002', 0, 'France'),
  ('YSL Black Opium EDP 90ml', 'Eau de parfum addictive café vanille, 90ml', 162.00, 1, 35, 'PRF-003', 0, 'France'),
  ('Lancôme La Vie Est Belle 75ml', 'Eau de parfum florale gourmande, 75ml', 138.00, 1, 45, 'PRF-004', 0, 'France');

-- Alcool (age_restricted = 1)
INSERT INTO products (name, description, price, category_id, stock, sku, age_restricted, alcohol_volume_ml, alcohol_percentage, country_of_origin) VALUES
  ('Johnnie Walker Black Label 1L', 'Scotch Whisky 12 ans, 1 litre, 40%', 95.00, 2, 60, 'ALC-001', 1, 1000, 40.00, 'Écosse'),
  ('Hennessy VSOP Cognac 700ml', 'Cognac français VSOP, 700ml, 40%', 132.00, 2, 30, 'ALC-002', 1, 700, 40.00, 'France'),
  ('Moët & Chandon Brut 750ml', 'Champagne Impérial, 750ml, 12%', 89.00, 2, 25, 'ALC-003', 1, 750, 12.00, 'France'),
  ('Grey Goose Vodka 1L', 'Vodka française premium, 1 litre, 40%', 78.00, 2, 45, 'ALC-004', 1, 1000, 40.00, 'France');

-- Tabac (age_restricted = 1)
INSERT INTO products (name, description, price, category_id, stock, sku, age_restricted) VALUES
  ('Marlboro Gold x200', 'Marlboro Gold — cartouche 200 cigarettes', 42.00, 3, 100, 'TAB-001', 1),
  ('Cohiba Siglo III x25', 'Cigares cubains Cohiba Siglo III, boîte 25', 210.00, 3, 20, 'TAB-002', 1);

-- Cosmétiques
INSERT INTO products (name, description, price, category_id, stock, sku, age_restricted) VALUES
  ('Estée Lauder Advanced Night Repair 50ml', 'Sérum réparateur nuit, 50ml', 125.00, 4, 40, 'COS-001', 0),
  ('La Mer Crème de la Mer 60ml', 'Crème hydratante luxe, 60ml', 295.00, 4, 15, 'COS-002', 0),
  ('MAC Studio Fix Powder Plus Foundation', 'Fond de teint poudre longue durée', 65.00, 4, 55, 'COS-003', 0);

-- Confiserie
INSERT INTO products (name, description, price, category_id, stock, sku, age_restricted) VALUES
  ('Lindt Excellence 85% Cacao 100g', 'Tablette chocolat noir intense, 100g', 12.00, 5, 200, 'CON-001', 0),
  ('Ferrero Rocher Coffret 24 pièces', 'Coffret cadeau 24 pralinés Ferrero Rocher', 28.00, 5, 80, 'CON-002', 0),
  ('Toblerone Milk 400g', 'Chocolat suisse au lait avec miel et nougat, 400g', 18.00, 5, 150, 'CON-003', 0);

-- Électronique
INSERT INTO products (name, description, price, category_id, stock, sku, age_restricted) VALUES
  ('Bose QuietComfort 45 Headphones', 'Casque à réduction de bruit, sans fil', 385.00, 6, 20, 'ELC-001', 0),
  ('Anker PowerCore 20000mAh', 'Batterie externe portable haute capacité', 55.00, 6, 60, 'ELC-002', 0);

-- Admin user (password: Admin123!)
INSERT INTO users (name, email, password, role, is_email_verified) VALUES
  ('Administrateur', 'admin@dutyfree-tunis.com', '$2a$10$gs6eQnKI4z/1SJ7PNAXHoeqohRzgXxQXwKu2/ezi52JJnEv1Qm9LG', 'admin', 1)
ON DUPLICATE KEY UPDATE name = name;

-- Staff user (password: Staff123!)
INSERT INTO users (name, email, password, role, is_email_verified) VALUES
  ('Agent Comptoir', 'staff@dutyfree-tunis.com', '$2a$10$2eZCw2VmiPYYDFy3qOVuiuP4Qv4qmOxAszxEHkHjy7XQVTRVrNP32', 'staff', 1)
ON DUPLICATE KEY UPDATE name = name;
