-- Refresh only the known seeded About-page copy that predates the current
-- Independent Product Engineer & AI Builder role. Any CMS-edited value that
-- differs from the legacy seed is preserved.

UPDATE public.page_sections AS section
SET
  label = CASE
    WHEN section.label = 'About · 01 Hero — Beyond a Job Title'
      THEN 'About · 01 Hero — Independent Product Engineer & AI Builder'
    ELSE section.label
  END,
  config = COALESCE(section.config, '{}'::jsonb) || jsonb_strip_nulls(jsonb_build_object(
    'eyebrow', CASE
      WHEN section.config->>'eyebrow' = 'PRODUCT DESIGNER · AI BUILDER'
        THEN 'INDEPENDENT PRODUCT ENGINEER · AI BUILDER'
    END,
    'lead', CASE
      WHEN section.config->>'lead' = 'I turn complex problems into usable digital products through product design, AI, low-code, and automation.'
        THEN 'I work independently with businesses and teams to transform ideas, business challenges, and workflows into practical digital products.'
    END
  ))
WHERE section.section_type = 'about_hero'
  AND section.page_id = (SELECT id FROM public.pages WHERE slug = 'about' LIMIT 1)
  AND (
    section.config->>'eyebrow' = 'PRODUCT DESIGNER · AI BUILDER'
    OR section.config->>'lead' = 'I turn complex problems into usable digital products through product design, AI, low-code, and automation.'
  );

UPDATE public.page_sections AS section
SET
  label = CASE
    WHEN section.label = 'About · 02 My Journey — From Mechanical to AI'
      THEN 'About · 02 My Journey — From Engineering to Product Building'
    ELSE section.label
  END,
  config = COALESCE(section.config, '{}'::jsonb) || jsonb_strip_nulls(jsonb_build_object(
    'eyebrow', CASE
      WHEN section.config->>'eyebrow' = 'SIGNATURE EVOLUTION'
        THEN 'MY JOURNEY'
    END,
    'title', CASE
      WHEN section.config->>'title' = 'From Mechanical Design to AI'
        THEN 'From Mechanical Engineering to Independent Product Building'
    END,
    'subtitle', CASE
      WHEN section.config->>'subtitle' = 'A visual progression connecting physical engineering, visual craft, human-centered UX, low-code delivery, and autonomous AI systems.'
        THEN 'A path from industry and visual design to enterprise UX/UI, product engineering, and AI-assisted digital products.'
    END
  ))
WHERE section.section_type = 'about_journey'
  AND section.page_id = (SELECT id FROM public.pages WHERE slug = 'about' LIMIT 1)
  AND (
    section.config->>'eyebrow' = 'SIGNATURE EVOLUTION'
    OR section.config->>'title' = 'From Mechanical Design to AI'
    OR section.config->>'subtitle' = 'A visual progression connecting physical engineering, visual craft, human-centered UX, low-code delivery, and autonomous AI systems.'
  );

-- Public About pages render the frozen published_snapshot, so refresh the same
-- legacy fields there while leaving every customized value and all other
-- sections untouched.
WITH about_pages AS (
  SELECT id, published_snapshot
  FROM public.pages
  WHERE slug = 'about'
    AND jsonb_typeof(published_snapshot) = 'array'
), refreshed_snapshots AS (
  SELECT
    page.id,
    jsonb_agg(
      CASE
        WHEN section.data->>'section_type' = 'about_hero'
          AND (
            section.data->'config'->>'eyebrow' = 'PRODUCT DESIGNER · AI BUILDER'
            OR section.data->'config'->>'lead' = 'I turn complex problems into usable digital products through product design, AI, low-code, and automation.'
          )
        THEN section.data || jsonb_strip_nulls(jsonb_build_object(
          'label', CASE
            WHEN section.data->>'label' = 'About · 01 Hero — Beyond a Job Title'
              THEN 'About · 01 Hero — Independent Product Engineer & AI Builder'
          END,
          'config', COALESCE(section.data->'config', '{}'::jsonb) || jsonb_strip_nulls(jsonb_build_object(
            'eyebrow', CASE
              WHEN section.data->'config'->>'eyebrow' = 'PRODUCT DESIGNER · AI BUILDER'
                THEN 'INDEPENDENT PRODUCT ENGINEER · AI BUILDER'
            END,
            'lead', CASE
              WHEN section.data->'config'->>'lead' = 'I turn complex problems into usable digital products through product design, AI, low-code, and automation.'
                THEN 'I work independently with businesses and teams to transform ideas, business challenges, and workflows into practical digital products.'
            END
          ))
        ))
        WHEN section.data->>'section_type' = 'about_journey'
          AND (
            section.data->'config'->>'eyebrow' = 'SIGNATURE EVOLUTION'
            OR section.data->'config'->>'title' = 'From Mechanical Design to AI'
            OR section.data->'config'->>'subtitle' = 'A visual progression connecting physical engineering, visual craft, human-centered UX, low-code delivery, and autonomous AI systems.'
          )
        THEN section.data || jsonb_strip_nulls(jsonb_build_object(
          'label', CASE
            WHEN section.data->>'label' = 'About · 02 My Journey — From Mechanical to AI'
              THEN 'About · 02 My Journey — From Engineering to Product Building'
          END,
          'config', COALESCE(section.data->'config', '{}'::jsonb) || jsonb_strip_nulls(jsonb_build_object(
            'eyebrow', CASE
              WHEN section.data->'config'->>'eyebrow' = 'SIGNATURE EVOLUTION'
                THEN 'MY JOURNEY'
            END,
            'title', CASE
              WHEN section.data->'config'->>'title' = 'From Mechanical Design to AI'
                THEN 'From Mechanical Engineering to Independent Product Building'
            END,
            'subtitle', CASE
              WHEN section.data->'config'->>'subtitle' = 'A visual progression connecting physical engineering, visual craft, human-centered UX, low-code delivery, and autonomous AI systems.'
                THEN 'A path from industry and visual design to enterprise UX/UI, product engineering, and AI-assisted digital products.'
            END
          ))
        ))
        ELSE section.data
      END
      ORDER BY section.ordinality
    ) AS snapshot
  FROM about_pages AS page
  CROSS JOIN LATERAL jsonb_array_elements(page.published_snapshot)
    WITH ORDINALITY AS section(data, ordinality)
  GROUP BY page.id
)
UPDATE public.pages AS page
SET
  published_snapshot = refreshed.snapshot,
  updated_at = NOW()
FROM refreshed_snapshots AS refreshed
WHERE page.id = refreshed.id
  AND page.published_snapshot IS DISTINCT FROM refreshed.snapshot;
