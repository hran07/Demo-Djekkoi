/**
 * Tampilan status data cloud: loading dan error (dengan tombol coba lagi).
 * Dipakai oleh layar yang mengambil data dari Supabase.
 */
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS, FONTS, RADIUS } from '../constants/theme';

export function LoadingState({ text = 'Memuat data...' }: { text?: string }) {
  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={COLORS.accent} />
      <Text style={styles.text}>{text}</Text>
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={styles.container}>
      <View style={styles.errorBox}>
        <Text style={styles.errorTitle}>Gagal memuat data</Text>
        <Text style={styles.errorMessage}>{message}</Text>
        {onRetry && (
          <TouchableOpacity style={styles.retry} onPress={onRetry} activeOpacity={0.85}>
            <Text style={styles.retryText}>Coba lagi</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 40,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 12,
  },
  text: { fontFamily: FONTS.sans, fontSize: 14, color: COLORS.muted },
  errorBox: {
    alignSelf: 'stretch',
    backgroundColor: COLORS.dangerBg,
    borderRadius: RADIUS.md,
    padding: 16,
    gap: 8,
    alignItems: 'center',
  },
  errorTitle: { fontSize: 15, fontWeight: '700', color: COLORS.danger },
  errorMessage: { fontSize: 13, color: COLORS.danger, textAlign: 'center' },
  retry: {
    marginTop: 4,
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.md,
    paddingVertical: 10,
    paddingHorizontal: 20,
  },
  retryText: { color: '#FFFFFF', fontWeight: '700' },
});
