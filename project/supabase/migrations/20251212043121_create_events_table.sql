/*
  # Event Looper - Database Schema

  1. New Tables
    - `events`
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key to auth.users)
      - `title` (text) - Event name
      - `description` (text) - Event details
      - `start_time` (timestamptz) - Event start time
      - `end_time` (timestamptz) - Event end time
      - `category` (text) - Event category for organization
      - `color` (text) - Color for display
      - `recurrence_type` (text) - 'none', 'daily', 'weekly', 'monthly', 'yearly'
      - `recurrence_days` (int[]) - Days of week for weekly (0-6, 0=Sunday)
      - `recurrence_end_date` (date) - When recurrence stops
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on events table
    - Users can only view/edit/delete their own events
*/

CREATE TABLE IF NOT EXISTS events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text DEFAULT '',
  start_time timestamptz NOT NULL,
  end_time timestamptz NOT NULL,
  category text DEFAULT 'Other',
  color text DEFAULT '#3b82f6',
  recurrence_type text DEFAULT 'none',
  recurrence_days int[] DEFAULT ARRAY[]::int[],
  recurrence_end_date date,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own events"
  ON events FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create events"
  ON events FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own events"
  ON events FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own events"
  ON events FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE INDEX idx_events_user_id ON events(user_id);
CREATE INDEX idx_events_start_time ON events(start_time);
