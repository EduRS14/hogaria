import { AppHeader } from '@/components/AppHeader';
import { CATEGORY_MAP } from '@/constants/catalog';
import { buildSupportWhatsAppUrl } from '@/lib/validators';
import { fetchWorkerById } from '@/services/hogariaApi';
import { CardThemeBg, Colors, Radii, Shadows } from '@/theme';
import { Worker } from '@/types/models';
import { Link, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

export default function WorkerDetailScreen() {
  const { width } = useWindowDimensions();
  const isMobile = width < 560;
  const { id } = useLocalSearchParams<{ id: string }>();
  const [worker, setWorker] = useState<Worker | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    async function load() {
      if (!id) return;
      setLoading(true);
      try {
        const data = await fetchWorkerById(id);
        if (mounted) setWorker(data);
      } catch (err) {
        if (mounted) setError(err instanceof Error ? err.message : 'Error cargando perfil.');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, [id]);

  const catInfo = worker ? CATEGORY_MAP[worker.category] : null;

  return (
    <View style={styles.screen}>
      <AppHeader />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.container}>
          <Link href="/" asChild>
            <Pressable style={styles.backBtn}>
              <Text style={styles.backBtnText}>← Volver a perfiles</Text>
            </Pressable>
          </Link>

          {loading ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="large" color={Colors.primary} />
            </View>
          ) : error || !worker ? (
            <View style={styles.card}>
              <Text style={styles.errorTitle}>Perfil no encontrado</Text>
              <Text style={styles.errorText}>
                {error || 'Este perfil no existe o todavía no ha sido aprobado.'}
              </Text>
            </View>
          ) : (
            <View style={styles.card}>
              <View style={styles.topRow}>
                <View style={[styles.catBadge, { backgroundColor: catInfo?.accentBg || Colors.soft }]}>
                  <Text style={[styles.catBadgeText, { color: catInfo?.accentText || Colors.primary }]}>
                    {catInfo?.emoji} {catInfo?.label}
                  </Text>
                </View>
                <Text style={styles.code}>{worker.code}</Text>
              </View>

              <View style={[styles.heroRow, isMobile && styles.heroRowMobile]}>
                <View
                  style={[
                    styles.avatarBox,
                    { backgroundColor: CardThemeBg[worker.card_theme] || CardThemeBg.warm },
                  ]}
                >
                  <Text style={styles.avatarEmoji}>{worker.avatar_emoji || '👤'}</Text>
                </View>

                <View style={isMobile ? { width: '100%' } : { flex: 1, minWidth: 0 }}>
                  <Text style={styles.name}>{worker.full_name}</Text>
                  <Text style={styles.role}>{worker.role_title}</Text>

                  {/* HU-12: Mostrar estado real de verificación sin falsas promesas */}
                  {worker.is_verified ? (
                    <View style={styles.verifiedPill}>
                      <Text style={styles.verifiedPillText}>
                        ✓ {worker.verification_note || 'Identidad verificada por Hogaria'}
                      </Text>
                    </View>
                  ) : (
                    <View style={styles.pendingVerifyPill}>
                      <Text style={styles.pendingVerifyText}>
                        ℹ Identidad aún no verificada presencialmente
                      </Text>
                    </View>
                  )}
                </View>
              </View>

              {/* HU-05 & HU-06: Datos reales sin inventar */}
              <View style={styles.statsGrid}>
                <View style={styles.statBox}>
                  <Text style={styles.statLabel}>DISTRITO</Text>
                  <Text style={styles.statValue}>{worker.district}</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={styles.statLabel}>EXPERIENCIA</Text>
                  <Text style={styles.statValue}>
                    {worker.experience_years !== null
                      ? `${worker.experience_years} ${worker.experience_years === 1 ? 'año' : 'años'}`
                      : 'No especificada'}
                  </Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={styles.statLabel}>TARIFA REFERENCIAL</Text>
                  <Text style={styles.statValue}>
                    {worker.hourly_rate !== null
                      ? `S/ ${Number(worker.hourly_rate).toFixed(0)} por hora`
                      : 'Por confirmar'}
                  </Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={styles.statLabel}>CALIFICACIÓN</Text>
                  <Text style={styles.statValue}>
                    {worker.rating !== null
                      ? `${Number(worker.rating).toFixed(1)} ★ (${worker.completed_services} servicios)`
                      : 'Sin calificaciones aún'}
                  </Text>
                </View>
              </View>

              {/* HU-05: Disponibilidad con aviso explícito */}
              <View style={styles.availabilityBox}>
                <Text style={styles.blockTitle}>📅 Disponibilidad registrada</Text>
                <Text style={styles.availabilityValue}>
                  {worker.availability || 'Por confirmar directamente con el trabajador'}
                </Text>
                <Text style={styles.availabilityDisclaimer}>
                  Nota: La disponibilidad mostrada es referencial y no equivale a una reserva confirmada hasta coordinar por WhatsApp.
                </Text>
              </View>

              {worker.bio ? (
                <View style={styles.block}>
                  <Text style={styles.blockTitle}>Sobre su trabajo</Text>
                  <Text style={styles.bioText}>{worker.bio}</Text>
                </View>
              ) : null}

              <View style={styles.block}>
                <Text style={styles.blockTitle}>Especialidades</Text>
                {worker.specialties && worker.specialties.length > 0 ? (
                  <View style={styles.tagsRow}>
                    {worker.specialties.map((s) => (
                      <View key={s} style={styles.tag}>
                        <Text style={styles.tagText}>{s}</Text>
                      </View>
                    ))}
                  </View>
                ) : (
                  <Text style={styles.mutedText}>No registradas todavía.</Text>
                )}
              </View>

              <View style={styles.ctaRow}>
                <Link href={{ pathname: '/request', params: { workerId: worker.id } }} asChild>
                  <Pressable style={styles.primaryBtn}>
                    <Text style={styles.primaryBtnText}>
                      Solicitar servicio con {worker.full_name.split(' ')[0]}
                    </Text>
                  </Pressable>
                </Link>

                <Pressable
                  style={styles.supportBtn}
                  onPress={() =>
                    Linking.openURL(
                      buildSupportWhatsAppUrl(`Consulta sobre el perfil ${worker.code} (${worker.full_name})`)
                    )
                  }
                >
                  <Text style={styles.supportBtnText}>🛡️ Soporte Hogaria</Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  scrollContent: {
    paddingBottom: 48,
  },
  container: {
    width: '100%',
    maxWidth: 820,
    alignSelf: 'center',
    paddingHorizontal: 18,
    paddingTop: 20,
  },
  backBtn: {
    alignSelf: 'flex-start',
    marginBottom: 14,
    paddingVertical: 6,
  },
  backBtnText: {
    color: Colors.primary,
    fontWeight: '800',
    fontSize: 14,
  },
  centerBox: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    borderWidth: 2,
    borderColor: Colors.linePurple,
    padding: 24,
    ...Shadows.album,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.ink,
    marginBottom: 6,
  },
  errorText: {
    color: Colors.muted,
    fontSize: 14,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  catBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.pill,
  },
  catBadgeText: {
    fontWeight: '800',
    fontSize: 13,
  },
  code: {
    fontWeight: '800',
    color: '#7C8AA0',
    fontSize: 13,
  },
  heroRow: {
    flexDirection: 'row',
    gap: 16,
    alignItems: 'center',
    marginBottom: 22,
  },
  heroRowMobile: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  avatarBox: {
    width: 96,
    height: 96,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#EEF1F5',
  },
  avatarEmoji: {
    fontSize: 46,
  },
  name: {
    fontSize: 26,
    fontWeight: '900',
    color: Colors.ink,
    marginBottom: 4,
  },
  role: {
    fontSize: 15,
    color: Colors.muted,
    marginBottom: 10,
  },
  verifiedPill: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.secondarySoft,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.pill,
  },
  verifiedPillText: {
    color: Colors.secondaryDark,
    fontWeight: '800',
    fontSize: 12,
  },
  pendingVerifyPill: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.line,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.pill,
  },
  pendingVerifyText: {
    color: Colors.muted,
    fontWeight: '700',
    fontSize: 12,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 18,
  },
  statBox: {
    flexGrow: 1,
    minWidth: 160,
    backgroundColor: Colors.soft2,
    borderWidth: 1,
    borderColor: '#E6EEF8',
    borderRadius: 16,
    padding: 12,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#718198',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.ink,
  },
  availabilityBox: {
    backgroundColor: Colors.soft,
    borderRadius: 18,
    padding: 16,
    marginBottom: 18,
  },
  blockTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.ink,
    marginBottom: 6,
  },
  availabilityValue: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.primaryDark,
    marginBottom: 6,
  },
  availabilityDisclaimer: {
    fontSize: 12,
    color: Colors.muted,
    lineHeight: 17,
  },
  block: {
    marginBottom: 18,
  },
  bioText: {
    fontSize: 14.5,
    color: Colors.inkSoft,
    lineHeight: 22,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tag: {
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.line,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.pill,
  },
  tagText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.inkSoft,
  },
  mutedText: {
    color: Colors.muted,
    fontSize: 13.5,
  },
  ctaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 8,
  },
  primaryBtn: {
    flexGrow: 1,
    backgroundColor: Colors.primary,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 14,
    alignItems: 'center',
    ...Shadows.primary,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 15,
  },
  supportBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.line,
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 14,
    alignItems: 'center',
  },
  supportBtnText: {
    color: Colors.ink,
    fontWeight: '700',
    fontSize: 14,
  },
});
