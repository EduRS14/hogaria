import { buildSupportWhatsAppUrl } from '@/lib/validators';
import { Colors, Radii, Shadows } from '@/theme';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Linking, Modal, Pressable, StyleSheet, Text, View } from 'react-native';

interface Props {
  visible: boolean;
  onClose: () => void;
}

export function TrustModal({ visible, onClose }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
          <View style={styles.header}>
            <View style={styles.badge}>
              <Ionicons name="shield-checkmark-outline" size={14} color="#D7D1FF" />
              <Text style={styles.badgeText}>Seguridad y confianza</Text>
            </View>
            <Pressable style={styles.closeBtn} onPress={onClose}>
              <Ionicons name="close" size={18} color="#FFFFFF" />
            </Pressable>
          </View>

          <Text style={styles.title}>Cómo cuidamos tu experiencia en Hogaria</Text>

          <View style={styles.item}>
            <View style={styles.check}>
              <Ionicons name="checkmark" size={14} color={Colors.secondaryDark} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.itemTitle}>Verificación honesta de identidad</Text>
              <Text style={styles.itemDesc}>
                Solo mostramos el sello Verificado cuando el equipo validó la identidad. Nunca exponemos documentos personales ni datos sensibles en perfiles públicos.
              </Text>
            </View>
          </View>

          <View style={styles.item}>
            <View style={styles.check}>
              <Ionicons name="checkmark" size={14} color={Colors.secondaryDark} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.itemTitle}>Datos reales sin inventar</Text>
              <Text style={styles.itemDesc}>
                Si un trabajador aún no tiene calificaciones, tarifa o disponibilidad registrada, lo indicamos claramente como "Sin calificar" o "Por confirmar".
              </Text>
            </View>
          </View>

          <View style={styles.item}>
            <View style={styles.check}>
              <Ionicons name="checkmark" size={14} color={Colors.secondaryDark} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.itemTitle}>Coordinación transparente</Text>
              <Text style={styles.itemDesc}>
                La disponibilidad y el envío de solicitud no equivalen a una reserva confirmada hasta coordinar directamente por WhatsApp.
              </Text>
            </View>
          </View>

          <Pressable
            style={styles.supportBtn}
            onPress={() =>
              Linking.openURL(buildSupportWhatsAppUrl('Consulta desde la app Hogaria'))
            }
          >
            <Ionicons name="logo-whatsapp" size={17} color="#FFFFFF" />
            <Text style={styles.supportBtnText}>Hablar con soporte Hogaria</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.52)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  sheet: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: Colors.darkBox,
    borderRadius: Radii.xl,
    padding: 24,
    ...Shadows.album,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.pill,
  },
  badgeText: {
    color: '#D7D1FF',
    fontWeight: '700',
    fontSize: 12,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 18,
  },
  item: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
    alignItems: 'flex-start',
  },
  check: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.secondarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  itemTitle: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
    marginBottom: 2,
  },
  itemDesc: {
    color: '#C9D0DA',
    fontSize: 12.5,
    lineHeight: 18,
  },
  supportBtn: {
    marginTop: 10,
    backgroundColor: Colors.secondary,
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 14,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  supportBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
});
