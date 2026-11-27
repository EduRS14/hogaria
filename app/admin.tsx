import { AppHeader } from '@/components/AppHeader';
import { CATEGORY_MAP } from '@/constants/catalog';
import { useAuth } from '@/context/AuthContext';
import {
  buildRequestsCsv,
  formatWhatsappDisplay,
  getTodayIsoDate,
} from '@/lib/validators';
import {
  fetchAdminDashboardData,
  updateRequestStatus,
  updateWorkerAdmin,
} from '@/services/hogariaApi';
import { Colors, Radii, Shadows } from '@/theme';
import {
  ClientLead,
  RequestStatus,
  ServiceRequestRecord,
  Worker,
} from '@/types/models';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import { Link } from 'expo-router';
import * as Sharing from 'expo-sharing';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

type AdminTab = 'clients' | 'requests' | 'workers';

export default function AdminScreen() {
  const { user, isAdmin, loading: checkingAuth, signOut } = useAuth();
  const adminEmail = user?.email || null;

  // Dashboard state
  const [tab, setTab] = useState<AdminTab>('clients');
  const [search, setSearch] = useState('');
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [exportMessage, setExportMessage] = useState<string | null>(null);

  const [clients, setClients] = useState<ClientLead[]>([]);
  const [requests, setRequests] = useState<ServiceRequestRecord[]>([]);
  const [workers, setWorkers] = useState<Worker[]>([]);

  const loadDashboard = useCallback(async () => {
    setLoadingData(true);
    setDataError(null);
    try {
      const data = await fetchAdminDashboardData();
      setClients(data.clients);
      setRequests(data.requests);
      setWorkers(data.workers);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Error cargando datos.');
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (!checkingAuth && isAdmin) {
      loadDashboard();
    }
  }, [checkingAuth, isAdmin, loadDashboard]);

  const handleLogout = async () => {
    await signOut();
    setClients([]);
    setRequests([]);
    setWorkers([]);
  };

  // HU-11: Exportar solicitudes a CSV (compatible con Excel y caracteres especiales)
  const handleExportCsv = async () => {
    setExportMessage(null);
    try {
      const csv = buildRequestsCsv(requests);
      const filename = `hogaria_solicitudes_${getTodayIsoDate()}.csv`;

      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        setExportMessage(`Archivo ${filename} descargado (${requests.length} registros).`);
      } else {
        const dir = (FileSystem as unknown as { cacheDirectory?: string | null }).cacheDirectory || '';
        const fileUri = `${dir}${filename}`;
        await FileSystem.writeAsStringAsync(fileUri, csv);
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(fileUri, {
            mimeType: 'text/csv',
            dialogTitle: 'Exportar solicitudes Hogaria (CSV)',
          });
        }
        setExportMessage(`Archivo ${filename} generado.`);
      }
    } catch (err) {
      setExportMessage(
        err instanceof Error ? `Error al exportar: ${err.message}` : 'Error al exportar CSV.'
      );
    }
  };

  const handleWorkerAction = async (
    worker: Worker,
    patch: Partial<Pick<Worker, 'status' | 'is_verified' | 'verification_note'>>
  ) => {
    try {
      await updateWorkerAdmin(worker.id, patch);
      await loadDashboard();
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'No se pudo actualizar el trabajador.');
    }
  };

  const handleRequestStatus = async (reqId: string, status: RequestStatus) => {
    try {
      await updateRequestStatus(reqId, status);
      await loadDashboard();
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'No se pudo actualizar la solicitud.');
    }
  };

  const q = search.trim().toLowerCase();

  const filteredClients = useMemo(
    () =>
      clients.filter(
        (c) =>
          !q ||
          c.full_name.toLowerCase().includes(q) ||
          c.whatsapp.toLowerCase().includes(q)
      ),
    [clients, q]
  );

  const filteredRequests = useMemo(
    () =>
      requests.filter(
        (r) =>
          !q ||
          r.client_name.toLowerCase().includes(q) ||
          r.district.toLowerCase().includes(q) ||
          (r.worker_name || '').toLowerCase().includes(q) ||
          r.details.toLowerCase().includes(q)
      ),
    [requests, q]
  );

  const filteredWorkers = useMemo(
    () =>
      workers.filter(
        (w) =>
          !q ||
          w.full_name.toLowerCase().includes(q) ||
          w.district.toLowerCase().includes(q) ||
          w.category.toLowerCase().includes(q)
      ),
    [workers, q]
  );

  const pendingWorkersCount = workers.filter((w) => w.status === 'pending').length;

  return (
    <View style={styles.screen}>
      <AppHeader />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.container}>
          {checkingAuth ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="large" color={Colors.primary} />
            </View>
          ) : !isAdmin ? (
            <View style={styles.loginCard}>
              <View style={styles.eyebrow}>
                <Ionicons name="lock-closed-outline" size={14} color={Colors.primary} />
                <Text style={styles.eyebrowText}>Acceso restringido</Text>
              </View>
              <Text style={styles.title}>Panel administrativo de Hogaria</Text>
              <Text style={styles.subtitle}>
                {user
                  ? 'Tu cuenta actual no tiene permisos de administrador. Inicia sesión con una cuenta registrada en public.admins.'
                  : 'Inicia sesión con tu cuenta autorizada de administrador para gestionar clientes, solicitudes y trabajadores.'}
              </Text>

              <Link href={{ pathname: '/auth', params: { mode: 'login', redirect: '/admin' } }} asChild>
                <Pressable style={styles.primaryBtn}>
                  <Text style={styles.primaryBtnText}>Ir a iniciar sesión</Text>
                </Pressable>
              </Link>
            </View>
          ) : (
            <View style={styles.dashboard}>
              {/* Header del panel */}
              <View style={styles.dashHeader}>
                <View>
                  <Text style={styles.title}>Panel administrativo</Text>
                  <Text style={styles.subtitle}>Sesión: {adminEmail}</Text>
                </View>
                <View style={styles.dashHeaderActions}>
                  <Pressable style={styles.exportBtn} onPress={handleExportCsv}>
                    <Text style={styles.exportBtnText}>📥 Exportar solicitudes CSV</Text>
                  </Pressable>
                  <Pressable style={styles.ghostBtn} onPress={loadDashboard}>
                    <Text style={styles.ghostBtnText}>↻ Actualizar</Text>
                  </Pressable>
                  <Pressable style={styles.logoutBtn} onPress={handleLogout}>
                    <Text style={styles.logoutBtnText}>Salir</Text>
                  </Pressable>
                </View>
              </View>

              {exportMessage ? (
                <View style={styles.infoBanner}>
                  <Text style={styles.infoBannerText}>✅ {exportMessage}</Text>
                </View>
              ) : null}

              {dataError ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>⚠️ {dataError}</Text>
                </View>
              ) : null}

              {/* KPIs */}
              <View style={styles.kpiGrid}>
                <View style={styles.kpiCard}>
                  <Text style={styles.kpiLabel}>CLIENTES POTENCIALES</Text>
                  <Text style={styles.kpiValue}>{clients.length}</Text>
                </View>
                <View style={styles.kpiCard}>
                  <Text style={styles.kpiLabel}>SOLICITUDES</Text>
                  <Text style={styles.kpiValue}>{requests.length}</Text>
                </View>
                <View style={styles.kpiCard}>
                  <Text style={styles.kpiLabel}>COMBOS</Text>
                  <Text style={styles.kpiValue}>{requests.filter((r) => r.is_combo).length}</Text>
                </View>
                <View style={styles.kpiCard}>
                  <Text style={styles.kpiLabel}>POSTULANTES PENDIENTES</Text>
                  <Text style={[styles.kpiValue, pendingWorkersCount > 0 && { color: Colors.primary }]}>
                    {pendingWorkersCount}
                  </Text>
                </View>
              </View>

              {/* Tabs y buscador */}
              <View style={styles.controlsRow}>
                <View style={styles.tabsRow}>
                  <Pressable
                    style={[styles.tabPill, tab === 'clients' && styles.tabPillActive]}
                    onPress={() => setTab('clients')}
                  >
                    <Text style={[styles.tabText, tab === 'clients' && styles.tabTextActive]}>
                      Clientes ({clients.length})
                    </Text>
                  </Pressable>
                  <Pressable
                    style={[styles.tabPill, tab === 'requests' && styles.tabPillActive]}
                    onPress={() => setTab('requests')}
                  >
                    <Text style={[styles.tabText, tab === 'requests' && styles.tabTextActive]}>
                      Solicitudes ({requests.length})
                    </Text>
                  </Pressable>
                  <Pressable
                    style={[styles.tabPill, tab === 'workers' && styles.tabPillActive]}
                    onPress={() => setTab('workers')}
                  >
                    <Text style={[styles.tabText, tab === 'workers' && styles.tabTextActive]}>
                      Trabajadores ({workers.length})
                    </Text>
                  </Pressable>
                </View>

                <TextInput
                  value={search}
                  onChangeText={setSearch}
                  placeholder="Buscar por nombre, distrito o detalle..."
                  placeholderTextColor={Colors.mutedLight}
                  style={styles.searchInput}
                />
              </View>

              {loadingData ? (
                <View style={styles.centerBox}>
                  <ActivityIndicator size="large" color={Colors.primary} />
                </View>
              ) : tab === 'clients' ? (
                <View style={styles.list}>
                  {filteredClients.length === 0 ? (
                    <Text style={styles.emptyText}>No hay clientes registrados todavía.</Text>
                  ) : (
                    filteredClients.map((client) => (
                      <View key={client.id} style={styles.itemCard}>
                        <View style={styles.itemHeader}>
                          <View>
                            <Text style={styles.itemTitle}>{client.full_name}</Text>
                            <Text style={styles.itemMeta}>
                              WhatsApp: {formatWhatsappDisplay(client.whatsapp)} · Registrado:{' '}
                              {new Date(client.created_at).toLocaleString('es-PE')}
                            </Text>
                          </View>
                          <Pressable
                            style={styles.waSmallBtn}
                            onPress={() =>
                              Linking.openURL(
                                `https://wa.me/${client.whatsapp}?text=${encodeURIComponent(
                                  `Hola ${client.full_name}, te escribimos de Hogaria para ayudarte con tu servicio.`
                                )}`
                              )
                            }
                          >
                            <Text style={styles.waSmallBtnText}>💬 WhatsApp</Text>
                          </Pressable>
                        </View>
                      </View>
                    ))
                  )}
                </View>
              ) : tab === 'requests' ? (
                <View style={styles.list}>
                  {filteredRequests.length === 0 ? (
                    <Text style={styles.emptyText}>No hay solicitudes registradas todavía.</Text>
                  ) : (
                    filteredRequests.map((req) => (
                      <View key={req.id} style={styles.itemCard}>
                        <View style={styles.itemHeader}>
                          <View style={{ flex: 1 }}>
                            <View style={styles.badgeRow}>
                              <Text style={styles.itemTitle}>{req.client_name}</Text>
                              {req.is_combo ? (
                                <View style={styles.comboBadge}>
                                  <Text style={styles.comboBadgeText}>COMBO</Text>
                                </View>
                              ) : null}
                              <View style={styles.statusBadge}>
                                <Text style={styles.statusBadgeText}>{req.status}</Text>
                              </View>
                            </View>
                            <Text style={styles.itemMeta}>
                              {formatWhatsappDisplay(req.client_whatsapp)} · {req.district} · Fecha:{' '}
                              {req.service_date} ({req.duration_hours}h)
                            </Text>
                            <Text style={styles.itemBody}>
                              Servicios:{' '}
                              {(req.services || [])
                                .map((s) => CATEGORY_MAP[s]?.label || s)
                                .join(' + ')}
                              {req.worker_name ? ` · Trabajador: ${req.worker_name}` : ''}
                            </Text>
                            <Text style={styles.itemDetails}>“{req.details}”</Text>
                          </View>
                        </View>

                        <View style={styles.actionRow}>
                          {(['pendiente', 'en_coordinacion', 'completada', 'cancelada'] as RequestStatus[]).map(
                            (st) => (
                              <Pressable
                                key={st}
                                style={[
                                  styles.miniAction,
                                  req.status === st && styles.miniActionActive,
                                ]}
                                onPress={() => handleRequestStatus(req.id, st)}
                              >
                                <Text
                                  style={[
                                    styles.miniActionText,
                                    req.status === st && styles.miniActionTextActive,
                                  ]}
                                >
                                  {st}
                                </Text>
                              </Pressable>
                            )
                          )}
                        </View>
                      </View>
                    ))
                  )}
                </View>
              ) : (
                <View style={styles.list}>
                  {filteredWorkers.length === 0 ? (
                    <Text style={styles.emptyText}>No hay trabajadores registrados.</Text>
                  ) : (
                    filteredWorkers.map((w) => (
                      <View key={w.id} style={styles.itemCard}>
                        <View style={styles.itemHeader}>
                          <View style={{ flex: 1 }}>
                            <View style={styles.badgeRow}>
                              <Text style={styles.itemTitle}>
                                {w.avatar_emoji} {w.full_name} ({w.code})
                              </Text>
                              <View
                                style={[
                                  styles.statusBadge,
                                  w.status === 'approved' && { backgroundColor: Colors.successSoft },
                                  w.status === 'pending' && { backgroundColor: Colors.warningSoft },
                                  w.status === 'rejected' && { backgroundColor: Colors.dangerSoft },
                                ]}
                              >
                                <Text style={styles.statusBadgeText}>{w.status}</Text>
                              </View>
                              {w.is_verified ? (
                                <View style={styles.verifiedTag}>
                                  <Text style={styles.verifiedTagText}>✓ Verificado</Text>
                                </View>
                              ) : null}
                            </View>
                            <Text style={styles.itemMeta}>
                              {CATEGORY_MAP[w.category]?.label} · {w.district} ·{' '}
                              {formatWhatsappDisplay(w.work_whatsapp)}
                            </Text>
                            <Text style={styles.itemBody}>{w.role_title}</Text>
                          </View>
                        </View>

                        <View style={styles.actionRow}>
                          {w.status !== 'approved' ? (
                            <Pressable
                              style={[styles.miniAction, styles.approveBtn]}
                              onPress={() => handleWorkerAction(w, { status: 'approved' })}
                            >
                              <Text style={styles.approveBtnText}>✓ Aprobar publicación</Text>
                            </Pressable>
                          ) : (
                            <Pressable
                              style={styles.miniAction}
                              onPress={() => handleWorkerAction(w, { status: 'pending' })}
                            >
                              <Text style={styles.miniActionText}>Pasar a pendiente</Text>
                            </Pressable>
                          )}

                          <Pressable
                            style={[
                              styles.miniAction,
                              w.is_verified && styles.miniActionActive,
                            ]}
                            onPress={() =>
                              handleWorkerAction(w, {
                                is_verified: !w.is_verified,
                                verification_note: !w.is_verified
                                  ? 'Identidad validada por Hogaria'
                                  : null,
                              })
                            }
                          >
                            <Text
                              style={[
                                styles.miniActionText,
                                w.is_verified && styles.miniActionTextActive,
                              ]}
                            >
                              {w.is_verified ? 'Quitar verificado' : '🛡️ Marcar verificado'}
                            </Text>
                          </Pressable>
                        </View>
                      </View>
                    ))
                  )}
                </View>
              )}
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
    maxWidth: 1080,
    alignSelf: 'center',
    paddingHorizontal: 18,
    paddingTop: 24,
  },
  centerBox: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  loginCard: {
    maxWidth: 460,
    width: '100%',
    alignSelf: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    borderWidth: 1,
    borderColor: Colors.line,
    padding: 26,
    gap: 14,
    ...Shadows.card,
  },
  eyebrow: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.soft,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.pill,
  },
  eyebrowText: {
    color: Colors.primary,
    fontWeight: '800',
    fontSize: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
    color: Colors.ink,
  },
  subtitle: {
    fontSize: 13.5,
    color: Colors.muted,
    lineHeight: 20,
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.ink,
  },
  input: {
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14.5,
    color: Colors.ink,
  },
  primaryBtn: {
    backgroundColor: Colors.primary,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    ...Shadows.primary,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 15,
  },
  errorBox: {
    backgroundColor: Colors.dangerSoft,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    borderRadius: 12,
    padding: 12,
  },
  errorText: {
    color: Colors.danger,
    fontWeight: '700',
    fontSize: 13,
  },
  infoBanner: {
    backgroundColor: Colors.secondarySoft,
    borderRadius: 12,
    padding: 12,
  },
  infoBannerText: {
    color: Colors.secondaryDark,
    fontWeight: '700',
    fontSize: 13,
  },
  dashboard: {
    gap: 18,
  },
  dashHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
  },
  dashHeaderActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  exportBtn: {
    backgroundColor: Colors.secondary,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  exportBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
  },
  ghostBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.line,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
  },
  ghostBtnText: {
    color: Colors.ink,
    fontWeight: '700',
    fontSize: 13,
  },
  logoutBtn: {
    backgroundColor: Colors.dangerSoft,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
  },
  logoutBtnText: {
    color: Colors.danger,
    fontWeight: '800',
    fontSize: 13,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  kpiCard: {
    flexBasis: '46%',
    flexGrow: 1,
    minWidth: 145,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.line,
    padding: 16,
    ...Shadows.card,
  },
  kpiLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.muted,
    marginBottom: 4,
  },
  kpiValue: {
    fontSize: 28,
    fontWeight: '900',
    color: Colors.ink,
  },
  controlsRow: {
    gap: 12,
  },
  tabsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tabPill: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radii.pill,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.line,
  },
  tabPillActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  tabText: {
    fontWeight: '700',
    fontSize: 13,
    color: Colors.inkSoft,
  },
  tabTextActive: {
    color: '#FFFFFF',
  },
  searchInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: Colors.ink,
  },
  list: {
    gap: 12,
  },
  emptyText: {
    color: Colors.muted,
    textAlign: 'center',
    paddingVertical: 32,
  },
  itemCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.line,
    padding: 16,
    gap: 10,
  },
  itemHeader: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 8,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 4,
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.ink,
  },
  itemMeta: {
    fontSize: 12.5,
    color: Colors.muted,
    marginBottom: 4,
  },
  itemBody: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.inkSoft,
  },
  itemDetails: {
    fontSize: 13,
    color: Colors.muted,
    fontStyle: 'italic',
    marginTop: 2,
  },
  comboBadge: {
    backgroundColor: Colors.soft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.pill,
  },
  comboBadgeText: {
    color: Colors.primary,
    fontSize: 10,
    fontWeight: '900',
  },
  statusBadge: {
    backgroundColor: Colors.bg,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.pill,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.ink,
  },
  verifiedTag: {
    backgroundColor: Colors.secondarySoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.pill,
  },
  verifiedTagText: {
    color: Colors.secondaryDark,
    fontSize: 11,
    fontWeight: '800',
  },
  waSmallBtn: {
    backgroundColor: '#25D366',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  waSmallBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 12,
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.line,
    paddingTop: 10,
  },
  miniAction: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.line,
  },
  miniActionActive: {
    backgroundColor: Colors.soft,
    borderColor: Colors.primary,
  },
  miniActionText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.inkSoft,
  },
  miniActionTextActive: {
    color: Colors.primary,
  },
  approveBtn: {
    backgroundColor: Colors.secondarySoft,
    borderColor: Colors.secondary,
  },
  approveBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.secondaryDark,
  },
});
