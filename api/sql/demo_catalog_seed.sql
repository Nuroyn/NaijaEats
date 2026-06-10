-- Development catalogue used by customer ordering flows.
-- All IDs are stable UUIDs so order items can always reference database rows.

INSERT INTO vendors (
  id,
  business_name,
  description,
  banner_url,
  delivery_fee,
  estimated_delivery_time,
  minimum_order_amount,
  is_active,
  address
)
VALUES
  ('10000000-0000-4000-8000-000000000001', 'Mama T''s Kitchen', 'Jollof rice, soups, plantain', 'https://images.unsplash.com/photo-1604329760661-e71dc83f8f26?auto=format&fit=crop&w=1200&q=80', 900, '25-35 min', 3500, true, 'Admiralty Way, Lekki Phase 1'),
  ('10000000-0000-4000-8000-000000000002', 'Buka Republic', 'Amala, ewedu, gbegiri', 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=1200&q=80', 800, '30-40 min', 3000, true, 'Allen Avenue, Ikeja'),
  ('10000000-0000-4000-8000-000000000003', 'Lagos Grill House', 'Suya, grilled chicken, shawarma', 'https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?auto=format&fit=crop&w=1200&q=80', 700, '20-30 min', 2500, true, 'Adeniran Ogunsanya, Surulere'),
  ('10000000-0000-4000-8000-000000000004', 'Island Soup Pot', 'Egusi, ogbono, bitterleaf soup', 'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=1200&q=80', 1000, '35-45 min', 4000, true, 'Awolowo Road, Ikoyi'),
  ('10000000-0000-4000-8000-000000000005', 'Mainland Street Bites', 'Puff puff, akara, small chops', 'https://images.unsplash.com/photo-1559847844-5315695dadae?auto=format&fit=crop&w=1200&q=80', 600, '15-25 min', 1800, true, 'Yaba Market Road, Yaba'),
  ('10000000-0000-4000-8000-000000000006', 'Lekki Rice Bar', 'Ofada rice, fried rice, turkey', 'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=1200&q=80', 950, '25-35 min', 3800, false, 'Chevron Drive, Lekki')
ON CONFLICT (id) DO UPDATE
SET
  business_name = EXCLUDED.business_name,
  description = EXCLUDED.description,
  banner_url = EXCLUDED.banner_url,
  delivery_fee = EXCLUDED.delivery_fee,
  estimated_delivery_time = EXCLUDED.estimated_delivery_time,
  minimum_order_amount = EXCLUDED.minimum_order_amount,
  is_active = EXCLUDED.is_active,
  address = EXCLUDED.address;

INSERT INTO menu_items (
  id,
  vendor_id,
  name,
  category,
  description,
  price,
  is_available,
  is_popular,
  sort_order
)
VALUES
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Party Jollof Rice & Chicken', 'Popular', 'Smoky jollof rice served with grilled chicken and fried plantain.', 4800, true, true, 0),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'Fried Rice & Turkey', 'Rice', 'Vegetable fried rice with spicy turkey and coleslaw.', 5400, true, false, 1),
  ('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', 'Egusi Soup & Poundo', 'Soup', 'Rich egusi soup with assorted meat and one wrap of poundo.', 5100, false, false, 2),
  ('20000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000002', 'Amala Abula', 'Popular', 'Amala with ewedu, gbegiri, stew, and assorted meat.', 4500, true, true, 0),
  ('20000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000002', 'Semo & Egusi', 'Swallow', 'Semo served with egusi soup and beef.', 4200, true, false, 1),
  ('20000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000002', 'Extra Assorted Meat', 'Sides', 'A mixed portion of beef, tripe, and ponmo.', 2200, true, false, 2),
  ('20000000-0000-4000-8000-000000000007', '10000000-0000-4000-8000-000000000003', 'Suya Platter', 'Popular', 'Spiced beef suya with onions, cabbage, pepper mix, and yaji.', 4000, true, true, 0),
  ('20000000-0000-4000-8000-000000000008', '10000000-0000-4000-8000-000000000003', 'Grilled Chicken & Chips', 'Grills', 'Char-grilled chicken quarter served with crispy fries.', 5000, true, false, 1),
  ('20000000-0000-4000-8000-000000000009', '10000000-0000-4000-8000-000000000003', 'Chicken Shawarma', 'Street food', 'Chicken shawarma with sausage, vegetables, and house sauce.', 3200, true, false, 2),
  ('20000000-0000-4000-8000-000000000010', '10000000-0000-4000-8000-000000000004', 'Bitterleaf Soup', 'Soup', 'Bitterleaf soup with goat meat and your choice of swallow.', 5800, true, true, 0),
  ('20000000-0000-4000-8000-000000000011', '10000000-0000-4000-8000-000000000004', 'Ogbono Soup', 'Soup', 'Ogbono soup with stockfish, beef, and one swallow.', 5300, true, false, 1),
  ('20000000-0000-4000-8000-000000000012', '10000000-0000-4000-8000-000000000004', 'Catfish Pepper Soup', 'Soup', 'Spicy catfish pepper soup with local spices.', 6000, false, false, 2),
  ('20000000-0000-4000-8000-000000000013', '10000000-0000-4000-8000-000000000005', 'Small Chops Box', 'Popular', 'Spring rolls, samosa, puff puff, mosa, and peppered chicken.', 3500, true, true, 0),
  ('20000000-0000-4000-8000-000000000014', '10000000-0000-4000-8000-000000000005', 'Akara & Pap', 'Street food', 'Fresh akara balls served with sweet pap.', 2200, true, false, 1),
  ('20000000-0000-4000-8000-000000000015', '10000000-0000-4000-8000-000000000005', 'Puff Puff Bowl', 'Street food', 'Golden puff puff with pepper sauce on the side.', 1800, true, false, 2),
  ('20000000-0000-4000-8000-000000000016', '10000000-0000-4000-8000-000000000006', 'Ofada Rice Special', 'Rice', 'Ofada rice with ayamase sauce, egg, and assorted meat.', 5200, false, false, 0),
  ('20000000-0000-4000-8000-000000000017', '10000000-0000-4000-8000-000000000006', 'Turkey Rice Combo', 'Rice', 'Fried rice and jollof rice with spicy turkey.', 5800, false, false, 1),
  ('20000000-0000-4000-8000-000000000018', '10000000-0000-4000-8000-000000000006', 'Fried Plantain', 'Sides', 'Sweet fried plantain side portion.', 1200, false, false, 2)
ON CONFLICT (id) DO UPDATE
SET
  vendor_id = EXCLUDED.vendor_id,
  name = EXCLUDED.name,
  category = EXCLUDED.category,
  description = EXCLUDED.description,
  price = EXCLUDED.price,
  is_available = EXCLUDED.is_available,
  is_popular = EXCLUDED.is_popular,
  sort_order = EXCLUDED.sort_order;
