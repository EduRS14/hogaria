import { Colors, Radii, Shadows } from '@/theme';
import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

interface Props {
  value: string; // YYYY-MM-DD
  onChange: (isoDate: string) => void;
  minDateIso?: string;
}

const MONTHS_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const MONTHS_SHORT_ES = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];

const WEEKDAYS_ES = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];

function parseIso(iso: string): { year: number; month: number; day: number } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (match) {
    return {
      year: Number(match[1]),
      month: Number(match[2]) - 1,
      day: Number(match[3]),
    };
  }
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth(), day: now.getDate() };
}

function toIso(year: number, month: number, day: number): string {
  const m = String(month + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

export function formatReadableDate(iso: string): string {
  const { year, month, day } = parseIso(iso);
  return `${day} ${MONTHS_SHORT_ES[month]} ${year}`;
}

export function DatePickerField({ value, onChange, minDateIso }: Props) {
  const initial = parseIso(value);
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(initial.year);
  const [viewMonth, setViewMonth] = useState(initial.month);

  const openModal = () => {
    const parsed = parseIso(value);
    setViewYear(parsed.year);
    setViewMonth(parsed.month);
    setOpen(true);
  };

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const cells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    // Lunes = 0 ... Domingo = 6
    const startOffset = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    const list: Array<{ key: string; day: number | null; iso?: string }> = [];
    for (let i = 0; i < startOffset; i++) {
      list.push({ key: `empty-${i}`, day: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      list.push({
        key: `day-${d}`,
        day: d,
        iso: toIso(viewYear, viewMonth, d),
      });
    }
    return list;
  }, [viewYear, viewMonth]);

  return (
    <>
      <Pressable style={styles.trigger} onPress={openModal}>
        <View style={styles.triggerLeft}>
          <Ionicons name="calendar-outline" size={17} color={Colors.primary} />
          <Text style={styles.triggerText}>{formatReadableDate(value)}</Text>
        </View>
        <Ionicons name="chevron-down" size={16} color={Colors.muted} />
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.modalCard} onPress={(e) => e.stopPropagation()}>
            <View style={styles.calHeader}>
              <Pressable style={styles.navBtn} onPress={goPrevMonth}>
                <Ionicons name="chevron-back" size={18} color={Colors.ink} />
              </Pressable>
              <Text style={styles.monthTitle}>
                {MONTHS_ES[viewMonth]} {viewYear}
              </Text>
              <Pressable style={styles.navBtn} onPress={goNextMonth}>
                <Ionicons name="chevron-forward" size={18} color={Colors.ink} />
              </Pressable>
            </View>

            <View style={styles.weekRow}>
              {WEEKDAYS_ES.map((wd) => (
                <Text key={wd} style={styles.weekdayLabel}>
                  {wd}
                </Text>
              ))}
            </View>

            <View style={styles.daysGrid}>
              {cells.map((cell) => {
                if (cell.day === null || !cell.iso) {
                  return <View key={cell.key} style={styles.dayCell} />;
                }
                const isSelected = cell.iso === value;
                const isDisabled = Boolean(minDateIso && cell.iso < minDateIso);

                return (
                  <Pressable
                    key={cell.key}
                    disabled={isDisabled}
                    style={[
                      styles.dayCell,
                      isSelected && styles.dayCellSelected,
                      isDisabled && styles.dayCellDisabled,
                    ]}
                    onPress={() => {
                      onChange(cell.iso!);
                      setOpen(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.dayText,
                        isSelected && styles.dayTextSelected,
                        isDisabled && styles.dayTextDisabled,
                      ]}
                    >
                      {cell.day}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Pressable style={styles.closeBtn} onPress={() => setOpen(false)}>
              <Text style={styles.closeBtnText}>Cerrar</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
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
  triggerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  triggerText: {
    fontSize: 14.5,
    fontWeight: '600',
    color: Colors.ink,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: Radii.lg,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.line,
    ...Shadows.album,
  },
  calHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  navBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.ink,
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  weekdayLabel: {
    width: '14.28%',
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '700',
    color: Colors.muted,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 4,
    marginBottom: 14,
  },
  dayCell: {
    width: '14.28%',
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCellSelected: {
    backgroundColor: Colors.primary,
  },
  dayCellDisabled: {
    opacity: 0.35,
  },
  dayText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: Colors.ink,
  },
  dayTextSelected: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  dayTextDisabled: {
    color: Colors.mutedLight,
  },
  closeBtn: {
    alignSelf: 'flex-end',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: Colors.bg,
  },
  closeBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.inkSoft,
  },
});
