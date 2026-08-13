-- ============================================
-- Education Portal Schema
-- Version: 002
-- Date: 2026-08-04
-- Purpose: Technical skills training for veterans
-- ============================================

-- ============================================
-- Course Categories
-- ============================================

CREATE TABLE education_categories (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT NOT NULL UNIQUE,
  slug            TEXT NOT NULL UNIQUE,
  description     TEXT,
  icon            TEXT,
  sort_order      INTEGER DEFAULT 0,
  is_active       BOOLEAN DEFAULT TRUE,
  metadata        JSONB DEFAULT '{}',
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_education_categories_slug ON education_categories(slug);
CREATE INDEX idx_education_categories_sort ON education_categories(sort_order);

CREATE TRIGGER update_education_categories_updated_at BEFORE UPDATE ON education_categories
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- Courses
-- ============================================

CREATE TABLE education_courses (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id     UUID NOT NULL REFERENCES education_categories(id) ON DELETE RESTRICT,
  title           TEXT NOT NULL,
  slug            TEXT NOT NULL UNIQUE,
  description     TEXT,
  difficulty      TEXT CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
  estimated_hours INTEGER,
  thumbnail_url   TEXT,
  is_published    BOOLEAN DEFAULT FALSE,
  is_free         BOOLEAN DEFAULT TRUE,
  sort_order      INTEGER DEFAULT 0,
  metadata        JSONB DEFAULT '{}',
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_education_courses_category ON education_courses(category_id);
CREATE INDEX idx_education_courses_slug ON education_courses(slug);
CREATE INDEX idx_education_courses_published ON education_courses(is_published) WHERE is_published = true;

CREATE TRIGGER update_education_courses_updated_at BEFORE UPDATE ON education_courses
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- Lessons (Tutorial Pages)
-- ============================================

CREATE TABLE education_lessons (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id       UUID NOT NULL REFERENCES education_courses(id) ON DELETE CASCADE,
  title           TEXT NOT NULL,
  slug            TEXT NOT NULL,
  content_html    TEXT NOT NULL,
  content_type    TEXT DEFAULT 'tutorial' CHECK (content_type IN ('tutorial', 'quiz', 'project', 'challenge', 'reference')),
  sort_order      INTEGER DEFAULT 0,
  is_free         BOOLEAN DEFAULT TRUE,
  code_examples   JSONB DEFAULT '[]',
  exercises       JSONB DEFAULT '[]',
  metadata        JSONB DEFAULT '{}',
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(course_id, slug)
);

CREATE INDEX idx_education_lessons_course ON education_lessons(course_id);
CREATE INDEX idx_education_lessons_sort ON education_lessons(course_id, sort_order);
CREATE INDEX idx_education_lessons_type ON education_lessons(content_type);

CREATE TRIGGER update_education_lessons_updated_at BEFORE UPDATE ON education_lessons
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- Course Enrollments
-- ============================================

CREATE TABLE education_enrollments (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id       UUID NOT NULL REFERENCES education_courses(id) ON DELETE CASCADE,
  status          TEXT DEFAULT 'active' CHECK (status IN ('active', 'completed', 'dropped')),
  progress_pct    INTEGER DEFAULT 0 CHECK (progress_pct >= 0 AND progress_pct <= 100),
  started_at      TIMESTAMPTZ DEFAULT NOW(),
  completed_at    TIMESTAMPTZ,
  last_accessed   TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(user_id, course_id)
);

CREATE INDEX idx_education_enrollments_user ON education_enrollments(user_id);
CREATE INDEX idx_education_enrollments_course ON education_enrollments(course_id);
CREATE INDEX idx_education_enrollments_status ON education_enrollments(user_id, status);

-- ============================================
-- User Progress (Per Lesson)
-- ============================================

CREATE TABLE education_progress (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id       UUID NOT NULL REFERENCES education_lessons(id) ON DELETE CASCADE,
  status          TEXT DEFAULT 'not_started' CHECK (status IN ('not_started', 'in_progress', 'completed', 'skipped')),
  time_spent      INTEGER DEFAULT 0, -- seconds
  code_submissions JSONB DEFAULT '[]',
  quiz_score      INTEGER,
  quiz_attempts   INTEGER DEFAULT 0,
  completed_at    TIMESTAMPTZ,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(user_id, lesson_id)
);

CREATE INDEX idx_education_progress_user ON education_progress(user_id);
CREATE INDEX idx_education_progress_lesson ON education_progress(lesson_id);
CREATE INDEX idx_education_progress_status ON education_progress(user_id, status);
CREATE INDEX idx_education_progress_completed ON education_progress(completed_at DESC) WHERE completed_at IS NOT NULL;

CREATE TRIGGER update_education_progress_updated_at BEFORE UPDATE ON education_progress
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- Certificates
-- ============================================

CREATE TABLE education_certificates (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id         UUID NOT NULL REFERENCES education_courses(id) ON DELETE CASCADE,
  certificate_url   TEXT,
  verification_code TEXT NOT NULL UNIQUE,
  final_score       INTEGER,
  issued_at         TIMESTAMPTZ DEFAULT NOW(),
  expires_at        TIMESTAMPTZ, -- NULL = never expires
  
  UNIQUE(user_id, course_id)
);

CREATE INDEX idx_education_certificates_user ON education_certificates(user_id);
CREATE INDEX idx_education_certificates_course ON education_certificates(course_id);
CREATE INDEX idx_education_certificates_verification ON education_certificates(verification_code);

-- ============================================
-- Code Sandbox Sessions (Optional)
-- ============================================

CREATE TABLE education_sandbox_sessions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id       UUID REFERENCES education_lessons(id) ON DELETE SET NULL,
  language        TEXT NOT NULL,
  code            TEXT NOT NULL,
  output          TEXT,
  status          TEXT CHECK (status IN ('pending', 'running', 'success', 'error', 'timeout')),
  execution_time  INTEGER, -- milliseconds
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_sandbox_sessions_user ON education_sandbox_sessions(user_id);
CREATE INDEX idx_sandbox_sessions_lesson ON education_sandbox_sessions(lesson_id);
CREATE INDEX idx_sandbox_sessions_created ON education_sandbox_sessions(created_at DESC);

-- Auto-cleanup old sandbox sessions (keep last 30 days)
CREATE INDEX idx_sandbox_cleanup ON education_sandbox_sessions(created_at) WHERE created_at < NOW() - INTERVAL '30 days';

-- ============================================
-- Helper Functions
-- ============================================

-- Update course enrollment progress
CREATE OR REPLACE FUNCTION update_course_enrollment_progress()
RETURNS TRIGGER AS $$
DECLARE
  v_course_id UUID;
  v_total_lessons INTEGER;
  v_completed_lessons INTEGER;
  v_progress_pct INTEGER;
BEGIN
  -- Get course_id from lesson
  SELECT course_id INTO v_course_id
  FROM education_lessons
  WHERE id = NEW.lesson_id;
  
  -- Count total and completed lessons
  SELECT COUNT(*) INTO v_total_lessons
  FROM education_lessons
  WHERE course_id = v_course_id;
  
  SELECT COUNT(*) INTO v_completed_lessons
  FROM education_progress ep
  JOIN education_lessons el ON el.id = ep.lesson_id
  WHERE ep.user_id = NEW.user_id
    AND el.course_id = v_course_id
    AND ep.status = 'completed';
  
  -- Calculate progress percentage
  v_progress_pct := ROUND((v_completed_lessons::NUMERIC / v_total_lessons::NUMERIC) * 100);
  
  -- Update enrollment
  UPDATE education_enrollments
  SET 
    progress_pct = v_progress_pct,
    completed_at = CASE 
      WHEN v_progress_pct = 100 THEN NOW()
      ELSE completed_at
    END,
    status = CASE 
      WHEN v_progress_pct = 100 THEN 'completed'
      ELSE status
    END,
    last_accessed = NOW()
  WHERE user_id = NEW.user_id
    AND course_id = v_course_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-update course progress
CREATE TRIGGER trigger_update_course_progress
AFTER INSERT OR UPDATE ON education_progress
FOR EACH ROW
WHEN (NEW.status = 'completed')
EXECUTE FUNCTION update_course_enrollment_progress();

-- Get user's learning statistics
CREATE OR REPLACE FUNCTION user_learning_stats(p_user_id UUID)
RETURNS TABLE(
  total_courses INTEGER,
  completed_courses INTEGER,
  in_progress_courses INTEGER,
  total_lessons_completed INTEGER,
  total_time_spent INTEGER,
  certificates_earned INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    COUNT(DISTINCT e.course_id)::INTEGER as total_courses,
    COUNT(DISTINCT CASE WHEN e.status = 'completed' THEN e.course_id END)::INTEGER as completed_courses,
    COUNT(DISTINCT CASE WHEN e.status = 'active' THEN e.course_id END)::INTEGER as in_progress_courses,
    COUNT(DISTINCT CASE WHEN p.status = 'completed' THEN p.lesson_id END)::INTEGER as total_lessons_completed,
    COALESCE(SUM(p.time_spent), 0)::INTEGER as total_time_spent,
    COUNT(DISTINCT c.id)::INTEGER as certificates_earned
  FROM education_enrollments e
  LEFT JOIN education_progress p ON p.user_id = e.user_id
  LEFT JOIN education_certificates c ON c.user_id = e.user_id
  WHERE e.user_id = p_user_id;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- Seed Data: Categories
-- ============================================

INSERT INTO education_categories (name, slug, description, icon, sort_order) VALUES
  ('Web Development', 'web-development', 'HTML, CSS, JavaScript fundamentals for building websites', '🌐', 1),
  ('Programming', 'programming', 'Java, Python, C++ and other programming languages', '💻', 2),
  ('Databases', 'databases', 'SQL, PostgreSQL, database design and management', '🗄️', 3),
  ('Design', 'design', 'Colors, UI/UX, accessibility and visual design', '🎨', 4),
  ('Career Skills', 'career-skills', 'Interview prep, resume building, and career transition', '💼', 5)
ON CONFLICT (slug) DO NOTHING;

-- ============================================
-- Seed Data: Sample Courses
-- ============================================

-- Java Programming
INSERT INTO education_courses (category_id, title, slug, description, difficulty, estimated_hours, is_published)
SELECT 
  id, 
  'Java Programming', 
  'java-programming',
  'Complete Java tutorial from basics to advanced topics including OOP, data structures, and file handling',
  'beginner',
  40,
  true
FROM education_categories WHERE slug = 'programming'
ON CONFLICT (slug) DO NOTHING;

-- HTML Fundamentals
INSERT INTO education_courses (category_id, title, slug, description, difficulty, estimated_hours, is_published)
SELECT 
  id, 
  'HTML Fundamentals', 
  'html-fundamentals',
  'Learn HTML - the foundation of web development. Build your first website from scratch.',
  'beginner',
  10,
  true
FROM education_categories WHERE slug = 'web-development'
ON CONFLICT (slug) DO NOTHING;

-- SQL Database Management
INSERT INTO education_courses (category_id, title, slug, description, difficulty, estimated_hours, is_published)
SELECT 
  id, 
  'SQL Database Management', 
  'sql-database',
  'Master SQL for data management, analysis, and database design. Learn PostgreSQL and more.',
  'beginner',
  15,
  true
FROM education_categories WHERE slug = 'databases'
ON CONFLICT (slug) DO NOTHING;

-- Web Design & Colors
INSERT INTO education_courses (category_id, title, slug, description, difficulty, estimated_hours, is_published)
SELECT 
  id, 
  'Web Design & Color Theory', 
  'web-design-colors',
  'Learn color theory, accessibility, and professional web design principles',
  'beginner',
  8,
  true
FROM education_categories WHERE slug = 'design'
ON CONFLICT (slug) DO NOTHING;

-- ============================================
-- Permissions for Education Portal
-- ============================================

INSERT INTO permissions (resource, action, description) VALUES
  ('education', 'read', 'View education courses and lessons'),
  ('education', 'enroll', 'Enroll in courses'),
  ('education', 'complete', 'Complete lessons and earn certificates'),
  ('education', 'admin', 'Manage courses and content')
ON CONFLICT (resource, action) DO NOTHING;

-- Grant education access to all users
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name IN ('customer', 'support', 'staff', 'admin')
  AND p.resource = 'education'
  AND p.action IN ('read', 'enroll', 'complete')
ON CONFLICT DO NOTHING;

-- Grant admin access to managers and admins
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name IN ('admin', 'super_admin')
  AND p.resource = 'education'
  AND p.action = 'admin'
ON CONFLICT DO NOTHING;

-- ============================================
-- Grant Permissions
-- ============================================

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO your_app_user;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO your_app_user;

COMMIT;
