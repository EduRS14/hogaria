import { CATEGORY_MAP } from '@/constants/catalog';
import { CardThemeBg, Colors, Radii, Shadows } from '@/theme';
import { Worker } from '@/types/models';
import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

interface Props {
  worker: Worker;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
}

export function WorkerAlbumCard({ worker }: Props) {
  const categoryInfo = CATEGORY_MAP[worker.category];
  const photoBg = CardThemeBg[worker.card_theme] || CardThemeBg.warm;

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.catBadge}>
          <Ionicons
            name={categoryInfo?.icon || 'sparkles-outline'}
            size={13}
            color={Colors.primary}
          />
          <Text style={styles.catBadgeText}>{categoryInfo?.label || worker.category}</Text>
        </View>

        {/* HU-12: Solo mostrar insignia de verificado cuando existe verificación real */}
        {worker.is_verified ? (
          <View style={styles.verifiedBadge}>
            <Ionicons name="checkmark-circle" size={13} color="#FFFFFF" />
            <Text style={styles.verifiedBadgeText}>Verificado</Text>
          </View>
        ) : (
          <Text style={styles.albumCode}>{worker.code}</Text>
        )}
      </View>

      <View style={styles.profileHeader}>
        <View style={[styles.avatarCircle, { backgroundColor: photoBg }]}>
          <Text style={styles.avatarInitials}>{getInitials(worker.full_name)}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.name} numberOfLines={1}>
            {worker.full_name}
          </Text>
          <Text style={styles.role} numberOfLines={2}>
            {worker.role_title}
          </Text>
        </View>
      </View>

      {/* HU-05 & HU-06: Mostrar datos reales sin inventar valores faltantes */}
      <View style={styles.statsGrid}>
        <View style={styles.statBox}>
          <View style={styles.statHeader}>
            <Ionicons name="location-outline" size={12} color={Colors.muted} />
            <Text style={styles.statLabel}>ZONA</Text>
          </View>
          <Text style={styles.statValue} numberOfLines={1}>
            {worker.district}
          </Text>
        </View>

        <View style={styles.statBox}>
          <View style={styles.statHeader}>
            <Ionicons name="briefcase-outline" size={12} color={Colors.muted} />
            <Text style={styles.statLabel}>EXPERIENCIA</Text>
          </View>
          <Text style={styles.statValue} numberOfLines={1}>
            {worker.experience_years !== null
              ? `${worker.experience_years} ${worker.experience_years === 1 ? 'año' : 'años'}`
              : 'Por confirmar'}
          </Text>
        </View>

        <View style={styles.statBox}>
          <View style={styles.statHeader}>
            <Ionicons name="time-outline" size={12} color={Colors.muted} />
            <Text style={styles.statLabel}>DISPONIBILIDAD</Text>
          </View>
          <Text style={styles.statValue} numberOfLines={1}>
            {worker.availability || 'Por confirmar'}
          </Text>
        </View>

        <View style={styles.statBox}>
          <View style={styles.statHeader}>
            <Ionicons name="star-outline" size={12} color={Colors.muted} />
            <Text style={styles.statLabel}>PUNTAJE</Text>
          </View>
          <Text style={styles.statValue} numberOfLines={1}>
            {worker.rating !== null ? `${Number(worker.rating).toFixed(1)} / 5` : 'Sin calificar'}
          </Text>
        </View>
      </View>

      {worker.specialties && worker.specialties.length > 0 ? (
        <View style={styles.tagsRow}>
          {worker.specialties.slice(0, 3).map((tag) => (
            <View key={tag} style={styles.tag}>
              <Text style={styles.tagText}>{tag}</Text>
            </View>
          ))}
        </View>
      ) : (
        <Text style={styles.noTagsText}>Especialidades por confirmar</Text>
      )}

      <View style={styles.footer}>
        <View>
          <Text style={styles.priceLabel}>Tarifa referencial</Text>
          <Text style={styles.priceValue}>
            {worker.hourly_rate !== null
              ? `S/ ${Number(worker.hourly_rate).toFixed(0)} / h`
              : 'Por confirmar'}
          </Text>
        </View>

        <View style={styles.actions}>
          <Link href={{ pathname: '/worker/[id]', params: { id: worker.id } }} asChild>
            <Pressable style={styles.ghostBtn}>
              <Text style={styles.ghostBtnText}>Ver perfil</Text>
            </Pressable>
          </Link>
          <Link href={{ pathname: '/request', params: { workerId: worker.id } }} asChild>
            <Pressable style={styles.primaryBtn}>
              <Text style={styles.primaryBtnText}>Solicitar</Text>
            </Pressable>
          </Link>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderWidth: 1.5,
    borderColor: Colors.linePurple,
    borderRadius: 24,
    padding: 18,
    ...Shadows.card,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  catBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.soft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  catBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.darkBox,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  verifiedBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  albumCode: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.mutedLight,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  avatarCircle: {
    width: 54,
    height: 54,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#EEF1F5',
  },
  avatarInitials: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.ink,
  },
  name: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.ink,
    marginBottom: 2,
  },
  role: {
    fontSize: 13,
    color: Colors.muted,
    lineHeight: 18,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  statBox: {
    flexBasis: '47%',
    flexGrow: 1,
    backgroundColor: Colors.soft2,
    borderWidth: 1,
    borderColor: '#E6EEF8',
    borderRadius: 14,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  statHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 3,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#718198',
    letterSpacing: 0.3,
  },
  statValue: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.ink,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 14,
    minHeight: 28,
  },
  tag: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radii.pill,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.line,
  },
  tagText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#475467',
  },
  noTagsText: {
    fontSize: 12,
    color: Colors.mutedLight,
    marginBottom: 14,
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: '#EDF0F5',
    paddingTop: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  priceLabel: {
    fontSize: 11,
    color: '#7C8AA0',
    fontWeight: '600',
  },
  priceValue: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.ink,
  },
  actions: {
    flexDirection: 'row',
    gap: 6,
  },
  ghostBtn: {
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.line,
    backgroundColor: '#FFFFFF',
  },
  ghostBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.ink,
  },
  primaryBtn: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: Colors.primary,
  },
  primaryBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
