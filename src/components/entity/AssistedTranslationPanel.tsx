import React, { useState } from 'react';
import { useTranslation } from '../../i18n';
import type { Language } from '../../types';
import {
  AlertTriangle,
  CheckCircle2,
  Languages,
  Loader2,
  Sparkles,
} from 'lucide-react';

interface AssistedTranslationPanelProps {
  descriptionPt: string;
  descriptionEn: string;
  descriptionFr: string;
  onApplyApproved: (approved: Partial<Record<Language, string>>) => void;
}

const LANG_META: Record<Language, { label: string; short: string }> = {
  pt: { label: 'Português (PT)', short: 'PT' },
  en: { label: 'English (EN)', short: 'EN' },
  fr: { label: 'Français (FR)', short: 'FR' },
};

const COPY: Record<
  Language,
  {
    writeSourceFirst: (langLabel: string) => string;
    offlineErr: string;
    unavailableErr: string;
    draftsGenerated: string;
    networkErr: string;
    appliedNotice: string;
    title: string;
    subtitle: string;
    sourceLangAria: string;
    sourceOption: (short: string) => string;
    generating: string;
    suggestBtn: string;
    draftLabel: (langLabel: string) => string;
    approvedBadge: string;
    pendingReviewBadge: string;
    approveCheckbox: (short: string) => string;
    applyBtn: (done: number, total: number) => string;
    discardBtn: string;
  }
> = {
  pt: {
    writeSourceFirst: (l) => `Escreva primeiro a descrição em ${l}.`,
    offlineErr: 'Sem ligação à internet para gerar sugestões de tradução.',
    unavailableErr: 'O serviço de sugestão de tradução está indisponível neste momento.',
    draftsGenerated:
      'Rascunhos gerados. Reveja e edite cada idioma se necessário e marque a aprovação explícita antes de aplicar.',
    networkErr: 'Falha de rede ao contactar o serviço de tradução.',
    appliedNotice:
      'Traduções aprovadas aplicadas ao formulário. Clique em "Guardar alterações" abaixo para publicar.',
    title: 'Tradução Assistida PT / EN / FR (com revisão humana obrigatória)',
    subtitle:
      'Nada é publicado automaticamente: os rascunhos só entram no formulário depois da sua revisão e aprovação explícita por idioma.',
    sourceLangAria: 'Idioma de origem',
    sourceOption: (s) => `Origem: ${s}`,
    generating: 'A gerar...',
    suggestBtn: 'Sugerir traduções',
    draftLabel: (l) => `Rascunho — ${l}`,
    approvedBadge: 'Aprovado',
    pendingReviewBadge: 'Por rever',
    approveCheckbox: (s) => `Revi e aprovo este texto em ${s}`,
    applyBtn: (d, t) => `Aplicar aprovadas (${d}/${t})`,
    discardBtn: 'Descartar rascunhos',
  },
  en: {
    writeSourceFirst: (l) => `Please write the description in ${l} first.`,
    offlineErr: 'No internet connection to generate translation drafts.',
    unavailableErr: 'The translation suggestion service is currently unavailable.',
    draftsGenerated:
      'Drafts generated. Review and edit each language if needed, then explicitly approve before applying.',
    networkErr: 'Network failure while contacting the translation service.',
    appliedNotice:
      'Approved translations applied to the form. Click "Save changes" below to publish.',
    title: 'Assisted Translation PT / EN / FR (mandatory human review)',
    subtitle:
      'Nothing is published automatically: drafts only enter the form after your explicit review and approval per language.',
    sourceLangAria: 'Source language',
    sourceOption: (s) => `Source: ${s}`,
    generating: 'Generating...',
    suggestBtn: 'Suggest translations',
    draftLabel: (l) => `Draft — ${l}`,
    approvedBadge: 'Approved',
    pendingReviewBadge: 'Pending review',
    approveCheckbox: (s) => `I reviewed and approve this ${s} text`,
    applyBtn: (d, t) => `Apply approved (${d}/${t})`,
    discardBtn: 'Discard drafts',
  },
  fr: {
    writeSourceFirst: (l) => `Veuillez d’abord rédiger la description en ${l}.`,
    offlineErr: 'Aucune connexion internet pour générer les suggestions de traduction.',
    unavailableErr: 'Le service de suggestion de traduction est momentanément indisponible.',
    draftsGenerated:
      'Brouillons générés. Relisez et modifiez chaque langue si nécessaire, puis validez explicitement avant d’appliquer.',
    networkErr: 'Erreur réseau lors de la connexion au service de traduction.',
    appliedNotice:
      'Traductions approuvées appliquées au formulaire. Cliquez sur « Enregistrer les modifications » ci-dessous pour publier.',
    title: 'Traduction Assistée PT / EN / FR (relecture humaine obligatoire)',
    subtitle:
      'Rien n’est publié automatiquement : les brouillons n’entrent dans le formulaire qu’après votre relecture et validation explicite par langue.',
    sourceLangAria: 'Langue source',
    sourceOption: (s) => `Source : ${s}`,
    generating: 'Génération...',
    suggestBtn: 'Suggérer des traductions',
    draftLabel: (l) => `Brouillon — ${l}`,
    approvedBadge: 'Approuvé',
    pendingReviewBadge: 'À relire',
    approveCheckbox: (s) => `J’ai relu et j’approuve ce texte en ${s}`,
    applyBtn: (d, t) => `Appliquer validées (${d}/${t})`,
    discardBtn: 'Supprimer les brouillons',
  },
};

export const AssistedTranslationPanel: React.FC<AssistedTranslationPanelProps> = ({
  descriptionPt,
  descriptionEn,
  descriptionFr,
  onApplyApproved,
}) => {
  const { language } = useTranslation();
  const c = COPY[language];

  const [sourceLang, setSourceLang] = useState<Language>('pt');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);

  const [drafts, setDrafts] = useState<Partial<Record<Language, string>>>({});
  const [approvedMap, setApprovedMap] = useState<Partial<Record<Language, boolean>>>({});

  const getSourceText = (lang: Language): string => {
    if (lang === 'pt') return descriptionPt.trim();
    if (lang === 'en') return descriptionEn.trim();
    return descriptionFr.trim();
  };

  const targetLangs = (['pt', 'en', 'fr'] as Language[]).filter((l) => l !== sourceLang);
  const hasDrafts = targetLangs.some((l) => Boolean(drafts[l]?.trim()));
  const approvedCount = targetLangs.filter(
    (l) => Boolean(approvedMap[l]) && Boolean(drafts[l]?.trim())
  ).length;

  const handleGenerateDrafts = async () => {
    const sourceText = getSourceText(sourceLang);
    if (!sourceText) {
      setErrorMsg(c.writeSourceFirst(LANG_META[sourceLang].label));
      return;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setErrorMsg(c.offlineErr);
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setNoticeMsg(null);

    try {
      const response = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: sourceText, sourceLang }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        translations?: Partial<Record<Language, string>>;
      };

      if (!response.ok || !data.translations) {
        setErrorMsg(data.error || c.unavailableErr);
        return;
      }

      const nextDrafts: Partial<Record<Language, string>> = {};
      for (const lang of targetLangs) {
        const candidate = data.translations[lang];
        if (typeof candidate === 'string' && candidate.trim()) {
          nextDrafts[lang] = candidate.trim();
        }
      }

      setDrafts(nextDrafts);
      // Mandatory human review: never pre-approve any draft
      setApprovedMap({});
      setNoticeMsg(c.draftsGenerated);
    } catch {
      setErrorMsg(c.networkErr);
    } finally {
      setLoading(false);
    }
  };

  const handleApplySelected = () => {
    const payload: Partial<Record<Language, string>> = {};
    for (const lang of targetLangs) {
      if (approvedMap[lang] && drafts[lang]?.trim()) {
        payload[lang] = drafts[lang]!.trim();
      }
    }
    if (Object.keys(payload).length === 0) return;

    onApplyApproved(payload);
    setDrafts({});
    setApprovedMap({});
    setNoticeMsg(c.appliedNotice);
  };

  return (
    <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200 space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="font-extrabold text-[#0B2545] flex items-center gap-1.5">
            <Languages className="w-4 h-4 text-[#EA580C]" />
            <span>{c.title}</span>
          </h4>
          <p className="text-[11px] text-slate-600 mt-0.5">{c.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={sourceLang}
            onChange={(e) => {
              setSourceLang(e.target.value as Language);
              setDrafts({});
              setApprovedMap({});
              setErrorMsg(null);
            }}
            className="px-2.5 py-2 rounded-lg border border-blue-200 bg-white font-bold text-[#0B2545]"
            aria-label={c.sourceLangAria}
          >
            <option value="pt">{c.sourceOption('PT')}</option>
            <option value="en">{c.sourceOption('EN')}</option>
            <option value="fr">{c.sourceOption('FR')}</option>
          </select>

          <button
            type="button"
            disabled={loading}
            onClick={() => void handleGenerateDrafts()}
            className="px-3.5 py-2 rounded-lg bg-[#0B2545] hover:bg-[#133E87] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-orange-400" />
            )}
            <span>{loading ? c.generating : c.suggestBtn}</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 font-semibold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {noticeMsg && (
        <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{noticeMsg}</span>
        </div>
      )}

      {hasDrafts && (
        <div className="space-y-3 pt-1">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {targetLangs.map((lang) => {
              const draftText = drafts[lang] || '';
              const isApproved = Boolean(approvedMap[lang]);
              return (
                <div
                  key={lang}
                  className={`p-3 rounded-xl border bg-white space-y-2 ${
                    isApproved ? 'border-emerald-400' : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-[#0B2545]">
                      {c.draftLabel(LANG_META[lang].label)}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        isApproved
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {isApproved ? c.approvedBadge : c.pendingReviewBadge}
                    </span>
                  </div>

                  <textarea
                    rows={4}
                    value={draftText}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDrafts((prev) => ({ ...prev, [lang]: val }));
                      // Editing invalidates prior approval until re-checked
                      if (approvedMap[lang]) {
                        setApprovedMap((prev) => ({ ...prev, [lang]: false }));
                      }
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                  />

                  <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-700 select-none">
                    <input
                      type="checkbox"
                      checked={isApproved}
                      onChange={(e) =>
                        setApprovedMap((prev) => ({
                          ...prev,
                          [lang]: e.target.checked,
                        }))
                      }
                      className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    <span>{c.approveCheckbox(LANG_META[lang].short)}</span>
                  </label>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              disabled={approvedCount === 0}
              onClick={handleApplySelected}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-bold cursor-pointer disabled:cursor-not-allowed"
            >
              {c.applyBtn(approvedCount, targetLangs.length)}
            </button>
            <button
              type="button"
              onClick={() => {
                setDrafts({});
                setApprovedMap({});
                setNoticeMsg(null);
              }}
              className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-600 font-bold cursor-pointer"
            >
              {c.discardBtn}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
