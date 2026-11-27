import { ComponentProps } from 'react';
import { Ionicons } from '@expo/vector-icons';

export type IoniconName = ComponentProps<typeof Ionicons>['name'];

export type ServiceCategoryId = 'limpieza' | 'nineras' | 'mascotas' | 'cocina' | 'eventos';

export interface ServiceCategoryInfo {
  id: ServiceCategoryId;
  label: string;
  emoji: string;
  icon: IoniconName;
  shortDesc: string;
  accentBg: string;
  accentText: string;
}

export const SERVICE_CATEGORIES: ServiceCategoryInfo[] = [
  {
    id: 'limpieza',
    label: 'Limpieza',
    emoji: '✨',
    icon: 'sparkles-outline',
    shortDesc: 'Hogar, departamentos, limpieza profunda y planchado',
    accentBg: '#F0EDFF',
    accentText: '#6C5CE7',
  },
  {
    id: 'nineras',
    label: 'Niñeras',
    emoji: '🧸',
    icon: 'happy-outline',
    shortDesc: 'Cuidado infantil por horas, tareas y apoyo familiar',
    accentBg: '#F0EDFF',
    accentText: '#6C5CE7',
  },
  {
    id: 'mascotas',
    label: 'Mascotas',
    emoji: '🐾',
    icon: 'paw-outline',
    shortDesc: 'Paseos, baño en casa y cuidado a domicilio',
    accentBg: '#F0EDFF',
    accentText: '#6C5CE7',
  },
  {
    id: 'cocina',
    label: 'Cocina',
    emoji: '🍳',
    icon: 'restaurant-outline',
    shortDesc: 'Menú semanal, comida casera y organización de cocina',
    accentBg: '#F0EDFF',
    accentText: '#6C5CE7',
  },
  {
    id: 'eventos',
    label: 'Eventos',
    emoji: '🎉',
    icon: 'calendar-outline',
    shortDesc: 'Apoyo en reuniones, atención de invitados y orden',
    accentBg: '#F0EDFF',
    accentText: '#6C5CE7',
  },
];

export const CATEGORY_MAP: Record<ServiceCategoryId, ServiceCategoryInfo> =
  SERVICE_CATEGORIES.reduce((acc, item) => {
    acc[item.id] = item;
    return acc;
  }, {} as Record<ServiceCategoryId, ServiceCategoryInfo>);

export const LIMA_DISTRICTS: string[] = [
  'Barranco',
  'Breña',
  'Chorrillos',
  'Jesús María',
  'La Molina',
  'La Victoria',
  'Lince',
  'Los Olivos',
  'Magdalena del Mar',
  'Miraflores',
  'Pueblo Libre',
  'San Borja',
  'San Isidro',
  'San Juan de Lurigancho',
  'San Juan de Miraflores',
  'San Miguel',
  'Surco',
  'Surquillo',
];

export const SUPPORT_WHATSAPP =
  process.env.EXPO_PUBLIC_SUPPORT_WHATSAPP || '51999999999';
