// NotificationDetailScreen.js
import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../context/ThemeContext";

export default function NotificationDetailScreen({ route, navigation }) {
  const { theme } = useTheme();
  const { notification } = route.params;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.colors.primary }]}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="chevron-back" size={28} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Detail Jadwal</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.card, { backgroundColor: theme.colors.card }]}>
          <View style={styles.cardHeader}>
            <Ionicons name="calendar" size={28} color={theme.colors.primary} />
            <Text style={[styles.cardTitle, { color: theme.colors.text }]}>
              {notification.hari}
            </Text>
          </View>

          <View style={styles.detailItem}>
            <Text style={[styles.label, { color: theme.colors.textSecondary }]}>
              Mata Kuliah
            </Text>
            <Text style={[styles.value, { color: theme.colors.text }]}>
              {notification.message.split(": ")[1]}
            </Text>
          </View>

          <View style={styles.detailItem}>
            <Text style={[styles.label, { color: theme.colors.textSecondary }]}>
              Waktu
            </Text>
            <Text style={[styles.value, { color: theme.colors.text }]}>
              {notification.waktu}
            </Text>
          </View>

          <View style={styles.detailItem}>
            <Text style={[styles.label, { color: theme.colors.textSecondary }]}>
              Status
            </Text>
            <View style={styles.statusBadge}>
              <Ionicons name="notifications" size={16} color="#FFF" />
              <Text style={styles.statusText}>Notifikasi Harian</Text>
            </View>
          </View>

          <TouchableOpacity 
            style={[styles.scheduleButton, { backgroundColor: theme.colors.primary }]}
            onPress={() => navigation.navigate('JadwalScreen')}
          >
            <Ionicons name="calendar-outline" size={20} color="#FFF" />
            <Text style={styles.scheduleButtonText}>Lihat Jadwal Lengkap</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 20,
    paddingTop: 50,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    flex: 1,
    fontSize: 20,
    fontWeight: '700',
    color: '#FFF',
    textAlign: 'center',
  },
  content: {
    padding: 16,
  },
  card: {
    borderRadius: 16,
    padding: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  cardTitle: {
    fontSize: 24,
    fontWeight: '700',
    marginLeft: 12,
  },
  detailItem: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    marginBottom: 6,
  },
  value: {
    fontSize: 18,
    fontWeight: '600',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4CAF50',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  statusText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 6,
  },
  scheduleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    marginTop: 20,
  },
  scheduleButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 10,
  },
});