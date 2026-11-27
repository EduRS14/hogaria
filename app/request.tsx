import { AppHeader } from '@/components/AppHeader';
import { DatePickerField, formatReadableDate } from '@/components/DatePickerField';
import {
  CATEGORY_MAP,
  LIMA_DISTRICTS,
  SERVICE_CATEGORIES,
  ServiceCategoryId,
} from '@/constants/catalog';
import { useAuth } from '@/context/AuthContext';
import { getLocalClientProfile, saveLocalClientProfile } from '@/lib/clientStorage';
import {
  buildRequestWhatsAppUrl,
  getTodayIsoDate,
  isValidIsoDate,
  normalizePeruvianWhatsapp,
} from '@/lib/validators';
import { createServiceRequest, fetchWorkerById } from '@/services/hogariaApi';
import { CardThemeBg, Colors, Radii, Shadows } from '@/theme';
import { Worker } from '@/types/models';
import { Ionicons } from '@expo/vector-icons';
import { Link, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';

const DURATION_OPTIONS: Array<{ value: number; label: string }> = [
  { value: 1, label: '1 hora' },
  { value: 2, label: '2 horas' },
  { value: 3, label: '3 horas' },
  { value: 4, label: '4 horas' },
  { value: 5, label: '5 horas' },
  { value: 6, label: '6 horas' },
  { value: 8, label: '8 horas (jornada completa)' },
  { value: 10, label: '10 horas' },
  { value: 12, label: '12 horas' },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
}

export default function RequestServiceScreen() {
  const { width } = useWindowDimensions();
  const isMobile = width < 620;
  const { workerId, combo } = useLocalSearchParams<{ workerId?: string; combo?: string }>();
  const { user, loading: authLoading, fullName: authName, whatsapp: authWhatsapp } = useAuth();
  const isComboInitial = combo === '1';

  const currentRedirect = workerId
    ? `/request?workerId=${workerId}`
    : combo === '1'
      ? '/request?combo=1'
      : '/request';

  const [worker, setWorker] = useState<Worker | null>(null);
  const [loadingWorker, setLoadingWorker] = useState(Boolean(workerId));

  const [clientName, setClientName] = useState('');
  const [clientWhatsapp, setClientWhatsapp] = useState('');
  const [selectedServices, setSelectedServices] = useState<ServiceCategoryId[]>(
    isComboInitial ? ['limpieza', 'cocina'] : ['limpieza']
  );
  const [requireCombo, setRequireCombo] = useState(isComboInitial);
  const [district, setDistrict] = useState('Miraflores');
  const [serviceDate, setServiceDate] = useState(getTodayIsoDate());
  const [durationHours, setDurationHours] = useState<number>(3);
  const [durationModalOpen, setDurationModalOpen] = useState(false);
  const [details, setDetails] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<{
    requestId: string;
    whatsappUrl: string;
    targetLabel: string;
    services: ServiceCategoryId[];
  } | null>(null);

  useEffect(() => {
    if (authName) setClientName((prev) => prev || authName);
    if (authWhatsapp) setClientWhatsapp((prev) => prev || authWhatsapp);
    getLocalClientProfile().then((saved) => {
      if (saved) {
        setClientName((prev) => prev || saved.full_name);
        setClientWhatsapp((prev) => prev || saved.whatsapp);
      }
    });
  }, [authName, authWhatsapp]);

  useEffect(() => {
    let mounted = true;
    async function loadWorker() {
      if (!workerId) {
        setLoadingWorker(false);
        return;
      }
      setLoadingWorker(true);
      try {
        const w = await fetchWorkerById(workerId);
        if (mounted && w) {
          setWorker(w);
          setSelectedServices([w.category]);
          setDistrict(w.district);
          setRequireCombo(false);
        }
      } catch {
        // Si falla la carga, el usuario igual puede llenar la solicitud
      } finally {
        if (mounted) setLoadingWorker(false);
      }
    }
    loadWorker();
    return () => {
      mounted = false;
    };
  }, [workerId]);

  const toggleService = (catId: ServiceCategoryId) => {
    setSelectedServices((prev) => {
      const next = prev.includes(catId)
        ? prev.filter((item) => item !== catId)
        : [...prev, catId];

      // Sincronizar automáticamente la vista según la cantidad de servicios seleccionados
      if (next.length >= 2) {
        setRequireCombo(true);
        setWorker(null);
      } else {
        setRequireCombo(false);
      }
      return next;
    });
  };

  const handleSelectIndividualMode = () => {
    setRequireCombo(false);
    setSelectedServices((prev) => {
      if (prev.length <= 1) return prev;
      if (worker && prev.includes(worker.category)) {
        return [worker.category];
      }
      return [prev[0]];
    });
  };

  const handleSelectComboMode = () => {
    setRequireCombo(true);
    setWorker(null);
  };

  const isComboView = requireCombo || selectedServices.length >= 2;

  const handleSubmit = async () => {
    setError(null);

    if (clientName.trim().length < 2) {
      setError('Ingresa tu nombre completo.');
      return;
    }
    const normalizedPhone = normalizePeruvianWhatsapp(clientWhatsapp);
    if (!normalizedPhone) {
      setError('Ingresa un número de WhatsApp válido de Perú (9 dígitos, ej. 987654321).');
      return;
    }
    if (isComboView && selectedServices.length < 2) {
      setError('Para un combo de servicios debes seleccionar 2 o más categorías.');
      return;
    }
    if (selectedServices.length === 0) {
      setError('Selecciona al menos un servicio.');
      return;
    }
    if (!isValidIsoDate(serviceDate.trim())) {
      setError('Ingresa una fecha válida en formato AAAA-MM-DD (ej. 2026-12-05).');
      return;
    }

    const parsedDuration = Number(durationHours);
    if (Number.isNaN(parsedDuration) || parsedDuration <= 0) {
      setError('La duración en horas debe ser un número positivo mayor a 0.');
      return;
    }

    if (details.trim().length < 5) {
      setError('Agrega detalles breves sobre lo que necesitas (ej. departamento de 2 dormitorios).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await createServiceRequest({
        client_name: clientName.trim(),
        client_whatsapp: normalizedPhone,
        services: selectedServices,
        worker_id: worker?.id || null,
        worker_name: worker?.full_name || null,
        district,
        service_date: serviceDate.trim(),
        duration_hours: parsedDuration,
        details: details.trim(),
      });

      await saveLocalClientProfile({
        full_name: clientName.trim(),
        whatsapp: res.clientWhatsapp,
      });

      // HU-08: Abrir WhatsApp con el número del trabajador elegido (o soporte si es combo abierto)
      const whatsappUrl = buildRequestWhatsAppUrl({
        targetWhatsapp: worker?.work_whatsapp || null,
        clientName: clientName.trim(),
        clientWhatsapp: res.clientWhatsapp,
        services: selectedServices,
        workerName: worker?.full_name || null,
        district,
        serviceDate: serviceDate.trim(),
        durationHours: parsedDuration,
        details: details.trim(),
      });

      setConfirmed({
        requestId: res.id,
        whatsappUrl,
        targetLabel: worker ? worker.full_name : 'equipo de coordinación Hogaria',
        services: selectedServices,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo registrar tu solicitud.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.screen}>
      <AppHeader />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.container}>
          {authLoading ? (
            <View style={{ paddingVertical: 60, alignItems: 'center' }}>
              <ActivityIndicator size="large" color={Colors.primary} />
            </View>
          ) : !user ? (
            <View style={styles.card}>
              <View style={styles.confirmIconCircle}>
                <Ionicons name="lock-closed-outline" size={24} color={Colors.primary} />
              </View>
              <Text style={styles.title}>Inicia sesión para solicitar un servicio</Text>
              <Text style={styles.subtitle}>
                Puedes explorar perfiles libremente, pero necesitas una cuenta en Hogaria para enviar solicitudes o armar combos.
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                <Link
                  href={{ pathname: '/auth', params: { mode: 'login', redirect: currentRedirect } }}
                  asChild
                >
                  <Pressable style={styles.primaryBtn}>
                    <Text style={styles.primaryBtnText}>Iniciar sesión</Text>
                  </Pressable>
                </Link>
                <Link
                  href={{ pathname: '/auth', params: { mode: 'register', redirect: currentRedirect } }}
                  asChild
                >
                  <Pressable style={styles.ghostBtn}>
                    <Text style={styles.ghostBtnText}>Crear cuenta</Text>
                  </Pressable>
                </Link>
              </View>
            </View>
          ) : (
            <View style={[styles.card, isComboView && styles.cardCombo]}>
              <View style={[styles.cardAccentBar, isComboView && styles.cardAccentBarCombo]} />

              <View style={styles.modeRow}>
                <Pressable
                  style={[styles.modeTab, !isComboView && styles.modeTabActive]}
                  onPress={handleSelectIndividualMode}
                >
                  <Ionicons
                    name="person-outline"
                    size={15}
                    color={!isComboView ? Colors.primary : Colors.muted}
                  />
                  <Text style={[styles.modeTabText, !isComboView && styles.modeTabTextActive]}>
                    Servicio individual
                  </Text>
                </Pressable>
                <Pressable
                  style={[styles.modeTab, isComboView && styles.modeTabComboActive]}
                  onPress={handleSelectComboMode}
                >
                  <Ionicons
                    name="layers-outline"
                    size={15}
                    color={isComboView ? Colors.secondaryDark : Colors.muted}
                  />
                  <Text
                    style={[
                      styles.modeTabText,
                      isComboView && styles.modeTabComboTextActive,
                    ]}
                  >
                    Combo (2+ servicios)
                  </Text>
                </Pressable>
              </View>

              <View
                style={[
                  styles.sectionEyebrow,
                  isComboView && styles.sectionEyebrowCombo,
                ]}
              >
                <Ionicons
                  name={isComboView ? 'layers-outline' : 'person-outline'}
                  size={13}
                  color={isComboView ? Colors.secondaryDark : Colors.primary}
                />
                <Text
                  style={[
                    styles.sectionEyebrowText,
                    isComboView && styles.sectionEyebrowTextCombo,
                  ]}
                >
                  {isComboView
                    ? 'PACK MULTI-SERVICIO · HOGARIA'
                    : worker
                      ? 'CONTRATACIÓN DIRECTA'
                      : 'SOLICITUD ASISTIDA · HOGARIA'}
                </Text>
              </View>

              <Text style={styles.title}>
                {isComboView
                  ? 'Paquete Combo de Servicios'
                  : worker
                    ? `Solicitar servicio con ${worker.full_name}`
                    : 'Cuéntanos qué servicio necesitas'}
              </Text>
              <Text style={styles.subtitle}>
                {isComboView
                  ? 'Aquí explicas los servicios que necesitas juntos y el equipo de Hogaria se encargará de encontrar a los mejores trabajadores para cubrir tu combo.'
                  : worker
                    ? `Indica fecha, duración y detalles. Al registrar la solicitud podrás escribirle directamente a ${worker.full_name} por WhatsApp.`
                    : 'Indica lo que necesitas y el equipo de Hogaria buscará al trabajador ideal en tu distrito para coordinar contigo por WhatsApp.'}
              </Text>

              {loadingWorker ? (
                <View style={{ paddingVertical: 24, alignItems: 'center' }}>
                  <ActivityIndicator color={Colors.primary} />
                </View>
              ) : null}

              {isComboView && !confirmed ? (
                <View style={styles.comboSummaryBox}>
                  <View style={styles.comboSummaryHeader}>
                    <Ionicons name="checkmark-done-outline" size={17} color={Colors.secondaryDark} />
                    <Text style={styles.comboSummaryTitle}>
                      {selectedServices.length >= 2
                        ? `Tu paquete incluye ${selectedServices.length} servicios`
                        : 'Selecciona al menos 2 servicios abajo para completar tu combo'}
                    </Text>
                  </View>
                  {selectedServices.length > 0 ? (
                    <Text style={styles.comboSummaryItems}>
                      {selectedServices
                        .map((s) => CATEGORY_MAP[s]?.label || s)
                        .join('  +  ')}
                    </Text>
                  ) : null}
                  <Text style={styles.comboSummaryHint}>
                    ¿Cómo funciona? Explicas lo que necesitas para cada servicio y el equipo de Hogaria selecciona a los mejores trabajadores disponibles en tu distrito, coordinando todo contigo desde un solo WhatsApp.
                  </Text>
                </View>
              ) : null}

              {!isComboView && !worker && !confirmed ? (
                <View style={styles.comboInfoBanner}>
                  <Ionicons name="information-circle-outline" size={18} color={Colors.primary} />
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={styles.comboInfoText}>
                      <Text style={styles.bold}>¿Cómo funciona? </Text>
                      Aquí nos detallas lo que necesitas y el equipo de Hogaria se encarga de encontrar al mejor trabajador disponible para ti.
                    </Text>
                    <Link href="/" asChild>
                      <Pressable>
                        <Text style={styles.inlineLink}>
                          ¿Prefieres elegir un trabajador específico? Ver perfiles →
                        </Text>
                      </Pressable>
                    </Link>
                  </View>
                </View>
              ) : null}

              {!isComboView && worker ? (
              <View style={styles.workerBanner}>
                <View
                  style={[
                    styles.workerAvatar,
                    { backgroundColor: CardThemeBg[worker.card_theme] || CardThemeBg.warm },
                  ]}
                >
                  <Text style={styles.workerAvatarText}>{getInitials(worker.full_name)}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.workerBannerName}>{worker.full_name}</Text>
                  <Text style={styles.workerBannerMeta}>
                    {CATEGORY_MAP[worker.category]?.label} · {worker.district} ·{' '}
                    {worker.availability || 'Disponibilidad por confirmar'}
                  </Text>
                </View>
                <Pressable onPress={() => setWorker(null)}>
                  <Text style={styles.removeWorkerText}>Quitar</Text>
                </Pressable>
              </View>
            ) : null}

            {confirmed ? (
              <View style={styles.confirmBox}>
                <View style={styles.confirmIconCircle}>
                  <Ionicons name="checkmark" size={28} color={Colors.secondaryDark} />
                </View>
                <Text style={styles.confirmTitle}>Solicitud registrada</Text>
                <Text style={styles.confirmNotice}>
                  Recibimos tu solicitud correctamente. Recuerda que registrar la solicitud no equivale todavía a una reserva confirmada hasta coordinar horario y tarifa.
                </Text>

                <View style={styles.summaryCard}>
                  <Text style={styles.summaryLine}>
                    <Text style={styles.bold}>Servicios: </Text>
                    {confirmed.services.map((s) => CATEGORY_MAP[s]?.label).join(' + ')}
                    {confirmed.services.length >= 2 ? ' (Combo)' : ''}
                  </Text>
                  <Text style={styles.summaryLine}>
                    <Text style={styles.bold}>Distrito: </Text>
                    {district}
                  </Text>
                  <Text style={styles.summaryLine}>
                    <Text style={styles.bold}>Fecha y duración: </Text>
                    {formatReadableDate(serviceDate)} · {durationHours}{' '}
                    {durationHours === 1 ? 'hora' : 'horas'}
                  </Text>
                  <Text style={styles.summaryLine}>
                    <Text style={styles.bold}>Detalles: </Text>
                    {details}
                  </Text>
                </View>

                <Pressable
                  style={styles.whatsappBtn}
                  onPress={() => Linking.openURL(confirmed.whatsappUrl)}
                >
                  <Ionicons name="logo-whatsapp" size={18} color="#FFFFFF" />
                  <Text style={styles.whatsappBtnText}>
                    Coordinar por WhatsApp con {confirmed.targetLabel}
                  </Text>
                </Pressable>

                <Text style={styles.waDisclaimer}>
                  Podrás revisar y editar el mensaje prellenado antes de enviarlo. Abrir WhatsApp no garantiza el envío automático del mensaje.
                </Text>

                <Link href="/" asChild>
                  <Pressable style={styles.ghostBtn}>
                    <Text style={styles.ghostBtnText}>Volver a explorar perfiles</Text>
                  </Pressable>
                </Link>
              </View>
            ) : (
              <View style={styles.form}>
                {error ? (
                  <View style={styles.errorBox}>
                    <Ionicons name="alert-circle-outline" size={17} color={Colors.danger} />
                    <Text style={styles.errorText}>{error}</Text>
                  </View>
                ) : null}

                {/* HU-09: Selección de 1 o múltiples servicios */}
                <View style={styles.field}>
                  <View style={styles.labelRow}>
                    <Text style={styles.label}>
                      {isComboView
                        ? 'Selecciona 2 o más servicios para tu combo *'
                        : 'Servicio(s) que necesitas *'}
                    </Text>
                    {selectedServices.length >= 2 ? (
                      <View style={styles.comboPill}>
                        <Text style={styles.comboPillText}>
                          Combo · {selectedServices.length} servicios
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <View style={styles.chipsWrap}>
                    {SERVICE_CATEGORIES.map((cat) => {
                      const active = selectedServices.includes(cat.id);
                      return (
                        <Pressable
                          key={cat.id}
                          style={[styles.chip, active && styles.chipActive]}
                          onPress={() => toggleService(cat.id)}
                        >
                          <Ionicons
                            name={active ? 'checkmark-circle' : cat.icon}
                            size={15}
                            color={active ? '#FFFFFF' : Colors.muted}
                          />
                          <Text style={[styles.chipText, active && styles.chipTextActive]}>
                            {cat.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <View style={isMobile ? styles.row2Mobile : styles.row2}>
                  <View style={[styles.field, !isMobile && styles.fieldHalf]}>
                    <Text style={styles.label}>Tu nombre *</Text>
                    <TextInput
                      value={clientName}
                      onChangeText={setClientName}
                      placeholder="Ej. Ana Torres"
                      placeholderTextColor={Colors.mutedLight}
                      style={styles.input}
                    />
                  </View>
                  <View style={[styles.field, !isMobile && styles.fieldHalf]}>
                    <Text style={styles.label}>Tu WhatsApp (Perú) *</Text>
                    <TextInput
                      value={clientWhatsapp}
                      onChangeText={setClientWhatsapp}
                      placeholder="Ej. 987654321"
                      placeholderTextColor={Colors.mutedLight}
                      keyboardType="phone-pad"
                      style={styles.input}
                    />
                  </View>
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>Distrito del servicio *</Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.districtRow}
                  >
                    {LIMA_DISTRICTS.map((dist) => {
                      const active = district === dist;
                      return (
                        <Pressable
                          key={dist}
                          style={[styles.chip, active && styles.chipSecondaryActive]}
                          onPress={() => setDistrict(dist)}
                        >
                          <Text
                            style={[
                              styles.chipText,
                              active && styles.chipSecondaryTextActive,
                            ]}
                          >
                            {dist}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                </View>

                <View style={isMobile ? styles.row2Mobile : styles.row2}>
                  <View style={[styles.field, !isMobile && styles.fieldHalf]}>
                    <Text style={styles.label}>Fecha tentativa *</Text>
                    <DatePickerField
                      value={serviceDate}
                      onChange={setServiceDate}
                      minDateIso={getTodayIsoDate()}
                    />
                  </View>
                  <View style={[styles.field, !isMobile && styles.fieldHalf]}>
                    <Text style={styles.label}>Duración estimada *</Text>
                    <Pressable
                      style={styles.selectTrigger}
                      onPress={() => setDurationModalOpen(true)}
                    >
                      <View style={styles.selectTriggerLeft}>
                        <Ionicons name="time-outline" size={17} color={Colors.primary} />
                        <Text style={styles.selectTriggerText}>
                          {DURATION_OPTIONS.find((o) => o.value === durationHours)?.label ||
                            `${durationHours} horas`}
                        </Text>
                      </View>
                      <Ionicons name="chevron-down" size={16} color={Colors.muted} />
                    </Pressable>
                  </View>
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>Detalles del servicio *</Text>
                  <TextInput
                    value={details}
                    onChangeText={setDetails}
                    placeholder="Indica tareas específicas, tamaño del espacio, horario preferido o instrucciones importantes..."
                    placeholderTextColor={Colors.mutedLight}
                    multiline
                    numberOfLines={4}
                    style={[styles.input, styles.textArea]}
                  />
                </View>

                <Pressable
                  style={[
                    styles.primaryBtn,
                    isComboView && styles.comboSubmitBtn,
                    submitting && styles.btnDisabled,
                  ]}
                  onPress={handleSubmit}
                  disabled={submitting}
                >
                  {submitting ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.primaryBtnText}>
                      {isComboView
                        ? 'Registrar paquete combo'
                        : 'Registrar solicitud'}
                    </Text>
                  )}
                </Pressable>
              </View>
            )}
          </View>
          )}
        </View>
      </ScrollView>

      <Modal
        visible={durationModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setDurationModalOpen(false)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setDurationModalOpen(false)}>
          <Pressable style={styles.modalSheet} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Duración estimada</Text>
              <Pressable onPress={() => setDurationModalOpen(false)}>
                <Ionicons name="close" size={20} color={Colors.muted} />
              </Pressable>
            </View>
            {DURATION_OPTIONS.map((opt) => {
              const active = durationHours === opt.value;
              return (
                <Pressable
                  key={opt.value}
                  style={[styles.modalOption, active && styles.modalOptionActive]}
                  onPress={() => {
                    setDurationHours(opt.value);
                    setDurationModalOpen(false);
                  }}
                >
                  <Text style={[styles.modalOptionText, active && styles.modalOptionTextActive]}>
                    {opt.label}
                  </Text>
                  {active ? (
                    <Ionicons name="checkmark" size={18} color={Colors.primary} />
                  ) : null}
                </Pressable>
              );
            })}
          </Pressable>
        </Pressable>
      </Modal>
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
    maxWidth: 740,
    alignSelf: 'center',
    paddingHorizontal: 18,
    paddingTop: 24,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    borderWidth: 1,
    borderColor: Colors.line,
    padding: 24,
    overflow: 'hidden',
    ...Shadows.card,
  },
  cardCombo: {
    borderColor: '#A7F3D0',
    borderWidth: 1.5,
  },
  cardAccentBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 5,
    backgroundColor: Colors.primary,
  },
  cardAccentBarCombo: {
    backgroundColor: Colors.secondary,
  },
  modeRow: {
    flexDirection: 'row',
    backgroundColor: Colors.bg,
    borderRadius: 14,
    padding: 4,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.line,
  },
  modeTab: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeTabActive: {
    backgroundColor: '#FFFFFF',
    ...Shadows.card,
  },
  modeTabComboActive: {
    backgroundColor: Colors.secondarySoft,
  },
  modeTabText: {
    fontWeight: '700',
    fontSize: 13,
    color: Colors.muted,
  },
  modeTabTextActive: {
    color: Colors.primary,
    fontWeight: '800',
  },
  modeTabComboTextActive: {
    color: Colors.secondaryDark,
    fontWeight: '800',
  },
  sectionEyebrow: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.soft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
    marginBottom: 10,
  },
  sectionEyebrowCombo: {
    backgroundColor: Colors.secondarySoft,
  },
  sectionEyebrowText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.primary,
    letterSpacing: 0.4,
  },
  sectionEyebrowTextCombo: {
    color: Colors.secondaryDark,
  },
  comboSummaryBox: {
    backgroundColor: '#F0FDF9',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 16,
    padding: 14,
    marginBottom: 18,
    gap: 5,
  },
  comboSummaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  comboSummaryTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: Colors.secondaryDark,
    flex: 1,
  },
  comboSummaryItems: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.ink,
    marginTop: 2,
  },
  comboSummaryHint: {
    fontSize: 12,
    color: Colors.muted,
  },
  comboSubmitBtn: {
    backgroundColor: Colors.secondary,
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
    color: Colors.ink,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.muted,
    lineHeight: 20,
    marginBottom: 18,
  },
  workerBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.soft,
    borderRadius: 16,
    padding: 14,
    marginBottom: 18,
  },
  comboInfoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: Colors.soft,
    borderWidth: 1,
    borderColor: Colors.linePurple,
    borderRadius: 14,
    padding: 13,
    marginBottom: 18,
  },
  comboInfoText: {
    flex: 1,
    fontSize: 13,
    color: Colors.inkSoft,
    lineHeight: 19,
  },
  inlineLink: {
    fontSize: 12.5,
    fontWeight: '800',
    color: Colors.primary,
  },
  workerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  workerAvatarText: {
    fontWeight: '800',
    fontSize: 15,
    color: Colors.ink,
  },
  workerBannerName: {
    fontWeight: '800',
    fontSize: 15,
    color: Colors.ink,
  },
  workerBannerMeta: {
    fontSize: 12.5,
    color: Colors.muted,
  },
  removeWorkerText: {
    color: Colors.primary,
    fontWeight: '800',
    fontSize: 12,
  },
  form: {
    gap: 16,
  },
  field: {
    gap: 6,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  comboPill: {
    backgroundColor: Colors.secondarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  comboPillText: {
    color: Colors.secondaryDark,
    fontSize: 11,
    fontWeight: '800',
  },
  row2: {
    flexDirection: 'row',
    gap: 12,
  },
  row2Mobile: {
    flexDirection: 'column',
    gap: 14,
  },
  fieldHalf: {
    flex: 1,
    minWidth: 0,
  },
  label: {
    fontSize: 13.5,
    fontWeight: '800',
    color: Colors.ink,
  },
  input: {
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14.5,
    color: Colors.ink,
  },
  textArea: {
    minHeight: 96,
    textAlignVertical: 'top',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  districtRow: {
    gap: 8,
    paddingVertical: 2,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: Radii.pill,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.line,
  },
  chipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipSecondaryActive: {
    backgroundColor: Colors.secondarySoft,
    borderColor: Colors.secondary,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.inkSoft,
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  chipSecondaryTextActive: {
    color: Colors.secondaryDark,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.dangerSoft,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    borderRadius: 12,
    padding: 12,
  },
  errorText: {
    flex: 1,
    color: Colors.danger,
    fontWeight: '700',
    fontSize: 13,
  },
  primaryBtn: {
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
  btnDisabled: {
    opacity: 0.65,
  },
  confirmBox: {
    backgroundColor: Colors.soft2,
    borderRadius: 22,
    padding: 22,
    borderWidth: 1,
    borderColor: '#E6EEF8',
    alignItems: 'center',
  },
  confirmIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.secondarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  confirmTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: Colors.ink,
    marginBottom: 8,
  },
  confirmNotice: {
    fontSize: 13.5,
    color: Colors.muted,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 16,
  },
  summaryCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.line,
    padding: 16,
    gap: 6,
    marginBottom: 18,
  },
  summaryLine: {
    fontSize: 13.5,
    color: Colors.inkSoft,
    lineHeight: 20,
  },
  bold: {
    fontWeight: '800',
    color: Colors.ink,
  },
  whatsappBtn: {
    width: '100%',
    flexDirection: 'row',
    gap: 8,
    backgroundColor: '#25D366',
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  whatsappBtnText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 15,
    textAlign: 'center',
  },
  waDisclaimer: {
    fontSize: 12,
    color: Colors.muted,
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 17,
  },
  ghostBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.line,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 12,
  },
  ghostBtnText: {
    fontWeight: '700',
    color: Colors.ink,
    fontSize: 13.5,
  },
  selectTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  selectTriggerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  selectTriggerText: {
    fontSize: 14.5,
    fontWeight: '600',
    color: Colors.ink,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  modalSheet: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#FFFFFF',
    borderRadius: Radii.lg,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.line,
    ...Shadows.album,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.ink,
  },
  modalOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  modalOptionActive: {
    backgroundColor: Colors.soft,
  },
  modalOptionText: {
    fontSize: 14.5,
    fontWeight: '600',
    color: Colors.inkSoft,
  },
  modalOptionTextActive: {
    color: Colors.primary,
    fontWeight: '800',
  },
});
