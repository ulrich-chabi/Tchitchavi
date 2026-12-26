-- ============================================================================
-- AFROCOMICS N2 v3.1 — Devise par défaut des nouveaux profils en F CFA (XOF)
-- Aligné sur le modèle « Chariow chapitre par chapitre » (XOF par défaut,
-- EUR et USD librement sélectionnables dans Mon compte et dans le Studio).
-- ============================================================================

alter table public.profiles
  alter column preferred_currency set default 'XOF';
