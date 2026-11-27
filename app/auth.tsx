import { AppHeader } from '@/components/AppHeader';
import { useAuth } from '@/context/AuthContext';
import { saveLocalClientProfile } from '@/lib/clientStorage';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { normalizePeruvianWhatsapp } from '@/lib/validators';
import { registerClient } from '@/services/hogariaApi';
import { Colors, Shadows } from '@/theme';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

export default function AuthScreen() {
  const router = useRouter();
  const { mode, redirect } = useLocalSearchParams<{ mode?: string; redirect?: string }>();
  const { user, refreshAuth } = useAuth();

  const [tab, setTab] = useState<'login' | 'register'>(
    mode === 'register' ? 'register' : 'login'
  );

  // Login & Register fields
  const [fullName, setFullName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  useEffect(() => {
    if (mode === 'register') setTab('register');
    else if (mode === 'login') setTab('login');
  }, [mode]);

  useEffect(() => {
    if (user) {
      const target = redirect && redirect.startsWith('/') ? redirect : '/';
      router.replace(target as never);
    }
  }, [user, redirect, router]);

  const handleLogin = async () => {
    setError(null);
    setInfoMessage(null);

    if (!isSupabaseConfigured) {
      setError('Falta configurar Supabase en .env.');
      return;
    }
    if (!email.trim() || !password) {
      setError('Ingresa tu correo y contraseña.');
      return;
    }

    setSubmitting(true);
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInError) throw new Error(signInError.message);
      await refreshAuth();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo iniciar sesión. Verifica tus credenciales.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async () => {
    setError(null);
    setInfoMessage(null);

    if (!isSupabaseConfigured) {
      setError('Falta configurar Supabase en .env.');
      return;
    }
    if (fullName.trim().length < 2) {
      setError('Ingresa tu nombre completo (mínimo 2 caracteres).');
      return;
    }
    const normalizedPhone = normalizePeruvianWhatsapp(whatsapp);
    if (!normalizedPhone) {
      setError('Ingresa un número de WhatsApp válido de Perú (9 dígitos, ej. 987654321).');
      return;
    }
    if (!email.trim().includes('@')) {
      setError('Ingresa un correo electrónico válido.');
      return;
    }
    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    setSubmitting(true);
    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            whatsapp: normalizedPhone,
          },
        },
      });
      if (signUpError) throw new Error(signUpError.message);

      // HU-01 & HU-10: Guardar también en tabla public.clients para el panel comercial
      try {
        await registerClient({
          full_name: fullName.trim(),
          whatsapp: normalizedPhone,
        });
      } catch {
        // Si ya existía o falló el lead secundario, no bloqueamos el alta de cuenta
      }

      await saveLocalClientProfile({
        full_name: fullName.trim(),
        whatsapp: normalizedPhone,
      });

      if (data.session) {
        await refreshAuth();
      } else {
        setInfoMessage(
          '¡Cuenta creada! Revisa tu correo para confirmar tu cuenta y luego inicia sesión.'
        );
        setTab('login');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear la cuenta.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.screen}>
      <AppHeader />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.container}>
          <View style={styles.card}>
            <View style={styles.tabsRow}>
              <Pressable
                style={[styles.tabBtn, tab === 'login' && styles.tabBtnActive]}
                onPress={() => {
                  setTab('login');
                  setError(null);
                }}
              >
                <Text style={[styles.tabText, tab === 'login' && styles.tabTextActive]}>
                  Iniciar sesión
                </Text>
              </Pressable>
              <Pressable
                style={[styles.tabBtn, tab === 'register' && styles.tabBtnActive]}
                onPress={() => {
                  setTab('register');
                  setError(null);
                }}
              >
                <Text style={[styles.tabText, tab === 'register' && styles.tabTextActive]}>
                  Registrarse
                </Text>
              </Pressable>
            </View>

            <Text style={styles.title}>
              {tab === 'login' ? 'Bienvenido a Hogaria' : 'Crea tu cuenta en Hogaria'}
            </Text>
            <Text style={styles.subtitle}>
              {tab === 'login'
                ? 'Inicia sesión para solicitar servicios, armar combos o publicar tus servicios.'
                : 'Registra tus datos para solicitar servicios del hogar o postular como trabajador.'}
            </Text>

            {infoMessage ? (
              <View style={styles.infoBox}>
                <Ionicons name="checkmark-circle-outline" size={18} color={Colors.secondaryDark} />
                <Text style={styles.infoText}>{infoMessage}</Text>
              </View>
            ) : null}

            {error ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle-outline" size={18} color={Colors.danger} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <View style={styles.form}>
              {tab === 'register' ? (
                <>
                  <View style={styles.field}>
                    <Text style={styles.label}>Nombre completo *</Text>
                    <TextInput
                      value={fullName}
                      onChangeText={setFullName}
                      placeholder="Ej. Ana Torres"
                      placeholderTextColor={Colors.mutedLight}
                      style={styles.input}
                    />
                  </View>

                  <View style={styles.field}>
                    <Text style={styles.label}>Número de WhatsApp (Perú) *</Text>
                    <TextInput
                      value={whatsapp}
                      onChangeText={setWhatsapp}
                      placeholder="Ej. 987654321"
                      placeholderTextColor={Colors.mutedLight}
                      keyboardType="phone-pad"
                      style={styles.input}
                    />
                  </View>
                </>
              ) : null}

              <View style={styles.field}>
                <Text style={styles.label}>Correo electrónico *</Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="tu@correo.com"
                  placeholderTextColor={Colors.mutedLight}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  style={styles.input}
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Contraseña *</Text>
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder={tab === 'register' ? 'Mínimo 6 caracteres' : '••••••••'}
                  placeholderTextColor={Colors.mutedLight}
                  secureTextEntry
                  style={styles.input}
                />
              </View>

              <Pressable
                style={[styles.primaryBtn, submitting && { opacity: 0.65 }]}
                onPress={tab === 'login' ? handleLogin : handleRegister}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryBtnText}>
                    {tab === 'login' ? 'Iniciar sesión' : 'Crear mi cuenta'}
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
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
    maxWidth: 480,
    alignSelf: 'center',
    paddingHorizontal: 18,
    paddingTop: 32,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    borderWidth: 1,
    borderColor: Colors.line,
    padding: 26,
    ...Shadows.card,
  },
  tabsRow: {
    flexDirection: 'row',
    backgroundColor: Colors.bg,
    borderRadius: 14,
    padding: 4,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: Colors.line,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  tabBtnActive: {
    backgroundColor: '#FFFFFF',
    ...Shadows.card,
  },
  tabText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.muted,
  },
  tabTextActive: {
    color: Colors.primary,
    fontWeight: '800',
  },
  title: {
    fontSize: 23,
    fontWeight: '800',
    color: Colors.ink,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13.5,
    color: Colors.muted,
    lineHeight: 20,
    marginBottom: 18,
  },
  form: {
    gap: 14,
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.ink,
  },
  input: {
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: 13,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14.5,
    color: Colors.ink,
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
    marginBottom: 12,
  },
  errorText: {
    flex: 1,
    color: Colors.danger,
    fontWeight: '700',
    fontSize: 13,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.secondarySoft,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  infoText: {
    flex: 1,
    color: Colors.secondaryDark,
    fontWeight: '700',
    fontSize: 13,
  },
  primaryBtn: {
    marginTop: 4,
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
});
