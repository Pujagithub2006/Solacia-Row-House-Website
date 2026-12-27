INSERT INTO notices (id, category, published_at, title, summary) VALUES
  ('notice-water', 'Community update', '2026-12-28', 'A little heads-up about the water supply', 'A sample notice for scheduled tank cleaning. Please check the final timing with the management committee.'),
  ('notice-parking', 'Residents', '2026-12-22', 'Keeping our shared driveway clear', 'A friendly reminder to use only your allotted parking space and keep the entrance lane open.'),
  ('notice-hours', 'Facilities', '2026-12-16', 'Clubhouse hours for the festive week', 'Sample operating hours for the clubhouse. Please confirm with the facilities team before visiting.')
ON CONFLICT (id) DO NOTHING;

INSERT INTO events (id, event_date, event_time, title, type, location) VALUES
  ('event-garden', '2026-12-31', '18:30', 'Evening in the garden', 'Community', 'Central garden'),
  ('event-yoga', '2027-01-04', '07:00', 'A slower Sunday morning', 'Wellness', 'Clubhouse lawn'),
  ('event-potluck', '2027-01-10', '19:00', 'The neighbourhood table', 'Community', 'Clubhouse')
ON CONFLICT (id) DO NOTHING;

INSERT INTO amenities (id, icon, name, detail, photo, sort_order) VALUES
  ('fitness', 'fitness', 'Fitness studio', 'Move at your own pace, close to home.', 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=900&q=85', 1),
  ('pool', 'pool', 'Swimming pool', 'A refreshing pause in the everyday.', 'https://images.unsplash.com/photo-1572331165267-854da2b10ccc?auto=format&fit=crop&w=900&q=85', 2),
  ('garden', 'garden', 'Garden & greens', 'A little more room to breathe.', 'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=900&q=85', 3),
  ('club', 'club', 'Clubhouse', 'For gatherings, milestones and slow afternoons.', 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=85', 4),
  ('parking', 'parking', 'Resident parking', 'Convenient parking within the community.', 'https://images.unsplash.com/photo-1590674899484-d5640e854abe?auto=format&fit=crop&w=900&q=85', 5),
  ('play', 'play', 'Play spaces', 'Room for little adventures every day.', 'https://images.unsplash.com/photo-1596464716127-f2a82984de30?auto=format&fit=crop&w=900&q=85', 6)
ON CONFLICT (id) DO NOTHING;

INSERT INTO committee_members (id, name, role, initials, note, sort_order) VALUES
  ('president', 'Committee member', 'President', 'P', 'Sample profile · update with approved details', 1),
  ('secretary', 'Committee member', 'Secretary', 'S', 'Sample profile · update with approved details', 2),
  ('treasurer', 'Committee member', 'Treasurer', 'T', 'Sample profile · update with approved details', 3)
ON CONFLICT (id) DO NOTHING;

INSERT INTO community_contacts (id, icon, title, subtitle, phone, sort_order) VALUES
  ('security', 'shield', 'Community security', 'For gate and visitor assistance', '+91 90000 00001', 1),
  ('maintenance', 'wrench', 'Maintenance desk', 'For shared facilities and repairs', '+91 90000 00002', 2),
  ('emergency', 'heart', 'Emergency assistance', 'For urgent community support', '+91 90000 00003', 3)
ON CONFLICT (id) DO NOTHING;

INSERT INTO downloads (id, title, description, file, type, sort_order) VALUES
  ('guide', 'Community living guide', 'A sample welcome and shared-spaces guide.', '/downloads/community-living-guide.txt', 'TXT · 2 KB', 1),
  ('move-in', 'Move-in checklist', 'A practical sample checklist for a smooth move.', '/downloads/move-in-checklist.txt', 'TXT · 1 KB', 2),
  ('facility-form', 'Facility request form', 'A printable sample request form for shared facilities.', '/downloads/facility-request-form.txt', 'TXT · 1 KB', 3)
ON CONFLICT (id) DO NOTHING;
