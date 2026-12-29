import { Language, MonthlyClosingTrackingStatus } from '../types';
import { TrustScoreActionKey, TrustScoreComplianceItem } from './trustScore';

const COMPLIANCE_ITEM_LABELS: Record<Language, Record<TrustScoreComplianceItem['key'], string>> = {
  pt: {
    nif: 'NIF válido (AGT)',
    alvaraNumber: 'N.º Alvará / SIGTUR',
    alvaraExpiresAt: 'Validade do alvará',
    alvaraDocument: 'Documento do alvará anexado',
    staffCount: 'N.º de funcionários',
    capacityValue: 'Capacidade declarada',
  },
  en: {
    nif: 'Valid NIF (tax ID)',
    alvaraNumber: 'License / SIGTUR number',
    alvaraExpiresAt: 'License expiry date',
    alvaraDocument: 'License document uploaded',
    staffCount: 'Staff count',
    capacityValue: 'Declared capacity',
  },
  fr: {
    nif: 'NIF valide',
    alvaraNumber: 'N° Licence / SIGTUR',
    alvaraExpiresAt: 'Date d’expiration licence',
    alvaraDocument: 'Document de licence joint',
    staffCount: 'Effectif déclaré',
    capacityValue: 'Capacité déclarée',
  },
};

export function getTrustComplianceItemLabel(
  key: TrustScoreComplianceItem['key'],
  lang: Language
): string {
  return COMPLIANCE_ITEM_LABELS[lang]?.[key] || COMPLIANCE_ITEM_LABELS.pt[key];
}

const CLOSING_STATUS_LABELS: Record<Language, Record<MonthlyClosingTrackingStatus, string>> = {
  pt: {
    not_required_yet: 'Ainda não exigível',
    pending: 'Pendente (dentro do prazo 1–5)',
    confirmed_on_time: 'Entregue no prazo',
    confirmed_overdue: 'Entregue em atraso',
    overdue_1m: 'Em atraso (1 mês)',
    overdue_2m_plus: 'Em atraso (2+ meses seguidos)',
  },
  en: {
    not_required_yet: 'Not required yet',
    pending: 'Pending (within days 1–5)',
    confirmed_on_time: 'Submitted on time',
    confirmed_overdue: 'Submitted late',
    overdue_1m: 'Overdue (1 month)',
    overdue_2m_plus: 'Overdue (2+ consecutive months)',
  },
  fr: {
    not_required_yet: 'Pas encore requis',
    pending: 'En attente (délai jours 1–5)',
    confirmed_on_time: 'Soumise dans les délais',
    confirmed_overdue: 'Soumise en retard',
    overdue_1m: 'En retard (1 mois)',
    overdue_2m_plus: 'En retard (2+ mois consécutifs)',
  },
};

export function getTrustClosingStatusLabel(
  status: MonthlyClosingTrackingStatus,
  lang: Language
): string {
  return CLOSING_STATUS_LABELS[lang]?.[status] || CLOSING_STATUS_LABELS.pt[status];
}

const ACTION_TEXT: Record<
  Language,
  Record<TrustScoreActionKey, { missingLabel: string; recommendation: string }>
> = {
  pt: {
    coverPhoto: {
      missingLabel: 'Foto de capa',
      recommendation: 'Adiciona uma foto real de entrada/capa para aumentar a confiança dos turistas.',
    },
    video: {
      missingLabel: 'Vídeo promocional',
      recommendation: 'Adiciona um vídeo curto real do espaço ou serviço para valorizar o perfil.',
    },
    description: {
      missingLabel: 'Descrição detalhada (mín. 20 car.)',
      recommendation: 'Escreve uma descrição clara dos serviços e pontos fortes da tua entidade.',
    },
    basePrice: {
      missingLabel: 'Preço base',
      recommendation: 'Define um preço base indicativo em Kz para facilitar a decisão dos turistas.',
    },
    catalog: {
      missingLabel: 'Catálogo de serviços',
      recommendation: 'Publica pelo menos um quarto, prato, passeio ou serviço no catálogo.',
    },
    validGps: {
      missingLabel: 'Localização GPS válida',
      recommendation: 'Marca e confirma coordenadas GPS válidas em Angola.',
    },
    nif: {
      missingLabel: 'NIF válido',
      recommendation: 'Preenche um NIF angolano válido na secção de conformidade documental.',
    },
    alvaraNumber: {
      missingLabel: 'N.º do alvará / SIGTUR',
      recommendation: 'Regista o número oficial do alvará ou licença SIGTUR (ou solicita dispensa ao Admin).',
    },
    alvaraExpiresAt: {
      missingLabel: 'Data de validade do alvará',
      recommendation: 'Indica a data de validade atualizada do alvará/licença.',
    },
    alvaraExpired: {
      missingLabel: 'Alvará expirado',
      recommendation: 'Renova urgentemente o alvará expirado e envia o novo comprovativo.',
    },
    alvaraExpiringSoon: {
      missingLabel: 'Alvará a expirar em breve',
      recommendation: 'Prepara a renovação do alvará antes do vencimento para evitar suspensão documental.',
    },
    alvaraDocument: {
      missingLabel: 'Comprovativo do alvará',
      recommendation: 'Faz upload do documento do alvará/licença em PDF ou imagem legível.',
    },
    staffCount: {
      missingLabel: 'N.º de funcionários',
      recommendation: 'Atualiza o número de funcionários no perfil ou no fecho mensal.',
    },
    capacityValue: {
      missingLabel: 'Capacidade operacional',
      recommendation: 'Define a capacidade (quartos, mesas, lugares ou vagas) na secção de conformidade.',
    },
    monthlyClosingOverdue2m: {
      missingLabel: 'Fechos mensais em atraso (2+ meses)',
      recommendation: 'Submete imediatamente os fechos mensais em atraso para evitar revisão de destaque/suspensão.',
    },
    monthlyClosingOverdue1m: {
      missingLabel: 'Fecho mensal em atraso',
      recommendation: 'Submete o fecho mensal do período anterior para regularizar a tua situação.',
    },
    monthlyClosingPending: {
      missingLabel: 'Fecho mensal pendente (prazo dias 1–5)',
      recommendation: 'Confirma o fecho mensal antes do dia 5 para manter pontuação máxima neste pilar.',
    },
    slowResponse: {
      missingLabel: 'Tempo de resposta acima do ideal',
      recommendation: 'Responde mais rapidamente às mensagens dos turistas (ideal: até 30–60 minutos).',
    },
    lowReviews: {
      missingLabel: 'Avaliação média abaixo de 4.0★',
      recommendation: 'Revê os comentários verificados dos clientes e responde com ações concretas de melhoria.',
    },
    entityStatusExpired: {
      missingLabel: 'Estado: Documentos expirados',
      recommendation: 'Regulariza os documentos expirados para voltar ao estado Verificado.',
    },
    entityStatusSuspended: {
      missingLabel: 'Estado: Entidade suspensa',
      recommendation: 'Contacta a equipa NHIMY para esclarecer e regularizar a suspensão.',
    },
    entityStatusRejected: {
      missingLabel: 'Estado: Verificação rejeitada',
      recommendation: 'Corrige os dados apontados pela equipa NHIMY e solicita nova verificação.',
    },
  },
  en: {
    coverPhoto: {
      missingLabel: 'Cover photo',
      recommendation: 'Add a real entrance/cover photo to build trust with travelers.',
    },
    video: {
      missingLabel: 'Promotional video',
      recommendation: 'Add a short real video showcasing your property or service.',
    },
    description: {
      missingLabel: 'Detailed description (min 20 chars)',
      recommendation: 'Write a clear description covering your services and highlights.',
    },
    basePrice: {
      missingLabel: 'Base price',
      recommendation: 'Set an indicative base price in AOA so travelers can plan easily.',
    },
    catalog: {
      missingLabel: 'Service catalog',
      recommendation: 'Publish at least one room, dish, tour, or service in your catalog.',
    },
    validGps: {
      missingLabel: 'Valid GPS location',
      recommendation: 'Pin and confirm valid GPS coordinates inside Angola.',
    },
    nif: {
      missingLabel: 'Valid NIF (tax ID)',
      recommendation: 'Enter a valid Angolan NIF in the documentary compliance section.',
    },
    alvaraNumber: {
      missingLabel: 'License / SIGTUR number',
      recommendation: 'Register your official license/SIGTUR number (or request an admin exemption).',
    },
    alvaraExpiresAt: {
      missingLabel: 'License expiry date',
      recommendation: 'Provide the current expiration date of your license.',
    },
    alvaraExpired: {
      missingLabel: 'Expired license',
      recommendation: 'Renew your expired license urgently and upload the new proof.',
    },
    alvaraExpiringSoon: {
      missingLabel: 'License expiring soon',
      recommendation: 'Renew your license ahead of expiry to avoid documentary suspension.',
    },
    alvaraDocument: {
      missingLabel: 'License document proof',
      recommendation: 'Upload a legible PDF or image of your license document.',
    },
    staffCount: {
      missingLabel: 'Staff count',
      recommendation: 'Update your current staff count in your profile or monthly closing.',
    },
    capacityValue: {
      missingLabel: 'Operational capacity',
      recommendation: 'Set your capacity (rooms, tables, seats, or slots) in compliance.',
    },
    monthlyClosingOverdue2m: {
      missingLabel: 'Monthly closings overdue (2+ months)',
      recommendation: 'Submit overdue monthly closings immediately to avoid review of highlight/suspension.',
    },
    monthlyClosingOverdue1m: {
      missingLabel: 'Monthly closing overdue',
      recommendation: 'Submit the previous period’s monthly closing to regularize your account.',
    },
    monthlyClosingPending: {
      missingLabel: 'Monthly closing pending (days 1–5)',
      recommendation: 'Confirm the monthly closing before the 5th to keep full marks.',
    },
    slowResponse: {
      missingLabel: 'Response time above target',
      recommendation: 'Reply faster to tourist inquiries (ideal: under 30–60 minutes).',
    },
    lowReviews: {
      missingLabel: 'Average rating below 4.0★',
      recommendation: 'Review verified feedback and respond with concrete service improvements.',
    },
    entityStatusExpired: {
      missingLabel: 'Status: Expired documents',
      recommendation: 'Update expired documents to return to Verified status.',
    },
    entityStatusSuspended: {
      missingLabel: 'Status: Suspended',
      recommendation: 'Contact the NHIMY team to resolve the suspension.',
    },
    entityStatusRejected: {
      missingLabel: 'Status: Verification rejected',
      recommendation: 'Fix the issues noted by the NHIMY team and request re-verification.',
    },
  },
  fr: {
    coverPhoto: {
      missingLabel: 'Photo de couverture',
      recommendation: 'Ajoutez une vraie photo d’entrée/couverture pour inspirer confiance.',
    },
    video: {
      missingLabel: 'Vidéo promotionnelle',
      recommendation: 'Ajoutez une courte vidéo réelle de votre établissement ou service.',
    },
    description: {
      missingLabel: 'Description détaillée (min. 20 car.)',
      recommendation: 'Rédigez une description claire de vos services et atouts.',
    },
    basePrice: {
      missingLabel: 'Prix de base',
      recommendation: 'Définissez un prix de base indicatif en Kz pour aider les voyageurs.',
    },
    catalog: {
      missingLabel: 'Catalogue de services',
      recommendation: 'Publiez au moins une chambre, un plat, une excursion ou un service.',
    },
    validGps: {
      missingLabel: 'Position GPS valide',
      recommendation: 'Placez et confirmez des coordonnées GPS valides en Angola.',
    },
    nif: {
      missingLabel: 'NIF valide',
      recommendation: 'Renseignez un NIF angolais valide dans la section conformité.',
    },
    alvaraNumber: {
      missingLabel: 'N° licence / SIGTUR',
      recommendation: 'Saisissez le numéro officiel de licence/SIGTUR (ou demandez une dispense).',
    },
    alvaraExpiresAt: {
      missingLabel: 'Date d’expiration de licence',
      recommendation: 'Indiquez la date de validité à jour de votre licence.',
    },
    alvaraExpired: {
      missingLabel: 'Licence expirée',
      recommendation: 'Renouvelez rapidement votre licence expirée et importez le nouveau justificatif.',
    },
    alvaraExpiringSoon: {
      missingLabel: 'Licence bientôt expirée',
      recommendation: 'Anticipez le renouvellement avant l’échéance pour éviter la suspension.',
    },
    alvaraDocument: {
      missingLabel: 'Justificatif de licence',
      recommendation: 'Importez le document de licence lisible (PDF ou image).',
    },
    staffCount: {
      missingLabel: 'Effectif',
      recommendation: 'Mettez à jour le nombre d’employés dans le profil ou la clôture mensuelle.',
    },
    capacityValue: {
      missingLabel: 'Capacité opérationnelle',
      recommendation: 'Indiquez votre capacité (chambres, tables, places ou créneaux).',
    },
    monthlyClosingOverdue2m: {
      missingLabel: 'Clôtures mensuelles en retard (2+ mois)',
      recommendation: 'Soumettez immédiatement vos clôtures en retard pour éviter une révision.',
    },
    monthlyClosingOverdue1m: {
      missingLabel: 'Clôture mensuelle en retard',
      recommendation: 'Soumettez la clôture du mois précédent pour régulariser votre profil.',
    },
    monthlyClosingPending: {
      missingLabel: 'Clôture mensuelle en attente (jours 1–5)',
      recommendation: 'Confirmez la clôture avant le 5 du mois pour conserver la note maximale.',
    },
    slowResponse: {
      missingLabel: 'Temps de réponse élevé',
      recommendation: 'Répondez plus rapidement aux voyageurs (idéal : moins de 30–60 minutes).',
    },
    lowReviews: {
      missingLabel: 'Note moyenne inférieure à 4.0★',
      recommendation: 'Analysez les avis vérifiés et apportez des améliorations concrètes.',
    },
    entityStatusExpired: {
      missingLabel: 'Statut : Documents expirés',
      recommendation: 'Mettez à jour vos documents expirés pour redevenir Vérifié.',
    },
    entityStatusSuspended: {
      missingLabel: 'Statut : Entité suspendue',
      recommendation: 'Contactez l’équipe NHIMY pour régulariser la suspension.',
    },
    entityStatusRejected: {
      missingLabel: 'Statut : Vérification refusée',
      recommendation: 'Corrigez les éléments signalés et demandez une nouvelle vérification.',
    },
  },
};

export function getTrustActionLabel(
  key: TrustScoreActionKey,
  lang: Language
): { missingLabel: string; recommendation: string } {
  return ACTION_TEXT[lang]?.[key] || ACTION_TEXT.pt[key];
}
