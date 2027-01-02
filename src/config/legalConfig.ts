/**
 * Configuration légale et éditeur unique — Web Label / Afrocomics (Production N3)
 *
 * Centralise l'ensemble des mentions d'identification de l'entreprise mère Web Label.
 * Lorsque Web Label finalise son immatriculation (RCCM, IFU, adresse du siège, domaine
 * officiel et e-mails dédiés), renseignez les variables d'environnement VITE_LEGAL_*
 * dans Vercel (ou mettez à jour les valeurs par défaut ci-dessous) : les 8 documents
 * juridiques du site se mettent à jour automatiquement.
 */

const env = (import.meta.env ?? {}) as Record<string, string | undefined>

function readEnv(key: string): string {
  return (env[key] ?? '').trim()
}

export const LEGAL_CONFIG = {
  brandName: 'Afrocomics',
  operatorName: 'Web Label',
  jurisdictionCountry: 'République du Bénin',
  legalForm: readEnv('VITE_LEGAL_FORM') || 'Entité en cours d’immatriculation (République du Bénin)',
  rccm: readEnv('VITE_LEGAL_RCCM') || 'Numéro RCCM en cours d’attribution (République du Bénin)',
  ifu: readEnv('VITE_LEGAL_IFU') || 'Numéro IFU en cours d’attribution (Direction Générale des Impôts — Bénin)',
  registeredAddress:
    readEnv('VITE_LEGAL_ADDRESS') ||
    'République du Bénin (adresse postale complète publiée dès délivrance de l’immatriculation)',
  publicationDirector: readEnv('VITE_LEGAL_DIRECTOR') || 'Direction de la publication — Web Label',
  contactEmail: readEnv('VITE_LEGAL_CONTACT_EMAIL'),
  legalEmail: readEnv('VITE_LEGAL_EMAIL') || readEnv('VITE_LEGAL_CONTACT_EMAIL'),
  copyrightEmail: readEnv('VITE_LEGAL_COPYRIGHT_EMAIL') || readEnv('VITE_LEGAL_CONTACT_EMAIL'),
  dpoEmail: readEnv('VITE_LEGAL_DPO_EMAIL') || readEnv('VITE_LEGAL_CONTACT_EMAIL'),
  officialDomain: readEnv('VITE_PUBLIC_SITE_URL'),
  apdpStatus:
    readEnv('VITE_LEGAL_APDP_REF') ||
    'Formalités déclaratives auprès de l’APDP (Autorité de Protection des Données à caractère Personnel du Bénin) prévues avant traitement commercial à grande échelle.',
  commissionDisclosure:
    readEnv('VITE_LEGAL_COMMISSION_NOTE') ||
    'Afrocomics ne facture aucun abonnement fixe (0 F CFA par mois). Une commission unique de 10 % du montant payé par l’acheteur est prélevée uniquement lors d’une vente effective (90 % revenant au créateur). Les gains validés sont virés sous 72 heures ouvrées après demande de retrait, sous réserve des vérifications KYC et anti-fraude du prestataire de paiement agréé.',
  hostingFrontend:
    'Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis — diffusion HTTPS mondiale.',
  hostingBackend:
    'Supabase Inc. (infrastructure AWS région Union Européenne — Paris, eu-west-3) — base de données PostgreSQL chiffrée, authentification sécurisée et stockage privé des planches.',
  effectiveDate: '2 janvier 2027',
  documentVersion: '1.1',
} as const

export function formatContactChannel(email: string, roleLabel: string): string {
  if (email) return email
  return `${roleLabel} — adresse dédiée Web Label activée à l’ouverture commerciale`
}
