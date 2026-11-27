import { ServiceCategoryId } from '@/constants/catalog';

export type WorkerStatus = 'pending' | 'approved' | 'rejected';
export type RequestStatus = 'pendiente' | 'en_coordinacion' | 'completada' | 'cancelada';

export interface Worker {
  id: string;
  code: string;
  full_name: string;
  role_title: string;
  category: ServiceCategoryId;
  district: string;
  experience_years: number | null;
  hourly_rate: number | null;
  availability: string | null;
  rating: number | null;
  completed_services: number;
  specialties: string[];
  bio: string | null;
  avatar_emoji: string;
  card_theme: 'warm' | 'mint' | 'lavender';
  work_whatsapp: string;
  is_verified: boolean;
  verification_note: string | null;
  status: WorkerStatus;
  created_at: string;
}

export interface ClientLead {
  id: string;
  full_name: string;
  whatsapp: string;
  created_at: string;
}

export interface ServiceRequestRecord {
  id: string;
  client_id: string | null;
  client_name: string;
  client_whatsapp: string;
  services: ServiceCategoryId[];
  is_combo: boolean;
  worker_id: string | null;
  worker_name: string | null;
  district: string;
  service_date: string;
  duration_hours: number;
  details: string;
  status: RequestStatus;
  created_at: string;
}

export interface ClientRegistrationInput {
  full_name: string;
  whatsapp: string;
}

export interface WorkerApplicationInput {
  full_name: string;
  role_title: string;
  category: ServiceCategoryId;
  district: string;
  experience_years: number | null;
  hourly_rate: number | null;
  availability: string | null;
  specialties: string[];
  bio: string | null;
  avatar_emoji: string;
  work_whatsapp: string;
  document_ref?: string;
}

export interface ServiceRequestInput {
  client_name: string;
  client_whatsapp: string;
  services: ServiceCategoryId[];
  worker_id?: string | null;
  worker_name?: string | null;
  district: string;
  service_date: string;
  duration_hours: number;
  details: string;
}
