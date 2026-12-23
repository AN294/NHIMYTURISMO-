import React, { useMemo, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { useTranslation } from '../../i18n';
import { parseFirestoreTimestampMs } from '../../lib/trustScore';
import { AdminAuditLogDoc, EntityProfileDoc, TouristProfileDoc } from '../../types';

interface AdminEvolutionChartProps {
  entities: EntityProfileDoc[];
  tourists: TouristProfileDoc[];
  auditLogs: AdminAuditLogDoc[];
  isLevel1: boolean;
}

type ChartPeriod = 'week' | 'month';

const VERIFICATION_AUDIT_ACTIONS = new Set([
  'SET_BADGE_STATUS',
  'BULK_GRANT_BADGE',
  'CONFIRM_ENTITY_GPS',
  'UPDATE_VERIFICATION',
]);

function dayKeyFromDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const AdminEvolutionChart: React.FC<AdminEvolutionChartProps> = ({
  entities,
  tourists,
  auditLogs,
  isLevel1,
}) => {
  const { t, language } = useTranslation();
  const locale = language === 'en' ? 'en-US' : language === 'fr' ? 'fr-FR' : 'pt-AO';

  const [period, setPeriod] = useState<ChartPeriod>('week');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [visibleSeries, setVisibleSeries] = useState({
    entities: true,
    tourists: true,
    verifications: true,
  });

  const seriesData = useMemo(() => {
    const daysCount = period === 'week' ? 7 : 30;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const buckets: {
      key: string;
      label: string;
      entities: number;
      tourists: number;
      verifications: number;
    }[] = [];
    const indexByKey: Record<string, number> = {};

    for (let i = daysCount - 1; i >= 0; i -= 1) {
      const d = new Date(today.getTime() - i * 86400000);
      const key = dayKeyFromDate(d);
      indexByKey[key] = buckets.length;
      buckets.push({
        key,
        label: d.toLocaleDateString(locale, { day: '2-digit', month: '2-digit' }),
        entities: 0,
        tourists: 0,
        verifications: 0,
      });
    }

    for (const ent of entities) {
      const ms = parseFirestoreTimestampMs(ent.createdAt);
      if (ms !== null) {
        const key = dayKeyFromDate(new Date(ms));
        const idx = indexByKey[key];
        if (idx !== undefined) buckets[idx].entities += 1;
      }
    }

    for (const tr of tourists) {
      const ms = parseFirestoreTimestampMs(tr.createdAt);
      if (ms !== null) {
        const key = dayKeyFromDate(new Date(ms));
        const idx = indexByKey[key];
        if (idx !== undefined) buckets[idx].tourists += 1;
      }
    }

    if (isLevel1 && auditLogs.length > 0) {
      for (const log of auditLogs) {
        if (!VERIFICATION_AUDIT_ACTIONS.has(log.actionType)) continue;
        // Skip revocations when counting completed verifications/badges
        if (
          log.actionType === 'SET_BADGE_STATUS' &&
          /(expired|pending|remov|expir)/i.test(log.summary || '')
        ) {
          continue;
        }
        const ms = parseFirestoreTimestampMs(log.createdAt);
        if (ms !== null) {
          const key = dayKeyFromDate(new Date(ms));
          const idx = indexByKey[key];
          if (idx !== undefined) buckets[idx].verifications += 1;
        }
      }
    } else {
      for (const ent of entities) {
        if (ent.badgeStatus !== 'active' && ent.verificationStage !== 'approved') continue;
        const ms = parseFirestoreTimestampMs(ent.updatedAt ?? ent.createdAt);
        if (ms !== null) {
          const key = dayKeyFromDate(new Date(ms));
          const idx = indexByKey[key];
          if (idx !== undefined) buckets[idx].verifications += 1;
        }
      }
    }

    const totals = buckets.reduce(
      (acc, b) => ({
        entities: acc.entities + b.entities,
        tourists: acc.tourists + b.tourists,
        verifications: acc.verifications + b.verifications,
      }),
      { entities: 0, tourists: 0, verifications: 0 }
    );

    const maxVal = Math.max(
      1,
      ...buckets.map((b) =>
        Math.max(
          visibleSeries.entities ? b.entities : 0,
          visibleSeries.tourists ? b.tourists : 0,
          visibleSeries.verifications ? b.verifications : 0
        )
      )
    );

    return { buckets, totals, maxVal };
  }, [entities, tourists, auditLogs, isLevel1, period, locale, visibleSeries]);

  const totalAll =
    seriesData.totals.entities +
    seriesData.totals.tourists +
    seriesData.totals.verifications;

  // Responsive SVG geometry
  const W = 720;
  const H = 220;
  const padL = 36;
  const padR = 16;
  const padT = 16;
  const padB = 34;
  const chartW = W - padL - padR;
  const chartH = H - padT - padB;
  const n = seriesData.buckets.length;
  const xFor = (i: number) => (n <= 1 ? padL + chartW / 2 : padL + (i / (n - 1)) * chartW);
  const yFor = (val: number) => padT + chartH - (val / seriesData.maxVal) * chartH;

  const linePath = (key: 'entities' | 'tourists' | 'verifications') =>
    seriesData.buckets
      .map((b, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yFor(b[key]).toFixed(1)}`)
      .join(' ');

  const areaPath = (key: 'entities' | 'tourists' | 'verifications') => {
    const base = yFor(0).toFixed(1);
    return `${linePath(key)} L ${xFor(n - 1).toFixed(1)} ${base} L ${xFor(0).toFixed(1)} ${base} Z`;
  };

  const yTicks = Array.from(
    new Set([0, Math.ceil(seriesData.maxVal / 2), seriesData.maxVal])
  );
  const labelStep = period === 'week' ? 1 : 5;
  const activePoint = hoveredIdx !== null ? seriesData.buckets[hoveredIdx] : null;

  const toggleSeries = (key: 'entities' | 'tourists' | 'verifications') => {
    setVisibleSeries((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="p-5 rounded-2xl border border-slate-200 bg-white space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-extrabold text-[#0B2545] flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#EA580C]" />
            <span>{t.ext.adminPanel.chartTitle}</span>
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {t.ext.adminPanel.chartSubtitle}
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs">
          <button
            type="button"
            onClick={() => {
              setPeriod('week');
              setHoveredIdx(null);
            }}
            className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
              period === 'week'
                ? 'bg-[#0B2545] text-white'
                : 'text-slate-600 hover:text-[#0B2545]'
            }`}
          >
            {t.ext.adminPanel.chartPeriodWeek}
          </button>
          <button
            type="button"
            onClick={() => {
              setPeriod('month');
              setHoveredIdx(null);
            }}
            className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
              period === 'month'
                ? 'bg-[#0B2545] text-white'
                : 'text-slate-600 hover:text-[#0B2545]'
            }`}
          >
            {t.ext.adminPanel.chartPeriodMonth}
          </button>
        </div>
      </div>

      {/* Interactive Series Legend & Real Totals */}
      <div className="flex flex-wrap items-center gap-2 text-[11px]">
        <button
          type="button"
          onClick={() => toggleSeries('entities')}
          className={`px-2.5 py-1 rounded-lg border font-bold inline-flex items-center gap-1.5 cursor-pointer transition-opacity tabular-nums ${
            visibleSeries.entities
              ? 'bg-blue-50 border-blue-200 text-[#0B2545]'
              : 'bg-slate-50 border-slate-200 text-slate-400 opacity-60'
          }`}
        >
          <span className="w-2.5 h-2.5 rounded-full bg-[#0B2545]" />
          <span>{t.ext.adminPanel.chartSeriesEntities}:</span>
          <strong>{seriesData.totals.entities}</strong>
        </button>
        <button
          type="button"
          onClick={() => toggleSeries('tourists')}
          className={`px-2.5 py-1 rounded-lg border font-bold inline-flex items-center gap-1.5 cursor-pointer transition-opacity tabular-nums ${
            visibleSeries.tourists
              ? 'bg-orange-50 border-orange-200 text-[#EA580C]'
              : 'bg-slate-50 border-slate-200 text-slate-400 opacity-60'
          }`}
        >
          <span className="w-2.5 h-2.5 rounded-full bg-[#EA580C]" />
          <span>{t.ext.adminPanel.chartSeriesTourists}:</span>
          <strong>{seriesData.totals.tourists}</strong>
        </button>
        <button
          type="button"
          onClick={() => toggleSeries('verifications')}
          className={`px-2.5 py-1 rounded-lg border font-bold inline-flex items-center gap-1.5 cursor-pointer transition-opacity tabular-nums ${
            visibleSeries.verifications
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-slate-50 border-slate-200 text-slate-400 opacity-60'
          }`}
        >
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
          <span>{t.ext.adminPanel.chartSeriesVerifications}:</span>
          <strong>{seriesData.totals.verifications}</strong>
        </button>
      </div>

      {totalAll === 0 ? (
        <div className="py-10 px-4 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500">
          {t.ext.adminPanel.chartEmptyPeriod}
        </div>
      ) : (
        <div className="relative w-full">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="w-full h-auto block overflow-visible"
            role="img"
            aria-label={t.ext.adminPanel.chartTitle}
            onMouseLeave={() => setHoveredIdx(null)}
          >
            {/* Horizontal grid lines */}
            {yTicks.map((tick) => {
              const y = yFor(tick);
              return (
                <g key={tick}>
                  <line
                    x1={padL}
                    x2={W - padR}
                    y1={y}
                    y2={y}
                    stroke="#e2e8f0"
                    strokeDasharray={tick === 0 ? undefined : '4 4'}
                    strokeWidth="1"
                  />
                  <text
                    x={padL - 8}
                    y={y + 3.5}
                    textAnchor="end"
                    fontSize="10"
                    fill="#64748b"
                    fontFamily="ui-monospace, monospace"
                  >
                    {tick}
                  </text>
                </g>
              );
            })}

            {/* Area fills */}
            {visibleSeries.entities && (
              <path d={areaPath('entities')} fill="#0B2545" fillOpacity="0.06" />
            )}
            {visibleSeries.tourists && (
              <path d={areaPath('tourists')} fill="#EA580C" fillOpacity="0.07" />
            )}
            {visibleSeries.verifications && (
              <path d={areaPath('verifications')} fill="#059669" fillOpacity="0.08" />
            )}

            {/* Series lines */}
            {visibleSeries.entities && (
              <path
                d={linePath('entities')}
                fill="none"
                stroke="#0B2545"
                strokeWidth="2.2"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            )}
            {visibleSeries.tourists && (
              <path
                d={linePath('tourists')}
                fill="none"
                stroke="#EA580C"
                strokeWidth="2.2"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            )}
            {visibleSeries.verifications && (
              <path
                d={linePath('verifications')}
                fill="none"
                stroke="#059669"
                strokeWidth="2.2"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            )}

            {/* X axis labels */}
            {seriesData.buckets.map((b, i) => {
              if (i % labelStep !== 0 && i !== n - 1) return null;
              return (
                <text
                  key={b.key}
                  x={xFor(i)}
                  y={H - 12}
                  textAnchor="middle"
                  fontSize="10"
                  fill="#64748b"
                  fontFamily="ui-monospace, monospace"
                >
                  {b.label}
                </text>
              );
            })}

            {/* Hover crosshair & dots */}
            {hoveredIdx !== null && (
              <line
                x1={xFor(hoveredIdx)}
                x2={xFor(hoveredIdx)}
                y1={padT}
                y2={padT + chartH}
                stroke="#94a3b8"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
            )}

            {seriesData.buckets.map((b, i) => (
              <g key={`pts-${b.key}`}>
                {visibleSeries.entities && (b.entities > 0 || hoveredIdx === i) && (
                  <circle
                    cx={xFor(i)}
                    cy={yFor(b.entities)}
                    r={hoveredIdx === i ? 4 : 2.8}
                    fill="#0B2545"
                  />
                )}
                {visibleSeries.tourists && (b.tourists > 0 || hoveredIdx === i) && (
                  <circle
                    cx={xFor(i)}
                    cy={yFor(b.tourists)}
                    r={hoveredIdx === i ? 4 : 2.8}
                    fill="#EA580C"
                  />
                )}
                {visibleSeries.verifications && (b.verifications > 0 || hoveredIdx === i) && (
                  <circle
                    cx={xFor(i)}
                    cy={yFor(b.verifications)}
                    r={hoveredIdx === i ? 4 : 2.8}
                    fill="#059669"
                  />
                )}
                {/* Invisible hit column */}
                <rect
                  x={xFor(i) - chartW / Math.max(2, n * 2)}
                  y={padT}
                  width={chartW / Math.max(1, n)}
                  height={chartH + 10}
                  fill="transparent"
                  onMouseEnter={() => setHoveredIdx(i)}
                />
              </g>
            ))}
          </svg>

          {activePoint && (
            <div className="mt-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] tabular-nums">
              <strong className="text-[#0B2545]">{activePoint.label}</strong>
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-[#0B2545] font-bold">
                  {t.ext.adminPanel.chartSeriesEntities}: {activePoint.entities}
                </span>
                <span className="text-[#EA580C] font-bold">
                  {t.ext.adminPanel.chartSeriesTourists}: {activePoint.tourists}
                </span>
                <span className="text-emerald-700 font-bold">
                  {t.ext.adminPanel.chartSeriesVerifications}: {activePoint.verifications}
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      <p className="text-[10px] text-slate-400">
        {isLevel1
          ? t.ext.adminPanel.chartSourceAuditNote
          : t.ext.adminPanel.chartSourceEntityNote}
      </p>
    </div>
  );
};
