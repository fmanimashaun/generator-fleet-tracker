-- Made-up data only. Sites, vendors, serial numbers and readings are invented.
-- The set is chosen so every maintenance status appears at least once.

insert into public.sites (id, name, city) values
  ('11111111-1111-4111-8111-000000000001', 'Central Office',   'Harbour City'),
  ('11111111-1111-4111-8111-000000000002', 'Eastgate Clinic',  'Harbour City'),
  ('11111111-1111-4111-8111-000000000003', 'Riverside Clinic', 'Kestrel Bay'),
  ('11111111-1111-4111-8111-000000000004', 'Hilltop Clinic',   'Marrow Ridge'),
  ('11111111-1111-4111-8111-000000000005', 'Lakeside Clinic',  'Kestrel Bay');

insert into public.generators
  (id, code, site_id, brand, model, rating_kva, engine_serial, commissioned_on,
   warranty_expires_on, warranty_expires_hours, service_interval_hours, overhaul_review_hours, notes)
values
  ('22222222-2222-4222-8222-000000000001', 'GEN-CO',  '11111111-1111-4111-8111-000000000001', 'Northwind', 'NW-40',  40, 'NW40-0001-X', '2019-03-14', '2021-03-14', 3000, 250, 12000, 'Main office set; highest hours in the fleet'),
  ('22222222-2222-4222-8222-000000000002', 'GEN-EG',  '11111111-1111-4111-8111-000000000002', 'Northwind', 'NW-20',  20, 'NW20-0042-K', '2024-01-10', '2026-01-10', 3000, 200, 10000, null),
  ('22222222-2222-4222-8222-000000000003', 'GEN-RS',  '11111111-1111-4111-8111-000000000003', 'Solent',    'SL-30',  30, 'SL30-7781-B', '2023-06-02', '2025-06-02', 2500, 200, 10000, null),
  ('22222222-2222-4222-8222-000000000004', 'GEN-HT',  '11111111-1111-4111-8111-000000000004', 'Solent',    'SL-20',  20, null,          '2025-02-20', '2027-02-20', 3000, 200, 10000, 'Engine serial not yet read off the block'),
  ('22222222-2222-4222-8222-000000000005', 'GEN-LS',  '11111111-1111-4111-8111-000000000005', 'Northwind', 'NW-20',  20, 'NW20-0107-M', '2026-05-11', '2028-05-11', 3000, 200, 10000, null),
  ('22222222-2222-4222-8222-000000000006', 'GEN-LS2', '11111111-1111-4111-8111-000000000005', 'Solent',    'SL-15',  15, 'SL15-2210-Q', null,         null,         null, 200, null,  'Delivered, not yet commissioned'),
  ('22222222-2222-4222-8222-000000000007', 'GEN-EG2', '11111111-1111-4111-8111-000000000002', 'Northwind', 'NW-15',  15, 'NW15-0300-A', '2025-09-01', '2027-09-01', 3000, 200, null,  null),
  ('22222222-2222-4222-8222-000000000008', 'GEN-RS2', '11111111-1111-4111-8111-000000000003', 'Solent',    'SL-15',  15, 'SL15-2385-T', '2025-11-20', '2027-11-20', 3000, 200, null,  'Standby set for the lab wing');

-- Latest reading per generator decides "current run hours".
insert into public.meter_readings (generator_id, read_on, run_hours) values
  ('22222222-2222-4222-8222-000000000001', '2026-10-01', 11880),
  ('22222222-2222-4222-8222-000000000001', '2026-11-05', 11975),   -- GEN-CO  : due soon, approaching review
  ('22222222-2222-4222-8222-000000000002', '2026-11-06', 1610),    -- GEN-EG  : critical overdue
  ('22222222-2222-4222-8222-000000000003', '2026-11-05', 2140),    -- GEN-RS  : overdue
  ('22222222-2222-4222-8222-000000000004', '2026-11-04', 690),     -- GEN-HT  : never serviced
  ('22222222-2222-4222-8222-000000000005', '2026-11-06', 140),     -- GEN-LS  : ok
  ('22222222-2222-4222-8222-000000000007', '2026-11-03', 880),     -- GEN-EG2 : baseline missing
  ('22222222-2222-4222-8222-000000000008', '2026-11-04', 520);     -- GEN-RS2 : record error (service logged at 610)
                                                                    -- GEN-LS2 : no reading -> not commissioned

insert into public.maintenance_events
  (generator_id, performed_on, run_hours, service_type, work_done, vendor, cost_ngn, notes)
values
  ('22222222-2222-4222-8222-000000000001', '2026-06-12', 11520, 'routine',    'Oil and oil filter change; air filter cleaned', 'Brightvolt Power Services', 185000, null),
  ('22222222-2222-4222-8222-000000000001', '2026-09-18', 11770, 'routine',    'Oil, oil filter and fuel filter change',        'Brightvolt Power Services', 210000, null),
  ('22222222-2222-4222-8222-000000000001', '2026-10-20', 11910, 'repair',     'Replaced cracked radiator hose',                'Brightvolt Power Services',  45000, 'Does not reset the PM clock'),
  ('22222222-2222-4222-8222-000000000002', '2026-03-02', 1180,  'routine',    'Oil and filter change',                         'Kora Engineering',          120000, null),
  ('22222222-2222-4222-8222-000000000003', '2026-07-30', 1930,  'routine',    'Oil and filter change',                         'Kora Engineering',          120000, null),
  ('22222222-2222-4222-8222-000000000003', '2026-10-02', 2090,  'inspection', 'Visual check after power cut',                  'Kora Engineering',           15000, null),
  ('22222222-2222-4222-8222-000000000005', '2026-05-11', 0,     'run_in',     'Commissioning and run-in check',                'Brightvolt Power Services',  60000, null),
  ('22222222-2222-4222-8222-000000000007', null,        null,   'routine',    'Oil and filter change',                         'Kora Engineering',          110000, 'Date and run hours not recorded at the time'),
  ('22222222-2222-4222-8222-000000000008', '2026-10-15', 610,   'routine',    'Oil and filter change',                         'Kora Engineering',          110000, 'Hours on the job card look mistyped');

insert into public.observations
  (generator_id, reported_on, description, severity, reported_by, status, action_taken, resolved_on)
values
  ('22222222-2222-4222-8222-000000000001', '2026-06-16', 'High cumulative hours; past warranty hour cap', 'medium', 'Facilities', 'open', 'Start condition monitoring; budget for overhaul', null),
  ('22222222-2222-4222-8222-000000000002', '2026-10-28', 'Black smoke on start-up', 'high', 'Site lead', 'in_progress', 'Vendor booked to inspect injectors', null),
  ('22222222-2222-4222-8222-000000000004', '2026-08-11', 'Never serviced since commissioning; missed run-in', 'critical', 'Facilities', 'open', null, null),
  ('22222222-2222-4222-8222-000000000005', '2026-05-11', 'Load imbalance across phases at commissioning', 'critical', 'Facilities', 'closed', 'Electrician rebalanced loads', '2026-05-12');
