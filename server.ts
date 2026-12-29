import express, { type Request, type Response, type NextFunction } from 'express';
import compression from 'compression';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import nodemailer from 'nodemailer';
import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MAPS_ATTRIBUTION_HEADER = 'gmp_mcp_codeassist_v1_aistudio';

function cleanEnvValue(raw: string | undefined, placeholders: string[] = []): string {
  let val = String(raw || '').trim();
  if (
    (val.startsWith('"') && val.endsWith('"') && val.length >= 2) ||
    (val.startsWith("'") && val.endsWith("'") && val.length >= 2)
  ) {
    val = val.slice(1, -1).trim();
  }
  if (!val) return '';
  if (placeholders.includes(val)) return '';
  return val;
}

function resolveServerMapsKey(): string {
  return (
    cleanEnvValue(process.env.GOOGLE_MAPS_API_KEY, ['MY_GOOGLE_MAPS_API_KEY']) ||
    cleanEnvValue(process.env.VITE_GOOGLE_MAPS_API_KEY, ['MY_GOOGLE_MAPS_API_KEY'])
  );
}

function resolveGeminiApiKey(): string {
  return cleanEnvValue(process.env.GEMINI_API_KEY, ['MY_GEMINI_API_KEY']);
}

const EPHEMERAL_2FA_HMAC_KEY = crypto.randomBytes(32);
function getTwoFactorSigningKey(): Buffer | string {
  const configured = cleanEnvValue(process.env.TWO_FACTOR_SIGNING_SECRET);
  return configured || EPHEMERAL_2FA_HMAC_KEY;
}

const EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32);
function getSessionSigningKey(): Buffer | string {
  const configured = cleanEnvValue(process.env.SESSION_SECRET);
  return configured || EPHEMERAL_SESSION_SECRET;
}

function resolveSuperAdminCredentials(): {
  email: string;
  password: string;
  missingVars: string[];
} {
  const email = cleanEnvValue(process.env.SUPER_ADMIN_EMAIL).toLowerCase();
  const password = cleanEnvValue(process.env.SUPER_ADMIN_PASSWORD);
  const missingVars: string[] = [];
  if (!email) missingVars.push('SUPER_ADMIN_EMAIL');
  if (!password) missingVars.push('SUPER_ADMIN_PASSWORD');
  return { email, password, missingVars };
}

function timingSafeTextEqual(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const digestB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function signAdminEnvSessionToken(email: string, expiresAtMs: number): string {
  const payload = Buffer.from(
    JSON.stringify({ email, role: 'admin', level: 1, exp: expiresAtMs }),
    'utf8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSigningKey())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminEnvSessionToken(
  token: string
): { email: string; level: 1; expiresAtMs: number } | null {
  const parts = token.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSigningKey())
    .update(parts[0])
    .digest('base64url');
  const bufA = Buffer.from(parts[1], 'utf8');
  const bufB = Buffer.from(expectedSig, 'utf8');
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8')) as {
      email?: string;
      role?: string;
      level?: number;
      exp?: number;
    };
    if (
      parsed.role !== 'admin' ||
      parsed.level !== 1 ||
      !parsed.email ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= Date.now()
    ) {
      return null;
    }
    return { email: parsed.email, level: 1, expiresAtMs: parsed.exp };
  } catch {
    return null;
  }
}

let cachedFirebaseWebApiKey: string | null = null;
function resolveFirebaseWebApiKey(): string {
  if (cachedFirebaseWebApiKey !== null) return cachedFirebaseWebApiKey;
  const fromEnv = cleanEnvValue(process.env.FIREBASE_WEB_API_KEY);
  if (fromEnv) {
    cachedFirebaseWebApiKey = fromEnv;
    return fromEnv;
  }
  const candidatePaths = [
    path.resolve(__dirname, 'firebase-applet-config.json'),
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
  ];
  for (const cfgPath of candidatePaths) {
    try {
      const raw = fs.readFileSync(cfgPath, 'utf8');
      const parsed = JSON.parse(raw) as { apiKey?: string };
      const key = cleanEnvValue(parsed.apiKey);
      if (key) {
        cachedFirebaseWebApiKey = key;
        return key;
      }
    } catch {
      // try next path
    }
  }
  cachedFirebaseWebApiKey = '';
  return cachedFirebaseWebApiKey;
}

interface VerifiedFirebaseCaller {
  uid: string;
  email: string;
  emailVerified: boolean;
  displayName: string;
}

async function verifyFirebaseCaller(req: Request): Promise<VerifiedFirebaseCaller> {
  const authHeader = String(req.headers.authorization || '').trim();
  const match = /^Bearer\s+(.+)$/i.exec(authHeader);
  if (!match?.[1]) {
    throw Object.assign(new Error('AUTH_TOKEN_MISSING'), { status: 401 });
  }
  const idToken = match[1].trim();
  const apiKey = resolveFirebaseWebApiKey();
  if (!apiKey) {
    throw Object.assign(new Error('FIREBASE_CONFIG_MISSING'), { status: 500 });
  }

  const upstream = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    }
  );
  const body = (await upstream.json().catch(() => ({}))) as {
    users?: Array<{
      localId?: string;
      email?: string;
      emailVerified?: boolean;
      displayName?: string;
    }>;
  };
  if (!upstream.ok || !Array.isArray(body.users) || !body.users[0]?.localId) {
    throw Object.assign(new Error('AUTH_TOKEN_INVALID'), { status: 401 });
  }
  const u = body.users[0];
  const email = String(u.email || '').trim().toLowerCase();
  if (!u.emailVerified || !email) {
    throw Object.assign(new Error('EMAIL_VERIFICATION_REQUIRED'), { status: 403 });
  }
  return {
    uid: String(u.localId),
    email,
    emailVerified: Boolean(u.emailVerified),
    displayName: String(u.displayName || '').trim(),
  };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function encodeBase32(bytes: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = '';
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

function decodeBase32(base32Input: string): Buffer | null {
  const cleaned = base32Input.toUpperCase().replace(/[^A-Z2-7]/g, '');
  if (cleaned.length < 16) return null;
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const char of cleaned) {
    const idx = BASE32_ALPHABET.indexOf(char);
    if (idx === -1) return null;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

function computeHotpCode(secretBytes: Buffer, counter: number): string {
  const counterBuf = Buffer.alloc(8);
  const high = Math.floor(counter / 0x100000000);
  const low = counter >>> 0;
  counterBuf.writeUInt32BE(high, 0);
  counterBuf.writeUInt32BE(low, 4);
  const hmac = crypto.createHmac('sha1', secretBytes).update(counterBuf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(binary % 1_000_000).padStart(6, '0');
}

function verifyTotpCode(
  secretBase32: string,
  submittedCode: string,
  nowMs = Date.now()
): { valid: boolean; matchedStep: number } {
  const secretBytes = decodeBase32(secretBase32);
  if (!secretBytes) return { valid: false, matchedStep: 0 };
  const cleanCode = submittedCode.replace(/\s+/g, '');
  if (!/^\d{6}$/.test(cleanCode)) return { valid: false, matchedStep: 0 };

  const currentStep = Math.floor(nowMs / 30000);
  const submittedBuf = Buffer.from(cleanCode, 'utf8');
  for (const offset of [-1, 0, 1]) {
    const candidateStep = currentStep + offset;
    const expected = computeHotpCode(secretBytes, candidateStep);
    const expectedBuf = Buffer.from(expected, 'utf8');
    if (
      expectedBuf.length === submittedBuf.length &&
      crypto.timingSafeEqual(expectedBuf, submittedBuf)
    ) {
      return { valid: true, matchedStep: candidateStep };
    }
  }
  return { valid: false, matchedStep: 0 };
}

function resolveSmtpConfig() {
  const host = cleanEnvValue(process.env.SMTP_HOST);
  const rawPort = Number(cleanEnvValue(process.env.SMTP_PORT) || 587);
  const port = Number.isInteger(rawPort) && rawPort > 0 && rawPort <= 65535 ? rawPort : 587;
  const secure =
    cleanEnvValue(process.env.SMTP_SECURE).toLowerCase() === 'true' || port === 465;
  const user = cleanEnvValue(process.env.SMTP_USER);
  const pass = cleanEnvValue(process.env.SMTP_PASS);
  const from =
    cleanEnvValue(process.env.SMTP_FROM) || user || 'NHIMY Turismo <no-reply@nhimyturismo.ao>';
  const configured = Boolean(host && user && pass);
  return { host, port, secure, user, pass, from, configured };
}

interface ReportPdfCategoryRow {
  category: string;
  searches: number;
  completedBookings: number;
  uniqueTourists: number;
  declaredServiceUnits: number;
  verifiedReviews: number;
  averageRating: number | null;
  declaredRevenueAoa: number;
  currentAvgResponseMinutes: number | null;
  currentResponseEntitiesCount: number;
}

interface ReportPdfNationalityBucket {
  groups: Record<string, number>;
  smallSample: number;
  notInformed: number;
  totalDistinct: number;
}

interface ReportPdfInput {
  reportName: string;
  reportType: 'operational' | 'by_category' | 'by_nationality';
  statsPeriodKey?: string;
  frequency: 'weekly' | 'monthly';
  scopeLabel: string;
  periodLabel: string;
  generatedBy: string;
  kpis: {
    totalEntities: number;
    activeEntities: number;
    verifiedEntities: number;
    pendingVerifications: number;
    expiringBadges30d: number;
    staleGpsOver7d: number;
    staleReportsOver48h: number;
    openModerationReports: number;
    totalModerationReports: number;
    openSosAlerts: number;
    totalSosAlerts: number;
    registeredTourists: number;
    newEntitiesInPeriod: number;
    newTouristsInPeriod: number;
  };
  statsSummary?: {
    searchesCount: number;
    newTouristsCount: number;
    completedBookingsCount: number;
    verifiedReviewsCount: number;
    monthlyClosingsSubmittedCount: number;
    closingDeclaredRevenueAoaTotal: number;
    truncatedSources: string[];
  };
  provincesSummary: Array<{
    name: string;
    activeEntities: number;
    verifiedEntities: number;
    sosCount: number;
    reportsCount: number;
    declaredRevenueAoa?: number;
  }>;
  categorySummary: ReportPdfCategoryRow[];
  nationalitySummary?: {
    minGroupThreshold: number;
    newTourists: ReportPdfNationalityBucket;
    byProvince: Array<{ key: string; bucket: ReportPdfNationalityBucket }>;
    byCategory: Array<{ key: string; bucket: ReportPdfNationalityBucket }>;
  };
  alertHighlights: string[];
}

const MAX_SAFE_CURRENCY_AOA = 999_999_999_999;

function safeInt(val: unknown): number {
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(1_000_000, Math.round(n));
}

function safeCurrency(val: unknown): number {
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(MAX_SAFE_CURRENCY_AOA, Math.round(n));
}

function safeFloatOrNull(val: unknown, max: number): number | null {
  if (val === null || val === undefined || val === '') return null;
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.min(max, Math.round(n * 100) / 100);
}

function formatAoaPdf(amount: number): string {
  const safe = safeCurrency(amount);
  return `${String(safe).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} Kz`;
}

function sanitizeNationalityBucket(raw: unknown): ReportPdfNationalityBucket {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const rawGroups = obj.groups && typeof obj.groups === 'object' ? (obj.groups as Record<string, unknown>) : {};
  const groups: Record<string, number> = {};
  const groupKeys = Object.keys(rawGroups).slice(0, 15);
  for (const k of groupKeys) {
    const cleanKey = String(k || '').trim().slice(0, 40);
    const count = safeInt(rawGroups[k]);
    // Privacy defense-in-depth: never render isolated groups < 3
    if (cleanKey && count >= 3) {
      groups[cleanKey] = count;
    }
  }
  return {
    groups,
    smallSample: safeInt(obj.smallSample),
    notInformed: safeInt(obj.notInformed),
    totalDistinct: safeInt(obj.totalDistinct),
  };
}

function sanitizeReportPdfPayload(body: Record<string, unknown>, fallbackUser: string): ReportPdfInput {
  const rawKpis = (body?.kpis && typeof body.kpis === 'object' ? body.kpis : {}) as Record<string, unknown>;
  const rawProvinces = Array.isArray(body?.provincesSummary) ? body.provincesSummary.slice(0, 21) : [];
  const rawAlerts = Array.isArray(body?.alertHighlights) ? body.alertHighlights.slice(0, 15) : [];
  const rawCategories = Array.isArray(body?.categorySummary) ? body.categorySummary.slice(0, 6) : [];
  const rawType = String(body?.reportType || 'operational');
  const reportType: ReportPdfInput['reportType'] =
    rawType === 'by_category' || rawType === 'by_nationality' ? rawType : 'operational';
  const rawPeriodKey = String(body?.statsPeriodKey || '').trim();
  const statsPeriodKey = /^[0-9]{4}-(0[1-9]|1[0-2])$/.test(rawPeriodKey) ? rawPeriodKey : undefined;

  let statsSummary: ReportPdfInput['statsSummary'];
  if (body?.statsSummary && typeof body.statsSummary === 'object') {
    const rs = body.statsSummary as Record<string, unknown>;
    statsSummary = {
      searchesCount: safeInt(rs.searchesCount),
      newTouristsCount: safeInt(rs.newTouristsCount),
      completedBookingsCount: safeInt(rs.completedBookingsCount),
      verifiedReviewsCount: safeInt(rs.verifiedReviewsCount),
      monthlyClosingsSubmittedCount: safeInt(rs.monthlyClosingsSubmittedCount),
      closingDeclaredRevenueAoaTotal: safeCurrency(rs.closingDeclaredRevenueAoaTotal),
      truncatedSources: Array.isArray(rs.truncatedSources)
        ? rs.truncatedSources.slice(0, 10).map((s) => String(s || '').trim().slice(0, 40)).filter(Boolean)
        : [],
    };
  }

  let nationalitySummary: ReportPdfInput['nationalitySummary'];
  if (body?.nationalitySummary && typeof body.nationalitySummary === 'object') {
    const rn = body.nationalitySummary as Record<string, unknown>;
    const rawThreshold = safeInt(rn.minGroupThreshold);
    const minGroupThreshold = rawThreshold >= 3 ? rawThreshold : 3;
    const rawByProv = Array.isArray(rn.byProvince) ? rn.byProvince.slice(0, 21) : [];
    const rawByCat = Array.isArray(rn.byCategory) ? rn.byCategory.slice(0, 6) : [];
    nationalitySummary = {
      minGroupThreshold,
      newTourists: sanitizeNationalityBucket(rn.newTourists),
      byProvince: rawByProv
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .map((item) => ({
          key: String(item.key || '').trim().slice(0, 50),
          bucket: sanitizeNationalityBucket(item.bucket),
        }))
        .filter((x) => x.key.length > 0),
      byCategory: rawByCat
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .map((item) => ({
          key: String(item.key || '').trim().slice(0, 50),
          bucket: sanitizeNationalityBucket(item.bucket),
        }))
        .filter((x) => x.key.length > 0),
    };
  }

  return {
    reportName: String(body?.reportName || 'Relatório Operacional NHIMY TURISMO').trim().slice(0, 120),
    reportType,
    statsPeriodKey,
    frequency: body?.frequency === 'monthly' ? 'monthly' : 'weekly',
    scopeLabel: String(body?.scopeLabel || 'Nacional (21 províncias)').trim().slice(0, 100),
    periodLabel: String(body?.periodLabel || 'Últimos 7 dias').trim().slice(0, 120),
    generatedBy: String(body?.generatedBy || fallbackUser).trim().slice(0, 120),
    kpis: {
      totalEntities: safeInt(rawKpis.totalEntities),
      activeEntities: safeInt(rawKpis.activeEntities),
      verifiedEntities: safeInt(rawKpis.verifiedEntities),
      pendingVerifications: safeInt(rawKpis.pendingVerifications),
      expiringBadges30d: safeInt(rawKpis.expiringBadges30d),
      staleGpsOver7d: safeInt(rawKpis.staleGpsOver7d),
      staleReportsOver48h: safeInt(rawKpis.staleReportsOver48h),
      openModerationReports: safeInt(rawKpis.openModerationReports),
      totalModerationReports: safeInt(rawKpis.totalModerationReports),
      openSosAlerts: safeInt(rawKpis.openSosAlerts),
      totalSosAlerts: safeInt(rawKpis.totalSosAlerts),
      registeredTourists: safeInt(rawKpis.registeredTourists),
      newEntitiesInPeriod: safeInt(rawKpis.newEntitiesInPeriod),
      newTouristsInPeriod: safeInt(rawKpis.newTouristsInPeriod),
    },
    statsSummary,
    provincesSummary: rawProvinces
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((item) => ({
        name: String(item.name || '').trim().slice(0, 60),
        activeEntities: safeInt(item.activeEntities),
        verifiedEntities: safeInt(item.verifiedEntities),
        sosCount: safeInt(item.sosCount),
        reportsCount: safeInt(item.reportsCount),
        declaredRevenueAoa:
          item.declaredRevenueAoa !== undefined ? safeCurrency(item.declaredRevenueAoa) : undefined,
      }))
      .filter((p) => p.name.length > 0),
    categorySummary: rawCategories
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((item) => ({
        category: String(item.category || '').trim().slice(0, 60),
        searches: safeInt(item.searches),
        completedBookings: safeInt(item.completedBookings),
        uniqueTourists: safeInt(item.uniqueTourists),
        declaredServiceUnits: safeInt(item.declaredServiceUnits),
        verifiedReviews: safeInt(item.verifiedReviews),
        averageRating: safeFloatOrNull(item.averageRating, 5),
        declaredRevenueAoa: safeCurrency(item.declaredRevenueAoa),
        currentAvgResponseMinutes: safeFloatOrNull(item.currentAvgResponseMinutes, 1_000_000),
        currentResponseEntitiesCount: safeInt(item.currentResponseEntitiesCount),
      }))
      .filter((c) => c.category.length > 0),
    nationalitySummary,
    alertHighlights: rawAlerts
      .map((a) => String(a || '').trim().slice(0, 180))
      .filter((a) => a.length > 0),
  };
}

function buildReportPdfBuffer(input: ReportPdfInput): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'A4', margin: 44 });
      const chunks: Buffer[] = [];
      doc.on('data', (chunk: Buffer) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // Header Banner
      const headerSubtitle =
        input.reportType === 'by_category'
          ? 'NHIMY TURISMO · RELATÓRIO POR CATEGORIA (STATSMONTHLY)'
          : input.reportType === 'by_nationality'
            ? 'NHIMY TURISMO · RELATÓRIO POR NACIONALIDADE (LIMIAR >= 3)'
            : 'NHIMY TURISMO · RELATÓRIO OPERACIONAL (DADOS REAIS FIRESTORE)';
      doc.rect(44, 44, doc.page.width - 88, 74).fill('#0B2545');
      doc
        .fillColor('#FDBA74')
        .fontSize(9)
        .font('Helvetica-Bold')
        .text(headerSubtitle, 60, 58);
      doc
        .fillColor('#FFFFFF')
        .fontSize(16)
        .font('Helvetica-Bold')
        .text(input.reportName, 60, 74, { width: doc.page.width - 120 });
      doc
        .fillColor('#CBD5E1')
        .fontSize(9)
        .font('Helvetica')
        .text(
          `${input.frequency === 'monthly' ? 'Periodicidade: Mensal' : 'Periodicidade: Semanal'}  |  Âmbito: ${input.scopeLabel}  |  Período: ${input.periodLabel}`,
          60,
          98,
          { width: doc.page.width - 120 }
        );

      let y = 136;
      doc
        .fillColor('#475569')
        .fontSize(8.5)
        .font('Helvetica')
        .text(
          `Emitido em: ${new Date().toISOString().replace('T', ' ').slice(0, 19)} UTC  ·  Responsável: ${input.generatedBy}`,
          44,
          y
        );
      y += 20;

      // Section 1: KPI Summary Grid
      doc.fillColor('#0B2545').fontSize(12).font('Helvetica-Bold').text('1. Resumo de Indicadores Reais', 44, y);
      y += 18;

      const kpiRows: Array<[string, string, string, string]> = [
        ['Total de entidades', String(input.kpis.totalEntities), 'Entidades ativas', String(input.kpis.activeEntities)],
        ['Selos verificados ativos', String(input.kpis.verifiedEntities), 'Verificações pendentes', String(input.kpis.pendingVerifications)],
        ['Novas entidades no período', String(input.kpis.newEntitiesInPeriod), 'Novos turistas no período', String(input.kpis.newTouristsInPeriod)],
        ['Turistas registados (total)', String(input.kpis.registeredTourists), 'Alertas SOS (abertos / total)', `${input.kpis.openSosAlerts} / ${input.kpis.totalSosAlerts}`],
        ['Denúncias (abertas / total)', `${input.kpis.openModerationReports} / ${input.kpis.totalModerationReports}`, 'Selos a expirar (<=30d)', String(input.kpis.expiringBadges30d)],
        ['GPS pendente (>7 dias)', String(input.kpis.staleGpsOver7d), 'Denúncias >48h abertas', String(input.kpis.staleReportsOver48h)],
      ];

      const colW = (doc.page.width - 88) / 2;
      for (const [l1, v1, l2, v2] of kpiRows) {
        doc.roundedRect(44, y, colW - 6, 28, 4).fillAndStroke('#F8FAFC', '#E2E8F0');
        doc.fillColor('#475569').fontSize(8.5).font('Helvetica').text(l1, 52, y + 9, { width: colW - 65 });
        doc.fillColor('#0B2545').fontSize(10.5).font('Helvetica-Bold').text(v1, colW - 34, y + 8, { width: 65, align: 'right' });

        const x2 = 44 + colW + 6;
        doc.roundedRect(x2, y, colW - 6, 28, 4).fillAndStroke('#F8FAFC', '#E2E8F0');
        doc.fillColor('#475569').fontSize(8.5).font('Helvetica').text(l2, x2 + 8, y + 9, { width: colW - 65 });
        doc.fillColor('#EA580C').fontSize(10.5).font('Helvetica-Bold').text(v2, x2 + colW - 78, y + 8, { width: 64, align: 'right' });
        y += 34;
      }

      y += 10;

      // Section 2: Province Breakdown
      doc.fillColor('#0B2545').fontSize(12).font('Helvetica-Bold').text('2. Distribuição por Província', 44, y);
      y += 16;

      if (input.provincesSummary.length === 0) {
        doc.fillColor('#64748B').fontSize(9).font('Helvetica').text('Sem registos provinciais para o âmbito selecionado.', 44, y);
        y += 18;
      } else {
        // Table Header
        doc.rect(44, y, doc.page.width - 88, 20).fill('#0B2545');
        doc.fillColor('#FFFFFF').fontSize(8.5).font('Helvetica-Bold');
        doc.text('Província', 52, y + 6, { width: 170 });
        doc.text('Ativas', 230, y + 6, { width: 65, align: 'right' });
        doc.text('Verificadas', 300, y + 6, { width: 70, align: 'right' });
        doc.text('SOS', 378, y + 6, { width: 65, align: 'right' });
        doc.text('Denúncias', 450, y + 6, { width: 90, align: 'right' });
        y += 20;

        for (let idx = 0; idx < input.provincesSummary.length; idx += 1) {
          if (y > doc.page.height - 90) {
            doc.addPage();
            y = 48;
          }
          const row = input.provincesSummary[idx];
          doc.rect(44, y, doc.page.width - 88, 18).fill(idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC');
          doc.fillColor('#0F172A').fontSize(8.5).font('Helvetica');
          doc.text(row.name, 52, y + 5, { width: 170 });
          doc.text(String(row.activeEntities), 230, y + 5, { width: 65, align: 'right' });
          doc.text(String(row.verifiedEntities), 300, y + 5, { width: 70, align: 'right' });
          doc.text(String(row.sosCount), 378, y + 5, { width: 65, align: 'right' });
          doc.text(String(row.reportsCount), 450, y + 5, { width: 90, align: 'right' });
          y += 18;
        }
      }

      y += 16;
      if (y > doc.page.height - 130) {
        doc.addPage();
        y = 48;
      }

      // Section 3: Automatic Alerts Highlights (operational reports)
      if (input.reportType === 'operational') {
        doc.fillColor('#0B2545').fontSize(12).font('Helvetica-Bold').text('3. Alertas Automáticos em Destaque', 44, y);
        y += 16;
        if (input.alertHighlights.length === 0) {
          doc.fillColor('#065F46').fontSize(9).font('Helvetica').text('Nenhum alerta automático crítico ativo neste momento.', 44, y);
          y += 16;
        } else {
          for (const item of input.alertHighlights) {
            if (y > doc.page.height - 70) {
              doc.addPage();
              y = 48;
            }
            doc.fillColor('#334155').fontSize(8.5).font('Helvetica').text(`• ${item}`, 50, y, { width: doc.page.width - 100 });
            y += 14;
          }
        }
      }

      // Optional Monthly Snapshot Summary (when statsMonthly period is attached)
      if (input.statsSummary) {
        y += 14;
        if (y > doc.page.height - 150) {
          doc.addPage();
          y = 48;
        }
        doc
          .fillColor('#0B2545')
          .fontSize(12)
          .font('Helvetica-Bold')
          .text(
            `Resumo Mensal Persistido (statsMonthly${input.statsPeriodKey ? ` · ${input.statsPeriodKey}` : ''})`,
            44,
            y
          );
        y += 16;
        doc.roundedRect(44, y, doc.page.width - 88, 44, 4).fillAndStroke('#F8FAFC', '#CBD5E1');
        doc.fillColor('#334155').fontSize(8.5).font('Helvetica');
        doc.text(
          `Pesquisas (searchLogs): ${input.statsSummary.searchesCount}   ·   Novos turistas: ${input.statsSummary.newTouristsCount}   ·   Reservas concluídas: ${input.statsSummary.completedBookingsCount}   ·   Avaliações verificadas: ${input.statsSummary.verifiedReviewsCount}`,
          52,
          y + 9,
          { width: doc.page.width - 104 }
        );
        doc.fillColor('#0B2545').font('Helvetica-Bold').text(
          `Fechos submetidos: ${input.statsSummary.monthlyClosingsSubmittedCount}   ·   Faturação declarada (não auditada): ${formatAoaPdf(input.statsSummary.closingDeclaredRevenueAoaTotal)}`,
          52,
          y + 24,
          { width: doc.page.width - 104 }
        );
        y += 52;
        if (input.statsSummary.truncatedSources.length > 0) {
          doc
            .fillColor('#B45309')
            .fontSize(8)
            .font('Helvetica')
            .text(
              `Aviso: fontes truncadas neste snapshot: ${input.statsSummary.truncatedSources.join(', ')}.`,
              44,
              y,
              { width: doc.page.width - 88 }
            );
          y += 14;
        }
      }

      // Section: Category Summary (by_category report)
      if (input.reportType === 'by_category') {
        y += 12;
        if (y > doc.page.height - 170) {
          doc.addPage();
          y = 48;
        }
        doc
          .fillColor('#0B2545')
          .fontSize(12)
          .font('Helvetica-Bold')
          .text('Desempenho por Categoria (statsMonthly)', 44, y);
        y += 16;

        if (input.categorySummary.length === 0) {
          doc.fillColor('#64748B').fontSize(9).font('Helvetica').text('Sem dados de categorias para este período.', 44, y);
          y += 18;
        } else {
          doc.rect(44, y, doc.page.width - 88, 20).fill('#0B2545');
          doc.fillColor('#FFFFFF').fontSize(7.5).font('Helvetica-Bold');
          doc.text('Categoria', 50, y + 6, { width: 105 });
          doc.text('Pesq.', 158, y + 6, { width: 38, align: 'right' });
          doc.text('Res.', 200, y + 6, { width: 36, align: 'right' });
          doc.text('Tur.', 240, y + 6, { width: 36, align: 'right' });
          doc.text('Unid.', 280, y + 6, { width: 38, align: 'right' });
          doc.text('Aval.', 322, y + 6, { width: 42, align: 'right' });
          doc.text('Resp.*', 368, y + 6, { width: 48, align: 'right' });
          doc.text('Receita AOA**', 420, y + 6, { width: 120, align: 'right' });
          y += 20;

          for (let idx = 0; idx < input.categorySummary.length; idx += 1) {
            if (y > doc.page.height - 80) {
              doc.addPage();
              y = 48;
            }
            const row = input.categorySummary[idx];
            doc.rect(44, y, doc.page.width - 88, 19).fill(idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC');
            doc.fillColor('#0F172A').fontSize(7.5).font('Helvetica');
            doc.text(row.category, 50, y + 5, { width: 105 });
            doc.text(String(row.searches), 158, y + 5, { width: 38, align: 'right' });
            doc.text(String(row.completedBookings), 200, y + 5, { width: 36, align: 'right' });
            doc.text(String(row.uniqueTourists), 240, y + 5, { width: 36, align: 'right' });
            doc.text(String(row.declaredServiceUnits), 280, y + 5, { width: 38, align: 'right' });
            doc.text(row.averageRating !== null ? row.averageRating.toFixed(1) : '—', 322, y + 5, { width: 42, align: 'right' });
            doc.text(
              row.currentAvgResponseMinutes !== null ? `${Math.round(row.currentAvgResponseMinutes)}m` : '—',
              368,
              y + 5,
              { width: 48, align: 'right' }
            );
            doc.text(formatAoaPdf(row.declaredRevenueAoa), 420, y + 5, { width: 120, align: 'right' });
            y += 19;
          }
          y += 8;
          doc
            .fillColor('#64748B')
            .fontSize(7.5)
            .font('Helvetica')
            .text(
              '* Resp.: média acumulada ATUAL das entidades ativas da categoria (não exclusiva do mês). ** Receita AOA: valores autodeclarados nos fechos mensais (não auditados).',
              44,
              y,
              { width: doc.page.width - 88 }
            );
          y += 16;
        }
      }

      // Section: Nationality Summary (by_nationality report — masked >= 3)
      if (input.reportType === 'by_nationality' && input.nationalitySummary) {
        const ns = input.nationalitySummary;
        y += 12;
        if (y > doc.page.height - 150) {
          doc.addPage();
          y = 48;
        }
        doc
          .fillColor('#0B2545')
          .fontSize(12)
          .font('Helvetica-Bold')
          .text(`Nacionalidade dos Turistas (limiar mínimo: ${ns.minGroupThreshold} turistas)`, 44, y);
        y += 16;

        const renderBucketBlock = (label: string, bucket: ReportPdfNationalityBucket) => {
          if (y > doc.page.height - 80) {
            doc.addPage();
            y = 48;
          }
          const entries = Object.entries(bucket.groups).sort((a, b) => b[1] - a[1]);
          const summaryParts = entries.map(([k, v]) => `${k}: ${v}`);
          if (bucket.smallSample > 0) summaryParts.push(`Amostra pequena (<${ns.minGroupThreshold}): ${bucket.smallSample}`);
          if (bucket.notInformed > 0) summaryParts.push(`Não informado: ${bucket.notInformed}`);
          const line =
            summaryParts.length > 0
              ? `${summaryParts.join(' · ')}  (Total distinto: ${bucket.totalDistinct})`
              : `Sem registos para este recorte (Total distinto: ${bucket.totalDistinct})`;
          doc.fillColor('#0B2545').fontSize(8.5).font('Helvetica-Bold').text(label, 44, y);
          y += 12;
          doc.fillColor('#334155').fontSize(8).font('Helvetica').text(line, 52, y, { width: doc.page.width - 96 });
          y += Math.max(15, doc.heightOfString(line, { width: doc.page.width - 96 }) + 6);
        };

        renderBucketBlock('Novos turistas no período', ns.newTourists);

        if (ns.byProvince.length > 0) {
          y += 4;
          doc.fillColor('#EA580C').fontSize(9.5).font('Helvetica-Bold').text('Por província visitada (reservas completed)', 44, y);
          y += 14;
          for (const item of ns.byProvince) {
            renderBucketBlock(item.key, item.bucket);
          }
        }
        if (ns.byCategory.length > 0) {
          y += 4;
          doc.fillColor('#EA580C').fontSize(9.5).font('Helvetica-Bold').text('Por categoria (reservas completed)', 44, y);
          y += 14;
          for (const item of ns.byCategory) {
            renderBucketBlock(item.key, item.bucket);
          }
        }
      }

      // Transparent footer (updated to reflect searchLogs & statsMonthly persistence)
      doc
        .fillColor('#64748B')
        .fontSize(7.5)
        .font('Helvetica')
        .text(
          'Documento gerado exclusivamente a partir de registos reais no Firestore do NHIMY TURISMO (searchLogs, statsMonthly, reservas completed e fechos mensais). Grupos de nacionalidade com menos de 3 turistas são agregados em amostra pequena.',
          44,
          doc.page.height - 46,
          { width: doc.page.width - 88, align: 'center' }
        );

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

// ==========================================
// Entity Panel: Real PDF export (Reservas & Avaliações)
// ==========================================

interface EntityBookingPdfRow {
  id: string;
  createdDate: string;
  touristName: string;
  serviceName: string;
  checkInDate: string;
  checkOutDate: string;
  status: string;
  statusLabel: string;
  totalAoa?: number;
  paymentMethodLabel?: string;
}

interface EntityReviewPdfRow {
  id: string;
  stayDate: string;
  touristName: string;
  serviceName: string;
  rating: number;
  comment: string;
  replyText: string;
  repliedAt: string;
}

interface EntityExportPdfInput {
  exportType: 'bookings' | 'reviews';
  entityName: string;
  periodLabel: string;
  filterSummary: string;
  isStaffExport: boolean;
  generatedBy: string;
  bookings: EntityBookingPdfRow[];
  reviews: EntityReviewPdfRow[];
}

function sanitizeEntityExportPdfPayload(
  raw: Record<string, unknown>,
  generatedBy: string
): EntityExportPdfInput {
  const exportType = raw.exportType === 'reviews' ? 'reviews' : 'bookings';
  const entityName = String(raw.entityName || 'Entidade NHIMY').trim().slice(0, 120) || 'Entidade NHIMY';
  const periodLabel = String(raw.periodLabel || 'Todos os registos').trim().slice(0, 120);
  const filterSummary = String(raw.filterSummary || 'Sem filtros ativos').trim().slice(0, 220);
  const isStaffExport = Boolean(raw.isStaffExport);

  const rawBookings = Array.isArray(raw.bookings) ? raw.bookings.slice(0, 250) : [];
  const bookings: EntityBookingPdfRow[] = rawBookings.map((item) => {
    const r = (item || {}) as Record<string, unknown>;
    const row: EntityBookingPdfRow = {
      id: String(r.id || '').slice(0, 64),
      createdDate: String(r.createdDate || '').slice(0, 20),
      touristName: String(r.touristName || 'Turista').slice(0, 80),
      serviceName: String(r.serviceName || 'Serviço').slice(0, 90),
      checkInDate: String(r.checkInDate || '').slice(0, 20),
      checkOutDate: String(r.checkOutDate || '').slice(0, 20),
      status: String(r.status || '').slice(0, 24),
      statusLabel: String(r.statusLabel || r.status || '').slice(0, 32),
    };
    // Strictly omit financial fields for staff exports (defense in depth)
    if (!isStaffExport) {
      row.totalAoa = Math.max(0, Number(r.totalAoa) || 0);
      row.paymentMethodLabel = String(r.paymentMethodLabel || '').slice(0, 40);
    }
    return row;
  });

  const rawReviews = Array.isArray(raw.reviews) ? raw.reviews.slice(0, 250) : [];
  const reviews: EntityReviewPdfRow[] = rawReviews.map((item) => {
    const r = (item || {}) as Record<string, unknown>;
    return {
      id: String(r.id || '').slice(0, 64),
      stayDate: String(r.stayDate || '').slice(0, 24),
      touristName: String(r.touristName || 'Turista').slice(0, 80),
      serviceName: String(r.serviceName || '').slice(0, 90),
      rating: Math.min(5, Math.max(0, Number(r.rating) || 0)),
      comment: String(r.comment || '').slice(0, 500),
      replyText: String(r.replyText || '').slice(0, 400),
      repliedAt: String(r.repliedAt || '').slice(0, 24),
    };
  });

  return {
    exportType,
    entityName,
    periodLabel,
    filterSummary,
    isStaffExport,
    generatedBy: generatedBy.slice(0, 120),
    bookings,
    reviews,
  };
}

function buildEntityExportPdfBuffer(input: EntityExportPdfInput): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: 'A4',
        margin: 40,
        info: {
          Title: `NHIMY TURISMO - ${input.entityName} (${input.exportType})`,
          Author: 'NHIMY TURISMO',
          Subject:
            input.exportType === 'bookings'
              ? 'Exportação de Reservas da Entidade'
              : 'Exportação de Avaliações da Entidade',
        },
      });

      const chunks: Buffer[] = [];
      doc.on('data', (chunk: Buffer) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const pageW = doc.page.width;
      const contentW = pageW - 80;
      const generatedAt = new Date().toLocaleString('pt-AO', { timeZone: 'Africa/Luanda' });

      // Header Banner
      doc.rect(0, 0, pageW, 92).fill('#0B2545');
      doc
        .fillColor('#FDBA74')
        .fontSize(9)
        .font('Helvetica-Bold')
        .text('NHIMY TURISMO · PAINEL DA ENTIDADE', 40, 20);
      doc
        .fillColor('#FFFFFF')
        .fontSize(17)
        .font('Helvetica-Bold')
        .text(
          input.exportType === 'bookings'
            ? `Relatório de Reservas — ${input.entityName}`
            : `Relatório de Avaliações — ${input.entityName}`,
          40,
          36,
          { width: contentW, ellipsis: true }
        );
      doc
        .fillColor('#CBD5E1')
        .fontSize(8.5)
        .font('Helvetica')
        .text(
          `Período: ${input.periodLabel}  ·  Gerado em: ${generatedAt}  ·  Âmbito: ${
            input.isStaffExport ? 'Equipa (dados financeiros omitidos)' : 'Proprietário'
          }`,
          40,
          64,
          { width: contentW }
        );

      let y = 110;
      doc
        .fillColor('#475569')
        .fontSize(8.5)
        .font('Helvetica')
        .text(`Filtros aplicados: ${input.filterSummary}`, 40, y, { width: contentW });
      y += 18;

      if (input.exportType === 'bookings') {
        const total = input.bookings.length;
        const pending = input.bookings.filter((b) => b.status === 'pending').length;
        const confirmed = input.bookings.filter((b) => b.status === 'confirmed').length;
        const completed = input.bookings.filter((b) => b.status === 'completed').length;
        const cancelled = input.bookings.filter((b) => b.status === 'cancelled').length;

        const summaryCards: Array<[string, string]> = [
          ['Total registos', String(total)],
          ['Pendentes / Conf.', `${pending} / ${confirmed}`],
          ['Concluídas / Canc.', `${completed} / ${cancelled}`],
        ];
        if (!input.isStaffExport) {
          const totalActiveRevenue = input.bookings
            .filter((b) => b.status !== 'cancelled')
            .reduce((sum, b) => sum + (Number(b.totalAoa) || 0), 0);
          summaryCards.push([
            'Valor ativo (Kz)',
            Math.round(totalActiveRevenue).toLocaleString('pt-AO'),
          ]);
        }

        const cardW = (contentW - (summaryCards.length - 1) * 8) / summaryCards.length;
        summaryCards.forEach(([label, val], idx) => {
          const x = 40 + idx * (cardW + 8);
          doc.roundedRect(x, y, cardW, 38, 4).fillAndStroke('#F8FAFC', '#E2E8F0');
          doc.fillColor('#64748B').fontSize(7.5).font('Helvetica-Bold').text(label, x + 8, y + 7, { width: cardW - 16 });
          doc.fillColor('#0B2545').fontSize(11).font('Helvetica-Bold').text(val, x + 8, y + 20, { width: cardW - 16 });
        });
        y += 52;

        if (input.bookings.length === 0) {
          doc.fillColor('#64748B').fontSize(9.5).font('Helvetica').text('Sem reservas para os filtros selecionados.', 40, y);
        } else {
          const drawHeader = () => {
            doc.rect(40, y, contentW, 20).fill('#0B2545');
            doc.fillColor('#FFFFFF').fontSize(7.5).font('Helvetica-Bold');
            if (input.isStaffExport) {
              doc.text('Turista', 46, y + 6, { width: 120 });
              doc.text('Serviço', 170, y + 6, { width: 150 });
              doc.text('Check-in', 326, y + 6, { width: 70 });
              doc.text('Check-out', 398, y + 6, { width: 70 });
              doc.text('Estado', 470, y + 6, { width: 80 });
            } else {
              doc.text('Turista', 46, y + 6, { width: 96 });
              doc.text('Serviço', 146, y + 6, { width: 118 });
              doc.text('Datas', 268, y + 6, { width: 96 });
              doc.text('Estado', 368, y + 6, { width: 62 });
              doc.text('Valor (Kz)', 432, y + 6, { width: 66, align: 'right' });
              doc.text('Pagamento', 502, y + 6, { width: 48 });
            }
            y += 20;
          };

          drawHeader();

          input.bookings.forEach((bk, idx) => {
            if (y > doc.page.height - 72) {
              doc.addPage();
              y = 44;
              drawHeader();
            }
            doc.rect(40, y, contentW, 20).fill(idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC');
            doc.fillColor('#0F172A').fontSize(7.5).font('Helvetica');
            if (input.isStaffExport) {
              doc.text(bk.touristName, 46, y + 6, { width: 120, ellipsis: true });
              doc.text(bk.serviceName, 170, y + 6, { width: 150, ellipsis: true });
              doc.text(bk.checkInDate || '—', 326, y + 6, { width: 70 });
              doc.text(bk.checkOutDate || '—', 398, y + 6, { width: 70 });
              doc.text(bk.statusLabel, 470, y + 6, { width: 80 });
            } else {
              doc.text(bk.touristName, 46, y + 6, { width: 96, ellipsis: true });
              doc.text(bk.serviceName, 146, y + 6, { width: 118, ellipsis: true });
              doc.text(`${bk.checkInDate || '—'} → ${bk.checkOutDate || '—'}`, 268, y + 6, { width: 96 });
              doc.text(bk.statusLabel, 368, y + 6, { width: 62 });
              doc.text(
                Math.round(Number(bk.totalAoa) || 0).toLocaleString('pt-AO'),
                432,
                y + 6,
                { width: 66, align: 'right' }
              );
              doc.text(bk.paymentMethodLabel || '—', 502, y + 6, { width: 48, ellipsis: true });
            }
            y += 20;
          });
        }
      } else {
        const total = input.reviews.length;
        const avgRating =
          total > 0
            ? (input.reviews.reduce((sum, r) => sum + r.rating, 0) / total).toFixed(1)
            : '0.0';
        const repliedCount = input.reviews.filter((r) => Boolean(r.replyText.trim())).length;

        const summaryCards: Array<[string, string]> = [
          ['Total avaliações', String(total)],
          ['Média global', `${avgRating} / 5`],
          ['Respondidas', `${repliedCount} / ${total}`],
        ];
        const cardW = (contentW - (summaryCards.length - 1) * 8) / summaryCards.length;
        summaryCards.forEach(([label, val], idx) => {
          const x = 40 + idx * (cardW + 8);
          doc.roundedRect(x, y, cardW, 38, 4).fillAndStroke('#F8FAFC', '#E2E8F0');
          doc.fillColor('#64748B').fontSize(7.5).font('Helvetica-Bold').text(label, x + 8, y + 7, { width: cardW - 16 });
          doc.fillColor('#0B2545').fontSize(11).font('Helvetica-Bold').text(val, x + 8, y + 20, { width: cardW - 16 });
        });
        y += 52;

        if (input.reviews.length === 0) {
          doc.fillColor('#64748B').fontSize(9.5).font('Helvetica').text('Sem avaliações para os filtros selecionados.', 40, y);
        } else {
          input.reviews.forEach((rev, idx) => {
            if (y > doc.page.height - 105) {
              doc.addPage();
              y = 44;
            }
            doc.roundedRect(40, y, contentW, 1, 0).fill('#E2E8F0');
            y += 6;
            doc
              .fillColor('#0B2545')
              .fontSize(8.5)
              .font('Helvetica-Bold')
              .text(
                `${rev.touristName}  ·  ${rev.rating.toFixed(1)}/5${rev.serviceName ? `  ·  ${rev.serviceName}` : ''}`,
                44,
                y,
                { width: contentW - 88 }
              );
            doc
              .fillColor('#64748B')
              .fontSize(7.5)
              .font('Helvetica')
              .text(rev.stayDate || '', pageW - 125, y + 1, { width: 80, align: 'right' });
            y += 13;
            doc
              .fillColor('#334155')
              .fontSize(8)
              .font('Helvetica')
              .text(rev.comment || '—', 44, y, { width: contentW - 8 });
            y = doc.y + 4;
            if (rev.replyText.trim()) {
              doc
                .fillColor('#065F46')
                .fontSize(7.5)
                .font('Helvetica-Bold')
                .text(
                  `Resposta (${rev.repliedAt || '—'}): ${rev.replyText}`,
                  52,
                  y,
                  { width: contentW - 18 }
                );
              y = doc.y + 5;
            } else {
              y += 3;
            }
            if (idx === input.reviews.length - 1) {
              doc.roundedRect(40, y, contentW, 1, 0).fill('#E2E8F0');
            }
          });
        }
      }

      doc
        .fillColor('#64748B')
        .fontSize(7.2)
        .font('Helvetica')
        .text(
          `Documento gerado exclusivamente a partir de registos reais no Firestore do NHIMY TURISMO por ${input.generatedBy}.${
            input.isStaffExport
              ? ' Exportação operacional (equipa) — dados financeiros e de conta omitidos.'
              : ''
          }`,
          40,
          doc.page.height - 42,
          { width: contentW, align: 'center' }
        );

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

// Bounded TTL cache helper to prevent memory bloat under high concurrent traffic
class BoundedTtlCache<T> {
  private store = new Map<string, { value: T; expiresAt: number }>();
  private readonly maxEntries: number;
  private readonly ttlMs: number;

  constructor(maxEntries: number, ttlMs: number) {
    this.maxEntries = maxEntries;
    this.ttlMs = ttlMs;
  }

  get(key: string): T | null {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    // Refresh recency
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.value;
  }

  set(key: string, value: T): void {
    if (this.store.has(key)) {
      this.store.delete(key);
    } else if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) this.store.delete(oldestKey);
    }
    this.store.set(key, { value, expiresAt: Date.now() + this.ttlMs });
  }
}

interface TranslateResultPayload {
  detectedLang: 'pt' | 'en' | 'fr';
  translations: { pt: string; en: string; fr: string };
}

interface GeocodeResultPayload {
  latitude: number;
  longitude: number;
  formattedAddress: string;
  granularity: string;
  placeId: string;
}

const translateCache = new BoundedTtlCache<TranslateResultPayload>(2500, 6 * 60 * 60 * 1000);
const translateInFlight = new Map<string, Promise<TranslateResultPayload>>();

const geocodeCache = new BoundedTtlCache<GeocodeResultPayload>(1200, 24 * 60 * 60 * 1000);
const geocodeInFlight = new Map<string, Promise<GeocodeResultPayload>>();

// Reusable Gemini client singleton across concurrent requests
let cachedAiClient: { apiKey: string; client: GoogleGenAI } | null = null;
function getGeminiClient(apiKey: string): GoogleGenAI {
  if (cachedAiClient && cachedAiClient.apiKey === apiKey) {
    return cachedAiClient.client;
  }
  const client = new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: 12000,
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
  cachedAiClient = { apiKey, client };
  return client;
}

function createRateLimiter(maxRequests: number, windowMs: number) {
  const hits = new Map<string, { count: number; resetAt: number }>();

  // Periodic cleanup to keep memory flat across thousands of unique client IPs
  setInterval(() => {
    const now = Date.now();
    for (const [ip, rec] of hits.entries()) {
      if (now > rec.resetAt) hits.delete(ip);
    }
  }, windowMs).unref();

  return (req: Request, res: Response, next: NextFunction) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const record = hits.get(clientIp);
    if (!record || now > record.resetAt) {
      hits.set(clientIp, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (record.count >= maxRequests) {
      res.status(429).json({
        error: 'Muitos pedidos em simultâneo. Aguarde alguns segundos e tente novamente.',
        quotaExceeded: true,
      });
      return;
    }
    record.count += 1;
    next();
  };
}

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(self), camera=(self), microphone=()');
  next();
});
app.use(compression());
app.use(express.json({ limit: '1mb' }));
app.use((err: { type?: string; status?: number }, _req: Request, res: Response, next: NextFunction) => {
  if (err?.type === 'entity.parse.failed' || err?.status === 400) {
    res.status(400).json({ error: 'Corpo do pedido JSON inválido.' });
    return;
  }
  next(err);
});

const translateLimiter = createRateLimiter(120, 60 * 1000);
const geocodeLimiter = createRateLimiter(90, 60 * 1000);
const adminActionLimiter = createRateLimiter(30, 60 * 1000);
const loginLimiter = createRateLimiter(12, 60 * 1000);

// Health probe endpoint for load balancers / auto-scaling checks
app.get('/api/health', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({ ok: true });
});

// Admin/Owner fallback authentication reading SUPER_ADMIN_EMAIL / SUPER_ADMIN_PASSWORD from server env
app.post('/api/auth/login', loginLimiter, (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const creds = resolveSuperAdminCredentials();
  if (creds.missingVars.length > 0) {
    res.status(503).json({
      ok: false,
      code: 'MISSING_ADMIN_ENV',
      missingVars: creds.missingVars,
      error: `Variável não encontrada: ${creds.missingVars.join(', ')}. Configure nas variáveis de ambiente do servidor.`,
    });
    return;
  }

  const submittedEmail = String(req.body?.email || '').trim().toLowerCase();
  const submittedPassword = String(req.body?.password || '');
  if (!submittedEmail || !submittedPassword) {
    res.status(400).json({
      ok: false,
      code: 'INVALID_INPUT',
      error: 'Preencha o email e a senha.',
    });
    return;
  }

  if (!timingSafeTextEqual(submittedEmail, creds.email)) {
    res.status(403).json({
      ok: false,
      code: 'NOT_ADMIN_EMAIL',
      error: 'Email não é admin.',
    });
    return;
  }

  if (!timingSafeTextEqual(submittedPassword, creds.password)) {
    res.status(401).json({
      ok: false,
      code: 'WRONG_PASSWORD',
      error: 'Senha errada.',
    });
    return;
  }

  const expiresAtMs = Date.now() + 8 * 60 * 60 * 1000;
  const token = signAdminEnvSessionToken(creds.email, expiresAtMs);
  res.json({
    ok: true,
    token,
    email: creds.email,
    displayName: 'Proprietário NHIMY',
    role: 'admin',
    level: 1,
    expiresAtMs,
  });
});

app.get('/api/auth/session', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const authHeader = String(req.headers.authorization || '').trim();
  const match = /^Bearer\s+(.+)$/i.exec(authHeader);
  if (!match?.[1]) {
    res.status(401).json({ ok: false, error: 'Sessão não encontrada.' });
    return;
  }
  const verified = verifyAdminEnvSessionToken(match[1].trim());
  if (!verified) {
    res.status(401).json({ ok: false, error: 'Sessão inválida ou expirada.' });
    return;
  }
  res.json({
    ok: true,
    email: verified.email,
    role: 'admin',
    level: verified.level,
    expiresAtMs: verified.expiresAtMs,
  });
});

  // Exposes provisioned key safely to client Map loader with short cache to reduce load under high concurrency
  app.get('/api/maps-config', (_req, res) => {
    const apiKey = resolveServerMapsKey();
    res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');
    res.json({
      hasKey: Boolean(apiKey),
      apiKey,
      region: 'AO',
    });
  });

  // Server-side automatic translation endpoint for NHIMY TURISMO Chat (PT / EN / FR)
  app.post('/api/translate', translateLimiter, async (req, res) => {
    const rawText = String(req.body?.text || '').trim();
    const hintLangRaw = String(req.body?.sourceLang || 'pt').toLowerCase();
    const hintLang = hintLangRaw === 'en' || hintLangRaw === 'fr' ? hintLangRaw : 'pt';

    if (!rawText) {
      res.status(400).json({ error: 'Texto em falta para tradução.' });
      return;
    }

    if (rawText.length > 2000) {
      res.status(400).json({ error: 'Mensagem excede o limite de 2000 caracteres.' });
      return;
    }

    const cacheKey = `${hintLang}:${rawText}`;
    const cached = translateCache.get(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    const apiKey = resolveGeminiApiKey();
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error: 'Chave Gemini API não configurada no servidor.',
        missingKey: true,
      });
      return;
    }

    try {
      let pending = translateInFlight.get(cacheKey);
      if (!pending) {
        const ai = getGeminiClient(apiKey);
        const isTransientGeminiError = (err: unknown): boolean => {
          const errObj = err as { status?: number; message?: string };
          const msg = String(errObj?.message || '').toUpperCase();
          return (
            errObj?.status === 502 ||
            errObj?.status === 503 ||
            errObj?.status === 504 ||
            msg.includes('UNAVAILABLE') ||
            msg.includes('HIGH DEMAND') ||
            msg.includes('OVERLOADED')
          );
        };

        pending = (async (): Promise<TranslateResultPayload> => {
          let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null = null;
          const attempts: { model: string; useLowThinking: boolean; delayMs: number }[] = [
            { model: 'gemini-4-hydrogen', useLowThinking: true, delayMs: 0 },
            { model: 'gemini-3.5-flash-lite', useLowThinking: false, delayMs: 350 },
          ];

          for (let i = 0; i < attempts.length; i++) {
            const cfg = attempts[i];
            if (cfg.delayMs > 0) {
              await new Promise((r) => setTimeout(r, cfg.delayMs));
            }
            try {
              response = await ai.models.generateContent({
                model: cfg.model,
                contents: `Hint UI language of sender: "${hintLang}".\nMessage to translate accurately:\n"""${rawText}"""`,
                config: {
                  ...(cfg.useLowThinking ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } : {}),
                  systemInstruction:
                    'You are a precision tourism translator for NHIMY TURISMO (Angola). ' +
                    'Detect the true language of the user message (pt, en, or fr) and produce faithful, natural, exact translations into Portuguese (pt), English (en), and French (fr). ' +
                    'CRITICAL ACCURACY RULES: ' +
                    '1. Preserve ALL numbers, prices, currencies (Kz, AOA, USD, EUR), dates, times, phone references, GPS coordinates, and Angolan toponyms/proper nouns (e.g., Luanda, Benguela, Praia Morena, Kwanza, Namibe, Lubango, Kalandula, Baía Azul) verbatim without changing any figures or meanings. ' +
                    '2. Keep the original intent, booking terms (check-in, check-out, deposit, guide, transfer, receipt), and tone intact — never paraphrase prices or dates. ' +
                    '3. For the detected source language field, keep the cleaned original wording intact without altering facts.',
                  responseMimeType: 'application/json',
                  responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                      detectedLang: {
                        type: Type.STRING,
                        enum: ['pt', 'en', 'fr'],
                      },
                      pt: { type: Type.STRING },
                      en: { type: Type.STRING },
                      fr: { type: Type.STRING },
                    },
                    required: ['detectedLang', 'pt', 'en', 'fr'],
                  },
                },
              });
              break;
            } catch (attemptErr) {
              if (i < attempts.length - 1 && isTransientGeminiError(attemptErr)) {
                continue;
              }
              throw attemptErr;
            }
          }

          const textOutput = response?.text?.trim();
          if (!textOutput) {
            throw Object.assign(new Error('Resposta vazia do serviço de tradução.'), { status: 502 });
          }

          const parsed = JSON.parse(textOutput) as {
            detectedLang?: string;
            pt?: string;
            en?: string;
            fr?: string;
          };

          const detectedLang: 'pt' | 'en' | 'fr' =
            parsed.detectedLang === 'en' || parsed.detectedLang === 'fr'
              ? parsed.detectedLang
              : 'pt';

          const result: TranslateResultPayload = {
            detectedLang,
            translations: {
              pt: String(parsed.pt || rawText).trim(),
              en: String(parsed.en || rawText).trim(),
              fr: String(parsed.fr || rawText).trim(),
            },
          };

          translateCache.set(cacheKey, result);
          return result;
        })().finally(() => {
          translateInFlight.delete(cacheKey);
        });

        translateInFlight.set(cacheKey, pending);
      }

      const payload = await pending;
      res.json(payload);
    } catch (error: unknown) {
      const errObj = error as { status?: number; message?: string };
      const msg = String(errObj?.message || 'Erro ao traduzir mensagem.');
      const isQuota =
        errObj?.status === 429 ||
        msg.includes('RESOURCE_EXHAUSTED') ||
        msg.toLowerCase().includes('quota');
      res.status(isQuota ? 429 : errObj?.status && errObj.status >= 400 ? errObj.status : 502).json({
        error: isQuota ? 'Limite de pedidos de tradução atingido. Tente novamente.' : msg,
        quotaExceeded: isQuota,
      });
    }
  });

  // Server-side Geocoding API v4 proxy with caching & in-flight deduplication
  app.get('/api/geocode', geocodeLimiter, async (req, res) => {
    const rawAddress = String(req.query.address || '').trim();
    if (!rawAddress) {
      res.status(400).json({ error: 'Endereço em falta para geocodificação.' });
      return;
    }

    const normKey = rawAddress.toLowerCase();
    const cached = geocodeCache.get(normKey);
    if (cached) {
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.json(cached);
      return;
    }

    const apiKey = resolveServerMapsKey();
    if (!apiKey) {
      res.status(503).json({
        error: 'Chave Google Maps não configurada no ambiente do servidor.',
        missingKey: true,
      });
      return;
    }

    try {
      let pending = geocodeInFlight.get(normKey);
      if (!pending) {
        pending = (async (): Promise<GeocodeResultPayload> => {
          const encoded = encodeURIComponent(rawAddress);
          const url = `https://geocode.googleapis.com/v4/geocode/address/${encoded}?regionCode=ao&languageCode=pt`;

          const upstream = await fetch(url, {
            method: 'GET',
            headers: {
              'X-Goog-Api-Key': apiKey,
              'X-Goog-Maps-Solution-ID': MAPS_ATTRIBUTION_HEADER,
              'X-Goog-FieldMask':
                'results.placeId,results.location,results.formattedAddress,results.granularity',
            },
          });

          const body = await upstream.json().catch(() => ({}));

          if (!upstream.ok) {
            const msg = String(body?.error?.message || upstream.statusText || '');
            const isQuota =
              upstream.status === 429 ||
              msg.includes('RESOURCE_EXHAUSTED') ||
              msg.toLowerCase().includes('quota');
            throw Object.assign(
              new Error(
                isQuota
                  ? 'Quota do Google Maps Geocoding excedida.'
                  : msg || 'Falha ao geocodificar endereço.'
              ),
              { status: isQuota ? 429 : upstream.status, quotaExceeded: isQuota }
            );
          }

          const first = Array.isArray(body?.results) ? body.results[0] : null;
          if (!first?.location) {
            throw Object.assign(
              new Error('Nenhuma coordenada encontrada em Angola para este endereço.'),
              { status: 404 }
            );
          }

          const result: GeocodeResultPayload = {
            latitude: Number(first.location.latitude),
            longitude: Number(first.location.longitude),
            formattedAddress: String(first.formattedAddress || rawAddress),
            granularity: String(first.granularity || 'APPROXIMATE'),
            placeId: String(first.placeId || ''),
          };

          geocodeCache.set(normKey, result);
          return result;
        })().finally(() => {
          geocodeInFlight.delete(normKey);
        });

        geocodeInFlight.set(normKey, pending);
      }

      const payload = await pending;
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.json(payload);
    } catch (error: unknown) {
      const errObj = error as { status?: number; quotaExceeded?: boolean; message?: string };
      res.status(errObj?.status || 502).json({
        error: errObj?.message || 'Erro de rede ao contactar serviço de geocodificação.',
        quotaExceeded: Boolean(errObj?.quotaExceeded),
      });
    }
  });

  // Admin HQ: Real SMTP invite email delivery endpoint (never simulates sending)
  app.post('/api/admin/send-invite-email', adminActionLimiter, async (req, res) => {
    try {
      const caller = await verifyFirebaseCaller(req);
      const recipientEmail = String(req.body?.recipientEmail || '').trim().toLowerCase();
      const recipientName = String(req.body?.recipientName || '').trim().slice(0, 120);
      const levelNum = Number(req.body?.level || 3);
      const rawAcceptUrl = String(req.body?.acceptUrl || '').trim();
      const inviterName = String(req.body?.inviterName || caller.displayName || caller.email).trim().slice(0, 120);

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail) || !recipientName || ![1, 2, 3].includes(levelNum)) {
        res.status(400).json({
          ok: false,
          status: 'failed',
          error: 'Dados do convite inválidos para envio de e-mail.',
        });
        return;
      }

      const fallbackOrigin = resolvePublicOrigin(req);
      const safeAcceptUrl =
        /^https?:\/\//i.test(rawAcceptUrl)
          ? rawAcceptUrl.slice(0, 500)
          : `${fallbackOrigin || ''}/?view=admin&invite=${encodeURIComponent(recipientEmail)}`;

      const smtp = resolveSmtpConfig();
      if (!smtp.configured) {
        res.status(503).json({
          ok: false,
          status: 'failed',
          missingConfig: true,
          error:
            'SMTP_NOT_CONFIGURED: As credenciais SMTP (SMTP_HOST, SMTP_USER, SMTP_PASS) ainda não estão configuradas nas variáveis de ambiente do servidor.',
        });
        return;
      }

      const transporter = nodemailer.createTransport({
        host: smtp.host,
        port: smtp.port,
        secure: smtp.secure,
        auth: {
          user: smtp.user,
          pass: smtp.pass,
        },
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
      });

      const levelLabelPt =
        levelNum === 1
          ? 'Nível 1 (Proprietário / Acesso Total)'
          : levelNum === 2
            ? 'Nível 2 (Gestor Operacional)'
            : 'Nível 3 (Operador de Campo)';
      const twoFactorNoticePt =
        'Após iniciar sessão com o teu e-mail verificado, terás acesso imediato ao Painel Administrativo conforme o teu nível.';

      const safeNameHtml = escapeHtml(recipientName);
      const safeEmailHtml = escapeHtml(recipientEmail);
      const safeInviterHtml = escapeHtml(inviterName);
      const safeUrlHtml = escapeHtml(safeAcceptUrl);

      const subject = `Convite Oficial NHIMY TURISMO · Acesso Equipa (${levelLabelPt})`;
      const textBody = [
        `Olá ${recipientName},`,
        '',
        `${inviterName} emitiu um convite oficial para integrarares a equipa do NHIMY TURISMO como ${levelLabelPt}.`,
        '',
        `Link de aceitação: ${safeAcceptUrl}`,
        '',
        'Instruções de acesso:',
        `1. Abre o link acima e entra (ou cria conta) usando exatamente este e-mail: ${recipientEmail}`,
        '2. Confirma o teu endereço de e-mail através do link de verificação Firebase caso utilizes palavra-passe.',
        `3. ${twoFactorNoticePt}`,
        '',
        'Equipa NHIMY TURISMO · Angola',
      ].join('\n');

      const htmlBody = `
        <div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#f8fafc;color:#0f172a;">
          <div style="background:#0B2545;color:#ffffff;padding:20px 24px;border-radius:14px 14px 0 0;">
            <div style="font-size:11px;font-weight:700;letter-spacing:1px;color:#fdba74;text-transform:uppercase;">NHIMY TURISMO · EQUIPA OFICIAL</div>
            <h1 style="margin:6px 0 0;font-size:20px;line-height:1.3;">Convite para o Painel Administrativo</h1>
          </div>
          <div style="background:#ffffff;padding:24px;border:1px solid #e2e8f0;border-top:none;border-radius:0 0 14px 14px;">
            <p style="margin:0 0 12px;font-size:14px;">Olá <strong>${safeNameHtml}</strong>,</p>
            <p style="margin:0 0 16px;font-size:14px;line-height:1.6;">
              <strong>${safeInviterHtml}</strong> autorizou o teu acesso à equipa administrativa do <strong>NHIMY TURISMO</strong> com perfil <strong>${escapeHtml(levelLabelPt)}</strong>.
            </p>
            <div style="margin:20px 0;">
              <a href="${safeUrlHtml}" style="display:inline-block;background:#EA580C;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 22px;border-radius:10px;">
                Aceitar Convite e Aceder ao Painel
              </a>
            </div>
            <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px;font-size:13px;line-height:1.6;">
              <strong>Instruções de primeiro acesso:</strong>
              <ol style="margin:8px 0 0;padding-left:18px;">
                <li>Abre o link acima e autentica-te (ou cria conta) exatamente com o e-mail <strong>${safeEmailHtml}</strong>.</li>
                <li>Confirma a verificação do e-mail caso cries palavra-passe nova.</li>
                <li>${escapeHtml(twoFactorNoticePt)}</li>
              </ol>
            </div>
            <p style="margin:16px 0 0;font-size:12px;color:#64748b;word-break:break-all;">
              Se o botão não abrir, copia este endereço: ${safeUrlHtml}
            </p>
          </div>
        </div>
      `;

      const info = await transporter.sendMail({
        from: smtp.from,
        to: recipientEmail,
        subject,
        text: textBody,
        html: htmlBody,
      });

      res.json({
        ok: true,
        status: 'sent',
        messageId: String(info.messageId || ''),
        sentAtMs: Date.now(),
      });
    } catch (error: unknown) {
      const errObj = error as { status?: number; message?: string };
      const statusCode = errObj?.status && errObj.status >= 400 ? errObj.status : 502;
      res.status(statusCode).json({
        ok: false,
        status: 'failed',
        error: String(errObj?.message || 'Falha ao enviar e-mail de convite via SMTP.'),
      });
    }
  });

  // Admin HQ: 2FA TOTP Setup (generates fresh Base32 secret + QR Data URL)
  app.post('/api/admin/2fa/setup', adminActionLimiter, async (req, res) => {
    try {
      const caller = await verifyFirebaseCaller(req);
      const secret = encodeBase32(crypto.randomBytes(20));
      const label = encodeURIComponent(`NHIMY TURISMO:${caller.email}`);
      const otpauthUrl = `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent('NHIMY TURISMO')}&algorithm=SHA1&digits=6&period=30`;
      const qrDataUrl = await QRCode.toDataURL(otpauthUrl, {
        width: 220,
        margin: 2,
        color: { dark: '#0B2545', light: '#FFFFFF' },
      });
      res.json({
        secret,
        otpauthUrl,
        qrDataUrl,
      });
    } catch (error: unknown) {
      const errObj = error as { status?: number; message?: string };
      res.status(errObj?.status || 500).json({
        error: String(errObj?.message || 'TWO_FACTOR_SETUP_FAILED'),
      });
    }
  });

  // Admin HQ: 2FA TOTP Verification (RFC 6238 check with constant-time comparison)
  app.post('/api/admin/2fa/verify', adminActionLimiter, async (req, res) => {
    try {
      const caller = await verifyFirebaseCaller(req);
      const code = String(req.body?.code || '').trim();
      const secret = String(req.body?.secret || '').trim().toUpperCase();
      const lastVerifiedStep = Number(req.body?.lastVerifiedStep || 0);

      const result = verifyTotpCode(secret, code);
      if (!result.valid) {
        res.status(401).json({
          valid: false,
          error: 'TWO_FACTOR_INVALID_CODE',
        });
        return;
      }

      if (lastVerifiedStep > 0 && result.matchedStep <= lastVerifiedStep) {
        res.status(409).json({
          valid: false,
          error: 'TWO_FACTOR_CODE_ALREADY_USED',
        });
        return;
      }

      const verifiedAtMs = Date.now();
      const verifiedUntilMs = verifiedAtMs + 8 * 60 * 60 * 1000;
      const verificationProof = crypto
        .createHmac('sha256', getTwoFactorSigningKey())
        .update(`${caller.uid}:${verifiedUntilMs}:${result.matchedStep}`)
        .digest('hex');

      res.json({
        valid: true,
        verifiedAtMs,
        verifiedUntilMs,
        matchedStep: result.matchedStep,
        verificationProof,
      });
    } catch (error: unknown) {
      const errObj = error as { status?: number; message?: string };
      res.status(errObj?.status || 500).json({
        valid: false,
        error: String(errObj?.message || 'TWO_FACTOR_VERIFY_FAILED'),
      });
    }
  });

  // Admin HQ: Real PDF report generation (preview/download directly from live Firestore data)
  app.post('/api/admin/reports/preview-pdf', adminActionLimiter, async (req, res) => {
    try {
      const caller = await verifyFirebaseCaller(req);
      const reportData = sanitizeReportPdfPayload(
        (req.body || {}) as Record<string, unknown>,
        caller.displayName || caller.email
      );
      const pdfBuffer = await buildReportPdfBuffer(reportData);
      const safeFilePart = reportData.scopeLabel
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 40) || 'angola';
      const fileName = `nhimy-relatorio-${reportData.frequency}-${safeFilePart}-${new Date().toISOString().slice(0, 10)}.pdf`;
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      res.setHeader('Cache-Control', 'no-store');
      res.send(pdfBuffer);
    } catch (error: unknown) {
      const errObj = error as { status?: number; message?: string };
      res.status(errObj?.status && errObj.status >= 400 ? errObj.status : 500).json({
        ok: false,
        error: String(errObj?.message || 'PDF_REPORT_GENERATION_FAILED'),
      });
    }
  });

  // Entity Panel: Real PDF export (Reservas & Avaliações, respecting staff permissions)
  app.post('/api/entity/export-pdf', adminActionLimiter, async (req, res) => {
    try {
      const caller = await verifyFirebaseCaller(req);
      const exportData = sanitizeEntityExportPdfPayload(
        (req.body || {}) as Record<string, unknown>,
        caller.displayName || caller.email
      );
      const pdfBuffer = await buildEntityExportPdfBuffer(exportData);
      const safeName =
        exportData.entityName
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
          .slice(0, 40) || 'entidade';
      const fileName = `nhimy-${safeName}-${exportData.exportType}-${new Date().toISOString().slice(0, 10)}.pdf`;
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      res.setHeader('Cache-Control', 'no-store');
      res.send(pdfBuffer);
    } catch (error: unknown) {
      const errObj = error as { status?: number; message?: string };
      res.status(errObj?.status && errObj.status >= 400 ? errObj.status : 500).json({
        ok: false,
        error: String(errObj?.message || 'ENTITY_PDF_EXPORT_FAILED'),
      });
    }
  });

  // Admin HQ: Real PDF report email dispatch via configured SMTP (never simulates sending)
  app.post('/api/admin/reports/send-pdf', adminActionLimiter, async (req, res) => {
    try {
      const caller = await verifyFirebaseCaller(req);
      const recipientEmail = String(req.body?.recipientEmail || '').trim().toLowerCase();
      const recipientName = String(req.body?.recipientName || '').trim().slice(0, 120);

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail) || !recipientName) {
        res.status(400).json({
          ok: false,
          status: 'failed',
          error: 'Destinatário inválido para envio do relatório PDF.',
        });
        return;
      }

      const smtp = resolveSmtpConfig();
      if (!smtp.configured) {
        res.status(503).json({
          ok: false,
          status: 'failed',
          missingConfig: true,
          error:
            'SMTP_NOT_CONFIGURED: As credenciais SMTP (SMTP_HOST, SMTP_USER, SMTP_PASS) ainda não estão configuradas nas variáveis de ambiente do servidor.',
        });
        return;
      }

      const reportData = sanitizeReportPdfPayload(
        (req.body || {}) as Record<string, unknown>,
        caller.displayName || caller.email
      );
      const pdfBuffer = await buildReportPdfBuffer(reportData);
      const safeFilePart = reportData.scopeLabel
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 40) || 'angola';
      const fileName = `nhimy-relatorio-${reportData.frequency}-${safeFilePart}-${new Date().toISOString().slice(0, 10)}.pdf`;

      const transporter = nodemailer.createTransport({
        host: smtp.host,
        port: smtp.port,
        secure: smtp.secure,
        auth: {
          user: smtp.user,
          pass: smtp.pass,
        },
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 20000,
      });

      const freqLabel = reportData.frequency === 'monthly' ? 'Mensal' : 'Semanal';
      const subject = `NHIMY TURISMO · Relatório ${freqLabel} (${reportData.scopeLabel}) · ${reportData.periodLabel}`;

      const safeRecipHtml = escapeHtml(recipientName);
      const safeScopeHtml = escapeHtml(reportData.scopeLabel);
      const safePeriodHtml = escapeHtml(reportData.periodLabel);
      const safeReportNameHtml = escapeHtml(reportData.reportName);

      const textBody = [
        `Olá ${recipientName},`,
        '',
        `Segue em anexo o relatório ${freqLabel.toLowerCase()} "${reportData.reportName}" do NHIMY TURISMO.`,
        `Âmbito: ${reportData.scopeLabel}`,
        `Período: ${reportData.periodLabel}`,
        '',
        `Resumo rápido (dados reais Firestore):`,
        `- Entidades ativas / total: ${reportData.kpis.activeEntities} / ${reportData.kpis.totalEntities}`,
        `- Selos verificados ativos: ${reportData.kpis.verifiedEntities}`,
        `- Verificações pendentes: ${reportData.kpis.pendingVerifications}`,
        `- Alertas SOS abertos / total: ${reportData.kpis.openSosAlerts} / ${reportData.kpis.totalSosAlerts}`,
        `- Denúncias abertas / total: ${reportData.kpis.openModerationReports} / ${reportData.kpis.totalModerationReports}`,
        `- Selos a expirar (<=30d): ${reportData.kpis.expiringBadges30d}`,
        ...(reportData.statsSummary
          ? [
              `- Faturação declarada (${reportData.statsPeriodKey || 'mês'}): ${formatAoaPdf(reportData.statsSummary.closingDeclaredRevenueAoaTotal)} (autodeclarada / não auditada)`,
            ]
          : []),
        '',
        'Equipa NHIMY TURISMO · Angola',
      ].join('\n');

      const htmlBody = `
        <div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#f8fafc;color:#0f172a;">
          <div style="background:#0B2545;color:#ffffff;padding:20px 24px;border-radius:14px 14px 0 0;">
            <div style="font-size:11px;font-weight:700;letter-spacing:1px;color:#fdba74;text-transform:uppercase;">NHIMY TURISMO · RELATÓRIO ${escapeHtml(freqLabel.toUpperCase())}</div>
            <h1 style="margin:6px 0 0;font-size:19px;">${safeReportNameHtml}</h1>
          </div>
          <div style="background:#ffffff;padding:24px;border:1px solid #e2e8f0;border-top:none;border-radius:0 0 14px 14px;font-size:13.5px;line-height:1.6;">
            <p style="margin:0 0 12px;">Olá <strong>${safeRecipHtml}</strong>,</p>
            <p style="margin:0 0 14px;">Segue em anexo o ficheiro PDF com os dados reais do período <strong>${safePeriodHtml}</strong> para o âmbito <strong>${safeScopeHtml}</strong>.</p>
            <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px 16px;font-size:13px;">
              <div><strong>Entidades ativas / total:</strong> ${reportData.kpis.activeEntities} / ${reportData.kpis.totalEntities}</div>
              <div><strong>Selos verificados ativos:</strong> ${reportData.kpis.verifiedEntities}</div>
              <div><strong>Verificações pendentes:</strong> ${reportData.kpis.pendingVerifications}</div>
              <div><strong>SOS abertos / total:</strong> ${reportData.kpis.openSosAlerts} / ${reportData.kpis.totalSosAlerts}</div>
              <div><strong>Denúncias abertas / total:</strong> ${reportData.kpis.openModerationReports} / ${reportData.kpis.totalModerationReports}</div>
              <div><strong>Selos a expirar (&le;30d):</strong> ${reportData.kpis.expiringBadges30d}</div>
              ${
                reportData.statsSummary
                  ? `<div><strong>Faturação declarada (${escapeHtml(reportData.statsPeriodKey || 'mês')}):</strong> ${escapeHtml(formatAoaPdf(reportData.statsSummary.closingDeclaredRevenueAoaTotal))}</div>`
                  : ''
              }
            </div>
            <p style="margin:14px 0 0;font-size:11.5px;color:#64748b;">
              Todos os valores provêm exclusivamente do Firestore do NHIMY TURISMO (sem estimativas).
            </p>
          </div>
        </div>
      `;

      const info = await transporter.sendMail({
        from: smtp.from,
        to: recipientEmail,
        subject,
        text: textBody,
        html: htmlBody,
        attachments: [
          {
            filename: fileName,
            content: pdfBuffer,
            contentType: 'application/pdf',
          },
        ],
      });

      res.json({
        ok: true,
        status: 'sent',
        messageId: String(info.messageId || ''),
        sentAtMs: Date.now(),
        periodLabel: reportData.periodLabel,
        fileName,
      });
    } catch (error: unknown) {
      const errObj = error as { status?: number; message?: string };
      const statusCode = errObj?.status && errObj.status >= 400 ? errObj.status : 502;
      res.status(statusCode).json({
        ok: false,
        status: 'failed',
        error: String(errObj?.message || 'Falha ao enviar relatório PDF via SMTP.'),
      });
    }
  });

  const resolvePublicOrigin = (req: Request): string => {
    const configured = cleanEnvValue(process.env.APP_URL, ['MY_APP_URL']).replace(/\/+$/, '');
    if (configured) {
      try {
        const parsed = new URL(configured);
        if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
          return parsed.origin;
        }
      } catch {
        // ignore invalid APP_URL
      }
    }
    const host = req.get('host');
    if (host && /^[a-zA-Z0-9.-]+(?::\d+)?$/.test(host)) {
      const proto = req.protocol === 'https' ? 'https' : 'http';
      return `${proto}://${host}`;
    }
    return '';
  };

  app.get('/robots.txt', (req, res) => {
    const origin = resolvePublicOrigin(req);
    const lines = ['User-agent: *', 'Allow: /', 'Disallow: /api/'];
    if (origin) {
      lines.push(`Sitemap: ${origin}/sitemap.xml`);
    }
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(`${lines.join('\n')}\n`);
  });

  const SITEMAP_PROVINCE_IDS = [
    'namibe', 'luanda', 'malanje', 'huila', 'benguela', 'cabinda', 'bengo',
    'bie', 'cuando', 'cubango', 'cuanza-norte', 'cuanza-sul', 'cunene',
    'huambo', 'icolo-e-bengo', 'lunda-norte', 'lunda-sul', 'moxico',
    'moxico-leste', 'uige', 'zaire',
  ];

  const escapeXml = (val: string): string =>
    val
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');

  app.get('/sitemap.xml', (req, res) => {
    const origin = resolvePublicOrigin(req);
    const base = origin ? `${origin}/` : '/';
    const today = new Date().toISOString().split('T')[0];
    const urlEntries = [
      { loc: base, priority: '1.0', changefreq: 'daily' },
      ...SITEMAP_PROVINCE_IDS.map((id) => ({
        loc: `${base}?province=${encodeURIComponent(id)}`,
        priority: '0.8',
        changefreq: 'weekly',
      })),
    ];
    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...urlEntries.map(
        (entry) =>
          `  <url>\n    <loc>${escapeXml(entry.loc)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${entry.changefreq}</changefreq>\n    <priority>${entry.priority}</priority>\n  </url>`
      ),
      '</urlset>',
      '',
    ].join('\n');
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(xml);
  });

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(
      '/assets',
      express.static(path.join(distPath, 'assets'), {
        maxAge: '1y',
        immutable: true,
      })
    );
    app.use(
      '/images',
      express.static(path.join(distPath, 'images'), {
        maxAge: '7d',
      })
    );
    app.use(
      express.static(distPath, {
        maxAge: '1h',
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('index.html') || filePath.endsWith('sw.js')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      })
    );
    app.all('/api/*', (_req, res) => {
      res.status(404).json({ error: 'Endpoint não encontrado.' });
    });
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  if (process.env.NODE_ENV === 'production') {
    if (!cleanEnvValue(process.env.TWO_FACTOR_SIGNING_SECRET)) {
      console.warn(
        'Warning: TWO_FACTOR_SIGNING_SECRET is not set; using ephemeral in-memory key for 2FA signing.'
      );
    }
    if (!cleanEnvValue(process.env.SESSION_SECRET)) {
      console.warn(
        'Warning: SESSION_SECRET is not set; using ephemeral in-memory key for admin fallback sessions.'
      );
    }
  }

  const httpServer = app.listen(PORT, '0.0.0.0', () => {
    console.log(`NHIMY TURISMO server listening on http://0.0.0.0:${PORT}`);
  });
  httpServer.keepAliveTimeout = 65000;
  httpServer.headersTimeout = 66000;
  httpServer.maxRequestsPerSocket = 0;

  const handleShutdown = (signal: string) => {
    console.log(`Received ${signal}, shutting down HTTP server gracefully...`);
    httpServer.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.once('SIGTERM', () => handleShutdown('SIGTERM'));
  process.once('SIGINT', () => handleShutdown('SIGINT'));
}

const isDirectExecution =
  !process.env.VERCEL &&
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectExecution) {
  startServer().catch((err) => {
    console.error('Fatal server startup error:', err);
    process.exit(1);
  });
}

export default app;
