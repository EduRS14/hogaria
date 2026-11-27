import { buildSupportWhatsAppUrl } from '@/lib/validators';
import { Colors, Radii, Shadows } from '@/theme';
import React from 'react';
import { Linking, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

export function SafetySection() {
  const { width } = useWindowDimensions();
  const isWide = width >= 860;

  const openSupport = () => {
    Linking.openURL(buildSupportWhatsAppUrl('Consulta sobre seguridad y soporte Hogaria'));
  };

  return (
    <View style={[styles.grid, isWide && styles.gridWide]}>
      <View style={[styles.darkCard, isWide && { flex: 1.15 }]}>
        <View style={styles.eyebrow}>
          <Text style={styles.eyebrowText}>Seguridad y confianza</Text>
        </View>
        <Text style={styles.title}>Transparencia para ambos lados.</Text>
        <Text style={styles.subtitle}>
          En Hogaria mostramos únicamente información verificada y real para que contrates con tranquilidad.
        </Text>

        <View style={styles.bullet}>
          <View style={styles.checkCircle}>
            <Text style={styles.checkText}>✓</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.bulletTitle}>Verificación honesta de identidad</Text>
            <Text style={styles.bulletDesc}>
              Solo los perfiles revisados por el equipo llevan el sello Verificado. Nunca exponemos documentos personales ni datos sensibles en público.
            </Text>
          </View>
        </View>

        <View style={styles.bullet}>
          <View style={styles.checkCircle}>
            <Text style={styles.checkText}>✓</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.bulletTitle}>Calificaciones y datos sin inventar</Text>
            <Text style={styles.bulletDesc}>
              Si un trabajador es nuevo o no tiene disponibilidad registrada, lo indicamos claramente como "Sin calificar" o "Por confirmar".
            </Text>
          </View>
        </View>

        <View style={styles.bullet}>
          <View style={styles.checkCircle}>
            <Text style={styles.checkText}>✓</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.bulletTitle}>Canal de soporte directo</Text>
            <Text style={styles.bulletDesc}>
              ¿Tienes dudas o algún inconveniente? Nuestro equipo atiende a clientes y trabajadores por WhatsApp.
            </Text>
          </View>
        </View>

        <Pressable style={styles.supportBtn} onPress={openSupport}>
          <Text style={styles.supportBtnText}>💬 Escribir a soporte Hogaria</Text>
        </Pressable>
      </View>

      <View style={[styles.sideColumn, isWide && { flex: 0.85 }]}>
        <View style={styles.infoCard}>
          <Text style={styles.infoBadge}>🛡️ Regla de privacidad</Text>
          <Text style={styles.infoTitle}>Tus datos están protegidos</Text>
          <Text style={styles.infoText}>
            Los documentos de referencia de los trabajadores postulantes se guardan en una tabla privada accesible solo para administradores autorizados.
          </Text>
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.infoBadge}>🤝 Coordinación transparente</Text>
          <Text style={styles.infoTitle}>Sin sorpresas en tu reserva</Text>
          <Text style={styles.infoText}>
            Registrar una solicitud guarda tus datos y abre WhatsApp con el mensaje listo para que confirmes horario y tarifa directamente antes de cerrar el servicio.
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    gap: 20,
  },
  gridWide: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  darkCard: {
    backgroundColor: Colors.darkBox,
    borderRadius: Radii.xl,
    padding: 28,
  },
  eyebrow: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    marginBottom: 14,
  },
  eyebrowText: {
    color: '#D7D1FF',
    fontWeight: '800',
    fontSize: 12,
  },
  title: {
    fontSize: 26,
    fontWeight: '900',
    color: '#FFFFFF',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 14,
    color: '#C9D0DA',
    lineHeight: 21,
    marginBottom: 18,
  },
  bullet: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
    alignItems: 'flex-start',
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.secondarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkText: {
    color: Colors.secondaryDark,
    fontWeight: '900',
    fontSize: 12,
  },
  bulletTitle: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
    marginBottom: 2,
  },
  bulletDesc: {
    color: '#C9D0DA',
    fontSize: 13,
    lineHeight: 19,
  },
  supportBtn: {
    marginTop: 10,
    alignSelf: 'flex-start',
    backgroundColor: Colors.secondary,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 14,
  },
  supportBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  sideColumn: {
    gap: 16,
    justifyContent: 'center',
  },
  infoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.line,
    padding: 22,
    ...Shadows.card,
  },
  infoBadge: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.primary,
    marginBottom: 8,
  },
  infoTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.ink,
    marginBottom: 6,
  },
  infoText: {
    fontSize: 13.5,
    color: Colors.muted,
    lineHeight: 20,
  },
});
