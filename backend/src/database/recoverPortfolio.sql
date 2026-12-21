-- Public data from the 2026-06-18 backup and the bilingual PDFs in frontend/public/curriculos.
LOCK TABLE projects, settings IN SHARE ROW EXCLUSIVE MODE;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM projects) OR EXISTS (
    SELECT 1 FROM settings WHERE setting_key IN (
      'availability_text', 'availability_text_en', 'job_status_text', 'job_status_text_en', 'resumes_links'
    )
  ) THEN
    RAISE EXCEPTION 'O destino já contém projetos ou configurações que seriam recuperados.';
  END IF;
END;
$$;

INSERT INTO projects (
  id, title, title_en, description, description_en, tech_stack,
  github_url, live_url, thumbnail, featured, created_at, status
) VALUES
  (
    1, 'Dashboard e-simon', 'e-simon dashboard',
    'Dashboard para monitoramento de estações de recarga de veículos elétricos em condomínios.',
    'Dashboard for monitoring electric vehicle charging stations in residential complexes.',
    '["Node-RED", "Vue.js", "MySQL", "JavaScript"]',
    '', 'https://painel.esimon.com.br', '', true, '2026-05-20 00:18:40+00', 'concluido'
  ),
  (
    2, 'Site e-simon', 'e-simon website',
    'Site para divulgação e contato do e-simon.',
    'Website presenting e-simon and providing contact information.',
    '["Wordpress", "Elementor", "Ubuntu server", "Cloudflare"]',
    '', 'https://e-simon.com.br', '', true, '2026-05-22 16:26:06+00', 'concluido'
  );

ALTER TABLE projects ALTER COLUMN id RESTART WITH 3;

INSERT INTO settings (setting_key, setting_value) VALUES
  ('availability_text', 'Disponível para oportunidades Agora'),
  ('availability_text_en', 'Available for opportunities now'),
  ('job_status_text', 'Estagiando'),
  ('job_status_text_en', 'Interning'),
  (
    'resumes_links',
    '[
      {
        "id": 1793241035161,
        "pairId": 1793241035161,
        "order": 0,
        "language": "pt-BR",
        "name": "Currículo Brasil",
        "description": "",
        "url": "/curriculos/curriculo-pt-br-1793241035161.pdf"
      },
      {
        "id": 1793241035162,
        "pairId": 1793241035161,
        "order": 0,
        "language": "en",
        "name": "Resume International EN",
        "description": "",
        "url": "/curriculos/resume-en-1793241035161.pdf"
      }
    ]'::jsonb::text
  );
