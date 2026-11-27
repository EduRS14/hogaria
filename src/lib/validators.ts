import { CATEGORY_MAP, ServiceCategoryId, SUPPORT_WHATSAPP } from '@/constants/catalog';
import { ServiceRequestRecord } from '@/types/models';

export function normalizePeruvianWhatsapp(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 9 && digits.startsWith('9')) {
    return `51${digits}`;
  }
  if (digits.length === 11 && digits.startsWith('519')) {
    return digits;
  }
  return null;
}

export function formatWhatsappDisplay(raw: string): string {
  const normalized = normalizePeruvianWhatsapp(raw);
  if (!normalized) return raw;
  const local = normalized.slice(2);
  return `+51 ${local.slice(0, 3)} ${local.slice(3, 6)} ${local.slice(6)}`;
}

export function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00`);
  return !Number.isNaN(parsed.getTime());
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function generateUuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function buildRequestWhatsAppUrl(params: {
  targetWhatsapp?: string | null;
  clientName: string;
  clientWhatsapp: string;
  services: ServiceCategoryId[];
  workerName?: string | null;
  district: string;
  serviceDate: string;
  durationHours: number;
  details: string;
}): string {
  const normalizedTarget =
    normalizePeruvianWhatsapp(params.targetWhatsapp || '') ||
    normalizePeruvianWhatsapp(SUPPORT_WHATSAPP) ||
    '51999999999';

  const serviceLabels = params.services
    .map((s) => CATEGORY_MAP[s]?.label || s)
    .join(', ');

  const isCombo = params.services.length >= 2;
  const greeting = params.workerName
    ? `Hola ${params.workerName}, te escribo desde Hogaria para coordinar un servicio.`
    : `Hola equipo Hogaria, solicité un ${isCombo ? 'combo de servicios' : 'servicio'} y deseo coordinarlo.`;

  const lines = [
    greeting,
    '',
    `• Cliente: ${params.clientName}`,
    `• WhatsApp de contacto: ${formatWhatsappDisplay(params.clientWhatsapp)}`,
    `• ${isCombo ? 'Combo de servicios' : 'Servicio'}: ${serviceLabels}`,
    `• Distrito: ${params.district}`,
    `• Fecha tentativa: ${params.serviceDate}`,
    `• Duración estimada: ${params.durationHours} hora(s)`,
    `• Detalles: ${params.details}`,
    '',
    'Quedo atento(a) para confirmar disponibilidad y detalles.',
  ];

  return `https://wa.me/${normalizedTarget}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function buildSupportWhatsAppUrl(topic?: string): string {
  const normalized = normalizePeruvianWhatsapp(SUPPORT_WHATSAPP) || '51999999999';
  const text = topic
    ? `Hola soporte Hogaria, necesito ayuda con: ${topic}`
    : 'Hola soporte Hogaria, tengo una consulta sobre la plataforma.';
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}

function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * HU-11: Genera CSV con UTF-8 BOM (\uFEFF) para apertura directa en Excel
 * conservando tildes, ñ y caracteres especiales.
 */
export function buildRequestsCsv(requests: ServiceRequestRecord[]): string {
  const headers = [
    'ID Solicitud',
    'Fecha Registro',
    'Cliente',
    'WhatsApp Cliente',
    'Tipo',
    'Servicios',
    'Trabajador Elegido',
    'Distrito',
    'Fecha Servicio',
    'Duración (Horas)',
    'Detalles',
    'Estado',
  ];

  const rows = requests.map((req) => {
    const serviceNames = (req.services || [])
      .map((s) => CATEGORY_MAP[s]?.label || s)
      .join(' + ');

    return [
      req.id,
      new Date(req.created_at).toLocaleString('es-PE'),
      req.client_name,
      req.client_whatsapp,
      req.is_combo ? 'Combo' : 'Individual',
      serviceNames,
      req.worker_name || 'Sin especificar / Combo',
      req.district,
      req.service_date,
      req.duration_hours,
      req.details,
      req.status,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return `\uFEFF${headers.map(escapeCsvCell).join(',')}\r\n${rows.join('\r\n')}`;
}
