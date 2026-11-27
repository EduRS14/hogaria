import { AppHeader } from '@/components/AppHeader';
import { TrustModal } from '@/components/TrustModal';
import { WorkerAlbumCard } from '@/components/WorkerAlbumCard';
import {
  LIMA_DISTRICTS,
  SERVICE_CATEGORIES,
  ServiceCategoryId,
} from '@/constants/catalog';
import { useAuth } from '@/context/AuthContext';
import { isSupabaseConfigured } from '@/lib/supabase';
import { fetchApprovedWorkers } from '@/services/hogariaApi';
import { Colors, Radii, Shadows } from '@/theme';
import { Worker } from '@/types/models';
import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';

export default function HomeScreen() {
  const { width } = useWindowDimensions();
  const isWide = width >= 980;
  const isMedium = width >= 660 && width < 980;
  const isMobile = width < 660;

  const { user, fullName } = useAuth();
  const clientFirstName = user && fullName ? fullName.trim().split(' ')[0] : null;
  const [selectedCategory, setSelectedCategory] = useState<ServiceCategoryId | 'all'>('all');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAllDistricts, setShowAllDistricts] = useState(false);
  const [trustModalVisible, setTrustModalVisible] = useState(false);

  const [workers, setWorkers] = useState<Worker[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadWorkers = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await fetchApprovedWorkers({
        category: selectedCategory,
        district: selectedDistrict,
      });
      setWorkers(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar los perfiles.');
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, selectedDistrict]);

  useEffect(() => {
    loadWorkers();
  }, [loadWorkers]);

  const visibleWorkers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return workers;
    return workers.filter(
      (w) =>
        w.full_name.toLowerCase().includes(q) ||
        w.role_title.toLowerCase().includes(q) ||
        w.district.toLowerCase().includes(q) ||
        (w.specialties || []).some((s) => s.toLowerCase().includes(q))
    );
  }, [workers, searchQuery]);

  const displayedDistricts = showAllDistricts
    ? LIMA_DISTRICTS
    : LIMA_DISTRICTS.slice(0, 7);

  const hasActiveFilters =
    selectedCategory !== 'all' || selectedDistrict !== 'all' || searchQuery.trim().length > 0;

  const resetFilters = () => {
    setSelectedCategory('all');
    setSelectedDistrict('all');
    setSearchQuery('');
  };

  const cardWidthStyle = isWide
    ? { width: '31.9%' as const }
    : isMedium
      ? { width: '48.6%' as const }
      : { width: '100%' as const };

  return (
    <View style={styles.screen}>
      <AppHeader />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={[styles.container, isMobile && styles.containerMobile]}>
          {!isSupabaseConfigured && (
            <View style={styles.configBanner}>
              <Ionicons name="settings-outline" size={18} color="#92400E" />
              <Text style={styles.configBannerText}>
                Agrega EXPO_PUBLIC_SUPABASE_URL y EXPO_PUBLIC_SUPABASE_ANON_KEY en .env y ejecuta supabase/schema.sql.
              </Text>
            </View>
          )}

          {/* Fila superior de bienvenida + acciones rápidas */}
          <View style={[styles.topHeaderRow, isMobile && styles.topHeaderRowMobile]}>
            <View style={isMobile ? styles.greetingBlockMobile : styles.greetingBlockWide}>
              <Text style={styles.greetingSmall}>
                {clientFirstName ? `Hola, ${clientFirstName}` : 'Hola'}
              </Text>
              <Text style={[styles.greetingTitle, isMobile && styles.greetingTitleMobile]}>
                ¿Qué servicio necesitas hoy?
              </Text>
            </View>

            <View style={[styles.headerActions, isMobile && styles.headerActionsMobile]}>
              <Pressable
                style={[styles.subtleBtn, isMobile && styles.headerActionBtnMobile]}
                onPress={() => setTrustModalVisible(true)}
              >
                <Ionicons name="shield-checkmark-outline" size={15} color={Colors.primary} />
                <Text style={styles.subtleBtnText} numberOfLines={1}>
                  Confianza y soporte
                </Text>
              </Pressable>

              <Link href="/request?combo=1" asChild>
                <Pressable
                  style={StyleSheet.flatten([
                    styles.comboBtn,
                    isMobile && styles.headerActionBtnMobile,
                  ])}
                >
                  <Ionicons name="layers-outline" size={15} color="#FFFFFF" />
                  <Text style={styles.comboBtnText} numberOfLines={1}>
                    Armar combo
                  </Text>
                </Pressable>
              </Link>
            </View>
          </View>

          {/* Panel limpio de búsqueda y filtros */}
          <View style={styles.filterPanel}>
            <View style={styles.searchWrap}>
              <Ionicons name="search-outline" size={18} color={Colors.muted} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Buscar trabajador, especialidad o distrito..."
                placeholderTextColor={Colors.mutedLight}
                style={styles.searchInput}
              />
              {searchQuery.length > 0 ? (
                <Pressable onPress={() => setSearchQuery('')} style={styles.clearInputBtn}>
                  <Ionicons name="close-circle" size={18} color={Colors.mutedLight} />
                </Pressable>
              ) : null}
            </View>

            {/* HU-03: 5 Categorías con íconos monocromáticos */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoryRow}
            >
              <Pressable
                style={[
                  styles.categoryChip,
                  selectedCategory === 'all' && styles.categoryChipActive,
                ]}
                onPress={() => setSelectedCategory('all')}
              >
                <Ionicons
                  name="grid-outline"
                  size={15}
                  color={selectedCategory === 'all' ? '#FFFFFF' : Colors.muted}
                />
                <Text
                  style={[
                    styles.categoryChipText,
                    selectedCategory === 'all' && styles.categoryChipTextActive,
                  ]}
                >
                  Todos
                </Text>
              </Pressable>

              {SERVICE_CATEGORIES.map((cat) => {
                const active = selectedCategory === cat.id;
                return (
                  <Pressable
                    key={cat.id}
                    style={[styles.categoryChip, active && styles.categoryChipActive]}
                    onPress={() => setSelectedCategory(cat.id)}
                  >
                    <Ionicons
                      name={cat.icon}
                      size={15}
                      color={active ? '#FFFFFF' : Colors.muted}
                    />
                    <Text
                      style={[
                        styles.categoryChipText,
                        active && styles.categoryChipTextActive,
                      ]}
                    >
                      {cat.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* HU-04: Distritos de Lima */}
            <View style={[styles.districtBar, isMobile && styles.districtBarMobile]}>
              <View style={styles.districtLabelWrap}>
                <Ionicons name="location-outline" size={14} color={Colors.muted} />
                <Text style={styles.districtLabel}>Distrito</Text>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.districtScroll}
                contentContainerStyle={styles.districtRow}
              >
                <Pressable
                  style={[
                    styles.districtChip,
                    selectedDistrict === 'all' && styles.districtChipActive,
                  ]}
                  onPress={() => setSelectedDistrict('all')}
                >
                  <Text
                    style={[
                      styles.districtChipText,
                      selectedDistrict === 'all' && styles.districtChipTextActive,
                    ]}
                  >
                    Todos
                  </Text>
                </Pressable>

                {displayedDistricts.map((dist) => {
                  const active = selectedDistrict === dist;
                  return (
                    <Pressable
                      key={dist}
                      style={[styles.districtChip, active && styles.districtChipActive]}
                      onPress={() => setSelectedDistrict(dist)}
                    >
                      <Text
                        style={[
                          styles.districtChipText,
                          active && styles.districtChipTextActive,
                        ]}
                      >
                        {dist}
                      </Text>
                    </Pressable>
                  );
                })}

                <Pressable
                  style={styles.moreDistrictsBtn}
                  onPress={() => setShowAllDistricts((v) => !v)}
                >
                  <Text style={styles.moreDistrictsText}>
                    {showAllDistricts ? 'Ver menos' : '+ Más distritos'}
                  </Text>
                </Pressable>
              </ScrollView>
            </View>
          </View>

          {/* Cabecera de resultados */}
          <View style={styles.resultsBar}>
            <View>
              <Text style={styles.resultsTitle}>
                Trabajadores disponibles ({loading ? '...' : visibleWorkers.length})
              </Text>
              <Text style={styles.resultsSub}>
                La disponibilidad es referencial y se confirma al coordinar por WhatsApp.
              </Text>
            </View>

            {hasActiveFilters && (
              <Pressable style={styles.resetPill} onPress={resetFilters}>
                <Ionicons name="refresh-outline" size={14} color={Colors.primary} />
                <Text style={styles.resetPillText}>Limpiar filtros</Text>
              </Pressable>
            )}
          </View>

          {/* Grilla de tarjetas tipo álbum (HU-05, HU-06, HU-12) */}
          {loading ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="large" color={Colors.primary} />
              <Text style={styles.centerText}>Cargando perfiles...</Text>
            </View>
          ) : error ? (
            <View style={styles.emptyBox}>
              <View style={styles.emptyIconCircle}>
                <Ionicons name="alert-circle-outline" size={28} color={Colors.primary} />
              </View>
              <Text style={styles.emptyTitle}>No pudimos cargar los perfiles</Text>
              <Text style={styles.emptyDesc}>{error}</Text>
              <Pressable style={styles.primaryBtn} onPress={loadWorkers}>
                <Text style={styles.primaryBtnText}>Reintentar</Text>
              </Pressable>
            </View>
          ) : visibleWorkers.length === 0 ? (
            <View style={styles.emptyBox}>
              <View style={styles.emptyIconCircle}>
                <Ionicons name="search-outline" size={26} color={Colors.primary} />
              </View>
              <Text style={styles.emptyTitle}>Sin coincidencias con estos filtros</Text>
              <Text style={styles.emptyDesc}>
                No encontramos trabajadores para esa combinación. Cambia los filtros o envía una solicitud abierta.
              </Text>
              <View style={styles.emptyActions}>
                <Pressable style={styles.primaryBtn} onPress={resetFilters}>
                  <Text style={styles.primaryBtnText}>Ver todos</Text>
                </Pressable>
                <Link href="/request" asChild>
                  <Pressable style={styles.ghostBtn}>
                    <Text style={styles.ghostBtnText}>Solicitar igual</Text>
                  </Pressable>
                </Link>
              </View>
            </View>
          ) : (
            <View style={styles.albumGrid}>
              {visibleWorkers.map((worker) => (
                <View key={worker.id} style={cardWidthStyle}>
                  <WorkerAlbumCard worker={worker} />
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      <TrustModal visible={trustModalVisible} onClose={() => setTrustModalVisible(false)} />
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
    maxWidth: 1140,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  containerMobile: {
    paddingHorizontal: 14,
    paddingTop: 16,
  },
  configBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.warningSoft,
    borderWidth: 1,
    borderColor: '#FCD34D',
    borderRadius: Radii.md,
    padding: 14,
    marginBottom: 18,
  },
  configBannerText: {
    flex: 1,
    fontSize: 13,
    color: '#78350F',
  },
  topHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    gap: 16,
    marginBottom: 20,
  },
  topHeaderRowMobile: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 12,
    marginBottom: 16,
  },
  greetingBlockWide: {
    flex: 1,
    minWidth: 0,
  },
  greetingBlockMobile: {
    width: '100%',
  },
  greetingSmall: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.muted,
    marginBottom: 2,
  },
  greetingTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: Colors.ink,
    letterSpacing: -0.5,
  },
  greetingTitleMobile: {
    fontSize: 22,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerActionsMobile: {
    width: '100%',
    gap: 8,
  },
  headerActionBtnMobile: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  subtleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.line,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  subtleBtnText: {
    color: Colors.inkSoft,
    fontSize: 13,
    fontWeight: '700',
  },
  comboBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.darkBox,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 12,
  },
  comboBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  filterPanel: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Colors.line,
    padding: 18,
    marginBottom: 24,
    gap: 14,
    ...Shadows.card,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: 14,
    paddingHorizontal: 14,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 14.5,
    color: Colors.ink,
  },
  clearInputBtn: {
    padding: 4,
  },
  categoryRow: {
    gap: 8,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radii.pill,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.line,
  },
  categoryChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  categoryChipText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.inkSoft,
  },
  categoryChipTextActive: {
    color: '#FFFFFF',
  },
  districtBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 2,
  },
  districtBarMobile: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 8,
  },
  districtScroll: {
    width: '100%',
    flexGrow: 0,
  },
  districtLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  districtLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.muted,
  },
  districtRow: {
    gap: 7,
    alignItems: 'center',
  },
  districtChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.line,
  },
  districtChipActive: {
    backgroundColor: Colors.secondarySoft,
    borderColor: Colors.secondary,
  },
  districtChipText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: Colors.inkSoft,
  },
  districtChipTextActive: {
    color: Colors.secondaryDark,
    fontWeight: '700',
  },
  moreDistrictsBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  moreDistrictsText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.primary,
  },
  resultsBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    gap: 12,
    flexWrap: 'wrap',
    marginBottom: 16,
  },
  resultsTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: Colors.ink,
  },
  resultsSub: {
    fontSize: 12.5,
    color: Colors.muted,
    marginTop: 2,
  },
  resetPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.soft,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.pill,
  },
  resetPillText: {
    color: Colors.primary,
    fontWeight: '700',
    fontSize: 12.5,
  },
  albumGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 18,
  },
  centerBox: {
    paddingVertical: 56,
    alignItems: 'center',
    gap: 10,
  },
  centerText: {
    color: Colors.muted,
    fontWeight: '600',
  },
  emptyBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 36,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.line,
  },
  emptyIconCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: Colors.soft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.ink,
    marginBottom: 6,
    textAlign: 'center',
  },
  emptyDesc: {
    fontSize: 13.5,
    color: Colors.muted,
    textAlign: 'center',
    maxWidth: 440,
    marginBottom: 18,
    lineHeight: 20,
  },
  emptyActions: {
    flexDirection: 'row',
    gap: 10,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  primaryBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13.5,
  },
  ghostBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.line,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
  },
  ghostBtnText: {
    color: Colors.ink,
    fontWeight: '700',
    fontSize: 13.5,
  },
});
