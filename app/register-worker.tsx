import { AppHeader } from '@/components/AppHeader';
import {
  LIMA_DISTRICTS,
  SERVICE_CATEGORIES,
  ServiceCategoryId,
} from '@/constants/catalog';
import { useAuth } from '@/context/AuthContext';
import { normalizePeruvianWhatsapp } from '@/lib/validators';
import { applyAsWorker } from '@/services/hogariaApi';
import { Colors, Radii, Shadows } from '@/theme';
import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import React, { useEffect, useState } from 'react';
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

export default function RegisterWorkerScreen() {
  const { width } = useWindowDimensions();
  const isMobile = width < 620;
  const { user, loading: authLoading, fullName: authName, whatsapp: authWhatsapp } = useAuth();
  const [fullName, setFullName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [category, setCategory] = useState<ServiceCategoryId>('limpieza');
  const [district, setDistrict] = useState<string>('Miraflores');
  const [roleTitle, setRoleTitle] = useState('');
  const [experienceYears, setExperienceYears] = useState('');
  const [hourlyRate, setHourlyRate] = useState('');
  const [availability, setAvailability] = useState('');
  const [specialtiesText, setSpecialtiesText] = useState('');
  const [bio, setBio] = useState('');
  const [documentRef, setDocumentRef] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (authName) setFullName((prev) => prev || authName);
    if (authWhatsapp) setWhatsapp((prev) => prev || authWhatsapp);
  }, [authName, authWhatsapp]);

  const handleSubmit = async () => {
    setError(null);

    if (fullName.trim().length < 2) {
      setError('Ingresa tu nombre completo.');
      return;
    }
    const normalizedPhone = normalizePeruvianWhatsapp(whatsapp);
    if (!normalizedPhone) {
      setError('Ingresa un número de WhatsApp válido de Perú (9 dígitos, ej. 987654321).');
      return;
    }
    if (roleTitle.trim().length < 3) {
      setError('Describe brevemente el servicio que ofreces (ej. Especialista en limpieza de hogar).');
      return;
    }

    const parsedExp = experienceYears.trim() ? Number(experienceYears) : null;
    if (parsedExp !== null && (Number.isNaN(parsedExp) || parsedExp < 0)) {
      setError('Los años de experiencia deben ser un número válido (0 o mayor).');
      return;
    }

    const parsedRate = hourlyRate.trim() ? Number(hourlyRate) : null;
    if (parsedRate !== null && (Number.isNaN(parsedRate) || parsedRate <= 0)) {
      setError('La tarifa por hora debe ser un número positivo.');
      return;
    }

    const specialties = specialtiesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    setSubmitting(true);
    try {
      await applyAsWorker({
        full_name: fullName.trim(),
        work_whatsapp: normalizedPhone,
        category,
        district,
        role_title: roleTitle.trim(),
        experience_years: parsedExp,
        hourly_rate: parsedRate,
        availability: availability.trim() || null,
        specialties,
        bio: bio.trim() || null,
        avatar_emoji: '👤',
        document_ref: documentRef.trim() || undefined,
      });
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo enviar tu postulación.');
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
              <Text style={styles.title}>Inicia sesión para ofrecer tus servicios</Text>
              <Text style={styles.subtitle}>
                Primero ingresa con tu cuenta de Hogaria para registrar tu perfil como trabajador.
              </Text>
              <Link
                href={{ pathname: '/auth', params: { mode: 'login', redirect: '/register-worker' } }}
                asChild
              >
                <Pressable style={styles.primaryBtn}>
                  <Text style={styles.primaryBtnText}>Iniciar sesión</Text>
                </Pressable>
              </Link>
            </View>
          ) : (
            <View style={styles.card}>
              <View style={styles.eyebrow}>
                <Text style={styles.eyebrowText}>Postulación de trabajadores</Text>
              </View>
              <Text style={styles.title}>Ofrece tus servicios en Hogaria</Text>
              <Text style={styles.subtitle}>
                Completa tus datos para postular. Nuestro equipo revisará tu perfil antes de publicarlo en la plataforma.
              </Text>

              {submitted ? (
                <View style={styles.successBox}>
                  <Ionicons name="checkmark-circle-outline" size={40} color={Colors.primary} />
                  <Text style={styles.successTitle}>¡Postulación recibida!</Text>
                  <Text style={styles.successText}>
                    Registramos tu información correctamente. Ten en cuenta que este registro no implica aprobación automática: un administrador revisará tu perfil antes de publicarlo.
                  </Text>
                  <Link href="/" asChild>
                    <Pressable style={styles.primaryBtn}>
                      <Text style={styles.primaryBtnText}>Volver al inicio</Text>
                    </Pressable>
                  </Link>
                </View>
              ) : (
                <View style={styles.form}>
                  {error ? (
                    <View style={styles.errorBox}>
                      <Text style={styles.errorText}>{error}</Text>
                    </View>
                  ) : null}

                <View style={styles.field}>
                  <Text style={styles.label}>Nombre completo *</Text>
                  <TextInput
                    value={fullName}
                    onChangeText={setFullName}
                    placeholder="Ej. María Rojas"
                    placeholderTextColor={Colors.mutedLight}
                    style={styles.input}
                  />
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>WhatsApp para recibir solicitudes *</Text>
                  <TextInput
                    value={whatsapp}
                    onChangeText={setWhatsapp}
                    placeholder="Ej. 987654321"
                    placeholderTextColor={Colors.mutedLight}
                    keyboardType="phone-pad"
                    style={styles.input}
                  />
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>Categoría principal *</Text>
                  <View style={styles.chipsWrap}>
                    {SERVICE_CATEGORIES.map((cat) => {
                      const active = category === cat.id;
                      return (
                        <Pressable
                          key={cat.id}
                          style={[styles.chip, active && styles.chipActive]}
                          onPress={() => setCategory(cat.id)}
                        >
                          <Text style={[styles.chipText, active && styles.chipTextActive]}>
                            {cat.emoji} {cat.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>Distrito principal en Lima *</Text>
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

                <View style={styles.field}>
                  <Text style={styles.label}>Título de tu servicio *</Text>
                  <TextInput
                    value={roleTitle}
                    onChangeText={setRoleTitle}
                    placeholder="Ej. Especialista en limpieza de departamentos"
                    placeholderTextColor={Colors.mutedLight}
                    style={styles.input}
                  />
                </View>

                <View style={isMobile ? styles.row2Mobile : styles.row2}>
                  <View style={[styles.field, !isMobile && styles.fieldHalf]}>
                    <Text style={styles.label}>Años de experiencia (opcional)</Text>
                    <TextInput
                      value={experienceYears}
                      onChangeText={setExperienceYears}
                      placeholder="Ej. 3"
                      placeholderTextColor={Colors.mutedLight}
                      keyboardType="numeric"
                      style={styles.input}
                    />
                  </View>
                  <View style={[styles.field, !isMobile && styles.fieldHalf]}>
                    <Text style={styles.label}>Tarifa S/ por hora (opcional)</Text>
                    <TextInput
                      value={hourlyRate}
                      onChangeText={setHourlyRate}
                      placeholder="Ej. 45"
                      placeholderTextColor={Colors.mutedLight}
                      keyboardType="numeric"
                      style={styles.input}
                    />
                  </View>
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>Disponibilidad referencial (opcional)</Text>
                  <TextInput
                    value={availability}
                    onChangeText={setAvailability}
                    placeholder="Ej. Lun a Vie · Mañanas (si lo dejas vacío dirá 'Por confirmar')"
                    placeholderTextColor={Colors.mutedLight}
                    style={styles.input}
                  />
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>Especialidades separadas por comas (opcional)</Text>
                  <TextInput
                    value={specialtiesText}
                    onChangeText={setSpecialtiesText}
                    placeholder="Ej. Cocina, Baños, Planchado"
                    placeholderTextColor={Colors.mutedLight}
                    style={styles.input}
                  />
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>Breve presentación (opcional)</Text>
                  <TextInput
                    value={bio}
                    onChangeText={setBio}
                    placeholder="Cuéntale a los clientes sobre tu experiencia y forma de trabajo..."
                    placeholderTextColor={Colors.mutedLight}
                    multiline
                    numberOfLines={3}
                    style={[styles.input, styles.textArea]}
                  />
                </View>

                {/* HU-12: Dato privado para validación interna, nunca expuesto en público */}
                <View style={styles.privateBox}>
                  <Text style={styles.label}>🔒 DNI / CE de referencia (opcional, solo uso interno)</Text>
                  <TextInput
                    value={documentRef}
                    onChangeText={setDocumentRef}
                    placeholder="Solo visible para el equipo de validación"
                    placeholderTextColor={Colors.mutedLight}
                    style={styles.input}
                  />
                  <Text style={styles.hint}>
                    Nunca mostramos tu documento personal en el perfil público.
                  </Text>
                </View>

                <Pressable
                  style={[styles.primaryBtn, submitting && styles.btnDisabled]}
                  onPress={handleSubmit}
                  disabled={submitting}
                >
                  {submitting ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.primaryBtnText}>Enviar postulación</Text>
                  )}
                </Pressable>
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
    maxWidth: 700,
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
    ...Shadows.card,
  },
  eyebrow: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.soft,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    marginBottom: 12,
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
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.muted,
    lineHeight: 21,
    marginBottom: 20,
  },
  form: {
    gap: 16,
  },
  field: {
    gap: 6,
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
    minHeight: 84,
    textAlignVertical: 'top',
  },
  hint: {
    fontSize: 12,
    color: Colors.muted,
  },
  emojiRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  emojiChip: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emojiChipActive: {
    backgroundColor: Colors.soft,
    borderColor: Colors.primary,
    borderWidth: 2,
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
  privateBox: {
    backgroundColor: Colors.soft2,
    borderWidth: 1,
    borderColor: '#E6EEF8',
    borderRadius: 16,
    padding: 14,
    gap: 6,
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
  successBox: {
    backgroundColor: Colors.soft,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
  },
  successEmoji: {
    fontSize: 40,
    marginBottom: 8,
  },
  successTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: Colors.ink,
    marginBottom: 8,
  },
  successText: {
    fontSize: 14,
    color: Colors.inkSoft,
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: 18,
  },
});
