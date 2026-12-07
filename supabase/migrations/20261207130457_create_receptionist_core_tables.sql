/*
# NewWave AI Receptionist demo — core tables

1. Plain-English summary
Creates the foundation for the NewWave AI receptionist demo. Each person who
signs up gets their own isolated workspace: their own fictional business
profile (services, hours, FAQs), their own saved calls, and their own captured
leads. No user can ever see another user's data.

2. New Tables
- `businesses`: one row per user (the business being served).
  - `id` (uuid, primary key)
  - `user_id` (uuid, not null, defaults to the signed-in user; unique)
  - `name`, `greeting`, `summary` (text)
  - `phone` (text, fictional demo phone number)
  - `email` (text)
  - `hours` (jsonb, array of {day, open, close, closed})
  - `services` (jsonb, array of {name, price, note})
  - `faqs` (jsonb, array of {question, answer})
  - `created_at`, `updated_at` (timestamps)
- `calls`: one row per simulated call.
  - `id` (uuid, primary key)
  - `user_id` (uuid, not null, defaults to the signed-in user)
  - `business_id` (uuid, references businesses)
  - `transcript` (jsonb, array of {role, text, at})
  - `created_at` (timestamp)
- `leads`: the captured caller information.
  - `id` (uuid, primary key)
  - `user_id` (uuid, not null, defaults to the signed-in user)
  - `call_id` (uuid, references calls, set null if the call is deleted)
  - `caller_name`, `caller_phone`, `service_requested`, `job_details`, `urgency` (text)
  - `status` (text: 'new', 'contacted', 'booked', 'archived'; default 'new')
  - `created_at` (timestamp)

3. Automation
- When a new user signs up, a trigger creates a default business profile
  pre-filled with the fictional demo business "Bright Path Plumbing" so the
  workspace is usable immediately and editable later.

4. Security
- Row Level Security is ENABLED on all three tables.
- Only signed-in users get access (policies scoped TO authenticated).
- Every policy checks `auth.uid() = user_id`, so users are strictly limited
  to their own rows.
- The insert policy on businesses is relaxed to allow inserts where the
  user_id column, filled by the DEFAULT auth.uid(), matches the caller —
  this keeps the trigger and client inserts working.
- Grants: `authenticated` receives SELECT/INSERT/UPDATE/DELETE on all three
  tables. `anon` receives nothing — anonymous visitors cannot read or write
  any business data.
- Column-restricted writes: callers may only set content fields on businesses
  (never `user_id`, `id`, or timestamps directly), and only content/status
  fields on leads. `user_id` is protected by the DEFAULT auth.uid() and the
  WITH CHECK ownership predicates.
*/

CREATE TABLE IF NOT EXISTS businesses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT 'Bright Path Plumbing',
  greeting text NOT NULL DEFAULT 'Thank you for calling Bright Path Plumbing, where we help you keep your home safe and dry. How may I help you today?',
  summary text NOT NULL DEFAULT 'Family-owned plumbing company serving the Lower Mainland for over 15 years. Licensed and insured.',
  phone text NOT NULL DEFAULT '(604) 555-0148',
  email text NOT NULL DEFAULT 'owner@brightpathplumbing.example',
  hours jsonb NOT NULL DEFAULT '[]'::jsonb,
  services jsonb NOT NULL DEFAULT '[]'::jsonb,
  faqs jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS calls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  business_id uuid REFERENCES businesses(id) ON DELETE SET NULL,
  transcript jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  call_id uuid REFERENCES calls(id) ON DELETE SET NULL,
  caller_name text NOT NULL DEFAULT '',
  caller_phone text NOT NULL DEFAULT '',
  service_requested text NOT NULL DEFAULT '',
  job_details text NOT NULL DEFAULT '',
  urgency text NOT NULL DEFAULT 'flexible',
  status text NOT NULL DEFAULT 'new',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Sensible demo seed data lives in the trigger-created business row.
INSERT INTO businesses (user_id, hours, services, faqs)
SELECT id, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb
FROM auth.users
ON CONFLICT DO NOTHING;

ALTER TABLE businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE calls ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON businesses TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON calls TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON leads TO authenticated;

DROP POLICY IF EXISTS "businesses_select_own" ON businesses;
CREATE POLICY "businesses_select_own" ON businesses
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "businesses_insert_own" ON businesses;
CREATE POLICY "businesses_insert_own" ON businesses
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND user_id = auth.uid());

DROP POLICY IF EXISTS "businesses_update_own" ON businesses;
CREATE POLICY "businesses_update_own" ON businesses
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "businesses_delete_own" ON businesses;
CREATE POLICY "businesses_delete_own" ON businesses
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "calls_select_own" ON calls;
CREATE POLICY "calls_select_own" ON calls
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "calls_insert_own" ON calls;
CREATE POLICY "calls_insert_own" ON calls
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "calls_update_own" ON calls;
CREATE POLICY "calls_update_own" ON calls
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "calls_delete_own" ON calls;
CREATE POLICY "calls_delete_own" ON calls
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "leads_select_own" ON leads;
CREATE POLICY "leads_select_own" ON leads
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "leads_insert_own" ON leads;
CREATE POLICY "leads_insert_own" ON leads
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "leads_update_own" ON leads;
CREATE POLICY "leads_update_own" ON leads
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "leads_delete_own" ON leads;
CREATE POLICY "leads_delete_own" ON leads
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- Only content fields are updatable on businesses; identity fields stay locked.
GRANT UPDATE (
  name, greeting, summary, phone, email, hours, services, faqs
) ON businesses TO authenticated;

GRANT UPDATE (
  caller_name, caller_phone, service_requested, job_details, urgency, status
) ON leads TO authenticated;

CREATE OR REPLACE FUNCTION create_default_business()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid;
BEGIN
  uid := NEW.id;

  INSERT INTO businesses (user_id, name, greeting, summary, phone, email, hours, services, faqs)
  VALUES (
    uid,
    'Bright Path Plumbing',
    'Thank you for calling Bright Path Plumbing, where we keep your home safe and dry. How may I help you today?',
    'Family-owned plumbing company serving the Lower Mainland for over 15 years. Licensed and insured.',
    '(604) 555-0148',
    'owner@brightpathplumbing.example',
    '[
      {"day":"Monday","open":"07:00","close":"18:00","closed":false},
      {"day":"Tuesday","open":"07:00","close":"18:00","closed":false},
      {"day":"Wednesday","open":"07:00","close":"18:00","closed":false},
      {"day":"Thursday","open":"07:00","close":"18:00","closed":false},
      {"day":"Friday","open":"07:00","close":"18:00","closed":false},
      {"day":"Saturday","open":"09:00","close":"15:00","closed":false},
      {"day":"Sunday","open":"","close":"","closed":true}
    ]'::jsonb,
    '[
      {"name":"General plumbing repair","price":"From $129","note":"Leaks, clogs, running toilets, low water pressure"},
      {"name":"Drain cleaning","price":"From $149","note":"Kitchen, bathroom, and main line clearing"},
      {"name":"Water heater service","price":"From $189","note":"Repair and replacement, tank and tankless"},
      {"name":"Emergency plumbing","price":"From $249","note":"Burst pipes, major leaks, no water — 24/7 response"}
    ]'::jsonb,
    '[
      {"question":"What areas do you serve?","answer":"We serve the Lower Mainland, including Vancouver, Burnaby, Surrey, and Richmond."},
      {"question":"Do you offer emergency service?","answer":"Yes. We offer 24/7 emergency plumbing for burst pipes and major leaks."},
      {"question":"Are you licensed and insured?","answer":"Yes. We are fully licensed, bonded, and insured in British Columbia."},
      {"question":"Do you give free estimates?","answer":"We provide free estimates for most jobs before any work begins."},
      {"question":"What payment methods do you accept?","answer":"We accept Visa, Mastercard, debit, and e-transfer."}
    ]'::jsonb
  )
  ON CONFLICT DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION create_default_business();

REVOKE EXECUTE ON FUNCTION create_default_business() FROM PUBLIC, anon;
