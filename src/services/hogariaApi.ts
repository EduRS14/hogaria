import { ServiceCategoryId } from '@/constants/catalog';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { generateUuid, normalizePeruvianWhatsapp } from '@/lib/validators';
import {
  ClientLead,
  ClientRegistrationInput,
  RequestStatus,
  ServiceRequestInput,
  ServiceRequestRecord,
  Worker,
  WorkerApplicationInput,
  WorkerStatus,
} from '@/types/models';

function ensureConfigured() {
  if (!isSupabaseConfigured) {
    throw new Error(
      'Falta configurar Supabase. Copia .env.example a .env con tu EXPO_PUBLIC_SUPABASE_URL y EXPO_PUBLIC_SUPABASE_ANON_KEY.'
    );
  }
}

export async function fetchApprovedWorkers(filters?: {
  category?: ServiceCategoryId | 'all';
  district?: string;
}): Promise<Worker[]> {
  ensureConfigured();

  let query = supabase
    .from('workers')
    .select('*')
    .eq('status', 'approved')
    .order('is_verified', { ascending: false })
    .order('created_at', { ascending: false });

  if (filters?.category && filters.category !== 'all') {
    query = query.eq('category', filters.category);
  }

  if (filters?.district && filters.district !== 'all') {
    query = query.eq('district', filters.district);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data || []) as Worker[];
}

export async function fetchWorkerById(id: string): Promise<Worker | null> {
  ensureConfigured();

  const { data, error } = await supabase
    .from('workers')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return (data as Worker) || null;
}

export async function registerClient(input: ClientRegistrationInput): Promise<{ id: string; whatsapp: string }> {
  ensureConfigured();

  const fullName = input.full_name.trim();
  const normalizedWhatsapp = normalizePeruvianWhatsapp(input.whatsapp);

  if (fullName.length < 2) {
    throw new Error('Ingresa tu nombre completo (mínimo 2 caracteres).');
  }
  if (!normalizedWhatsapp) {
    throw new Error('Ingresa un número de WhatsApp válido de Perú (9 dígitos, ej. 987654321).');
  }

  const id = generateUuid();
  const { error } = await supabase.from('clients').insert({
    id,
    full_name: fullName,
    whatsapp: normalizedWhatsapp,
  });

  if (error) throw new Error(error.message);
  return { id, whatsapp: normalizedWhatsapp };
}

export async function applyAsWorker(input: WorkerApplicationInput): Promise<{ id: string }> {
  ensureConfigured();

  const fullName = input.full_name.trim();
  const roleTitle = input.role_title.trim();
  const normalizedWhatsapp = normalizePeruvianWhatsapp(input.work_whatsapp);

  if (fullName.length < 2) {
    throw new Error('Ingresa tu nombre completo.');
  }
  if (roleTitle.length < 3) {
    throw new Error('Indica brevemente el servicio principal que ofreces.');
  }
  if (!normalizedWhatsapp) {
    throw new Error('Ingresa un número de WhatsApp válido de Perú (9 dígitos).');
  }

  const workerId = generateUuid();
  const themes: Array<'warm' | 'mint' | 'lavender'> = ['warm', 'mint', 'lavender'];
  const cardTheme = themes[Math.floor(Math.random() * themes.length)];

  const { error: workerError } = await supabase.from('workers').insert({
    id: workerId,
    full_name: fullName,
    role_title: roleTitle,
    category: input.category,
    district: input.district,
    experience_years: input.experience_years,
    hourly_rate: input.hourly_rate,
    availability: input.availability?.trim() || null,
    specialties: input.specialties,
    bio: input.bio?.trim() || null,
    avatar_emoji: input.avatar_emoji || '👩🏻',
    card_theme: cardTheme,
    work_whatsapp: normalizedWhatsapp,
    is_verified: false,
    status: 'pending',
    rating: null,
    completed_services: 0,
  });

  if (workerError) throw new Error(workerError.message);

  // HU-12: Documento de referencia opcional se guarda en tabla privada (nunca visible al público)
  if (input.document_ref?.trim()) {
    const { error: privateError } = await supabase.from('worker_private').insert({
      worker_id: workerId,
      document_ref: input.document_ref.trim(),
    });
    if (privateError) {
      // No bloqueamos el registro principal, pero informamos en consola
      console.warn('No se pudo guardar referencia privada:', privateError.message);
    }
  }

  return { id: workerId };
}

export async function createServiceRequest(input: ServiceRequestInput): Promise<{
  id: string;
  clientWhatsapp: string;
}> {
  ensureConfigured();

  const clientName = input.client_name.trim();
  const normalizedWhatsapp = normalizePeruvianWhatsapp(input.client_whatsapp);

  if (clientName.length < 2) {
    throw new Error('Ingresa tu nombre para registrar la solicitud.');
  }
  if (!normalizedWhatsapp) {
    throw new Error('Ingresa un número de WhatsApp válido de Perú (9 dígitos).');
  }
  if (!input.services || input.services.length === 0) {
    throw new Error('Selecciona al menos un servicio.');
  }
  if (!input.duration_hours || Number.isNaN(input.duration_hours) || input.duration_hours <= 0) {
    throw new Error('La duración debe ser un número positivo mayor a 0.');
  }
  if (!input.details.trim() || input.details.trim().length < 3) {
    throw new Error('Agrega algunos detalles sobre lo que necesitas.');
  }

  // También registramos al cliente potencial en `clients` (HU-01 + HU-10)
  const clientId = generateUuid();
  await supabase.from('clients').insert({
    id: clientId,
    full_name: clientName,
    whatsapp: normalizedWhatsapp,
  });

  const requestId = generateUuid();
  const { error } = await supabase.from('service_requests').insert({
    id: requestId,
    client_id: clientId,
    client_name: clientName,
    client_whatsapp: normalizedWhatsapp,
    services: input.services,
    is_combo: input.services.length >= 2,
    worker_id: input.worker_id || null,
    worker_name: input.worker_name || null,
    district: input.district,
    service_date: input.service_date,
    duration_hours: input.duration_hours,
    details: input.details.trim(),
    status: 'pendiente',
  });

  if (error) throw new Error(error.message);

  return { id: requestId, clientWhatsapp: normalizedWhatsapp };
}

// ============================================================================
// Panel Administrativo (HU-10, HU-11)
// ============================================================================

export async function signInAdmin(email: string, password: string): Promise<void> {
  ensureConfigured();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) throw new Error(error.message);

  if (!data.user) {
    throw new Error('No se pudo iniciar sesión.');
  }

  const { data: adminRow, error: adminErr } = await supabase
    .from('admins')
    .select('user_id')
    .eq('user_id', data.user.id)
    .maybeSingle();

  if (adminErr || !adminRow) {
    await supabase.auth.signOut();
    throw new Error(
      'Esta cuenta no tiene permisos de administrador. Agrégala en la tabla public.admins en Supabase.'
    );
  }
}

export async function signOutAdmin(): Promise<void> {
  await supabase.auth.signOut();
}

export async function checkAdminSession(): Promise<{ isAdmin: boolean; email: string | null }> {
  if (!isSupabaseConfigured) return { isAdmin: false, email: null };

  const { data } = await supabase.auth.getSession();
  const user = data.session?.user;
  if (!user) return { isAdmin: false, email: null };

  const { data: adminRow } = await supabase
    .from('admins')
    .select('user_id')
    .eq('user_id', user.id)
    .maybeSingle();

  return {
    isAdmin: Boolean(adminRow),
    email: user.email || null,
  };
}

export async function fetchAdminDashboardData(): Promise<{
  clients: ClientLead[];
  requests: ServiceRequestRecord[];
  workers: Worker[];
}> {
  ensureConfigured();

  const [clientsRes, requestsRes, workersRes] = await Promise.all([
    supabase.from('clients').select('*').order('created_at', { ascending: false }),
    supabase.from('service_requests').select('*').order('created_at', { ascending: false }),
    supabase.from('workers').select('*').order('created_at', { ascending: false }),
  ]);

  if (clientsRes.error) throw new Error(clientsRes.error.message);
  if (requestsRes.error) throw new Error(requestsRes.error.message);
  if (workersRes.error) throw new Error(workersRes.error.message);

  return {
    clients: (clientsRes.data || []) as ClientLead[],
    requests: (requestsRes.data || []) as ServiceRequestRecord[],
    workers: (workersRes.data || []) as Worker[],
  };
}

export async function updateWorkerAdmin(
  id: string,
  patch: Partial<Pick<Worker, 'status' | 'is_verified' | 'verification_note'>>
): Promise<void> {
  ensureConfigured();
  const { error } = await supabase.from('workers').update(patch).eq('id', id);
  if (error) throw new Error(error.message);
}

export async function updateRequestStatus(id: string, status: RequestStatus): Promise<void> {
  ensureConfigured();
  const { error } = await supabase.from('service_requests').update({ status }).eq('id', id);
  if (error) throw new Error(error.message);
}
