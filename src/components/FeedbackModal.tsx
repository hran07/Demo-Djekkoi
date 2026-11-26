import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { COLORS, FONTS, RADIUS, SPACING } from '../constants/theme';
import { supabase } from '../lib/supabase';

interface FeedbackModalProps {
  visible: boolean;
  onClose: () => void;
}

const MAX_LENGTH = 500;

export default function FeedbackModal({ visible, onClose }: FeedbackModalProps) {
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{ text: string; type: 'error' | 'success' } | null>(null);

  const handleClose = () => {
    if (loading) return;
    setMessage('');
    setStatus(null);
    onClose();
  };

  const handleSubmit = async () => {
    if (loading) return;
    const clean = message.trim();
    if (!clean) {
      setStatus({ text: 'Tulis feedback kamu dulu.', type: 'error' });
      return;
    }

    setLoading(true);
    setStatus(null);
    // user_id terisi otomatis oleh database (default auth.uid()) dan dicek oleh RLS
    const { error } = await supabase.from('feedback').insert({ message: clean });
    setLoading(false);

    if (error) {
      setStatus({ text: `Gagal mengirim: ${error.message}`, type: 'error' });
      return;
    }
    setMessage('');
    setStatus({ text: 'Terima kasih! Feedback kamu sudah terkirim.', type: 'success' });
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />
        <View style={styles.sheet}>
          <Text style={styles.title}>Kirim Feedback</Text>
          <Text style={styles.hint}>Saran atau masalah yang kamu temui di aplikasi.</Text>

          <TextInput
            style={styles.input}
            value={message}
            onChangeText={setMessage}
            placeholder="Tulis feedback di sini..."
            placeholderTextColor={COLORS.muted}
            multiline
            maxLength={MAX_LENGTH}
            editable={!loading}
            textAlignVertical="top"
          />
          <Text style={styles.counter}>
            {message.length}/{MAX_LENGTH}
          </Text>

          {status && (
            <Text
              style={[
                styles.status,
                { color: status.type === 'error' ? COLORS.danger : COLORS.ok },
              ]}
            >
              {status.text}
            </Text>
          )}

          <View style={styles.actions}>
            <TouchableOpacity style={styles.cancel} onPress={handleClose} disabled={loading}>
              <Text style={styles.cancelText}>Tutup</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.send, loading && styles.sendDisabled]}
              onPress={handleSubmit}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.sendText}>Kirim</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(11, 43, 51, 0.5)',
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.modal,
    padding: SPACING.lg,
  },
  title: {
    fontFamily: FONTS.serif,
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.ink,
  },
  hint: { fontSize: 13, color: COLORS.muted, marginTop: SPACING.xs, marginBottom: SPACING.md },
  input: {
    minHeight: 120,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: 12,
    fontSize: 15,
    color: COLORS.ink,
  },
  counter: { alignSelf: 'flex-end', fontSize: 11, color: COLORS.muted, marginTop: SPACING.xs },
  status: { fontSize: 13, fontWeight: '500', marginTop: SPACING.sm },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 12, marginTop: SPACING.md },
  cancel: { paddingVertical: 12, paddingHorizontal: 16 },
  cancelText: { color: COLORS.muted, fontWeight: '600' },
  send: {
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.md,
    paddingVertical: 12,
    paddingHorizontal: 24,
    minWidth: 88,
    alignItems: 'center',
  },
  sendDisabled: { opacity: 0.6 },
  sendText: { color: '#FFFFFF', fontWeight: '700' },
});
