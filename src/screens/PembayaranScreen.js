// src/screens/PembayaranScreen.js
import React from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";

const dummyPayments = [
  { bulan: "Januari", jumlah: "Rp 1.200.000", status: "Lunas" },
  { bulan: "Februari", jumlah: "Rp 1.200.000", status: "Belum Bayar" },
  { bulan: "Maret", jumlah: "Rp 1.200.000", status: "Lunas" },
  { bulan: "April", jumlah: "Rp 1.200.000", status: "Belum Bayar" },
  { bulan: "Mei", jumlah: "Rp 1.200.000", status: "Lunas" },
];

export default function PembayaranScreen({ navigation }) {
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color="#1E293B" />
        </TouchableOpacity>
        <Text style={styles.title}>Daftar Pembayaran</Text>
      </View>

      {/* List Pembayaran */}
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {dummyPayments.map((item, index) => (
          <View key={index} style={styles.card}>
            <Text style={styles.bulan}>{item.bulan}</Text>
            <Text style={styles.jumlah}>{item.jumlah}</Text>
            <Text
              style={[
                styles.status,
                item.status === "Lunas" ? styles.lunas : styles.belum,
              ]}
            >
              {item.status}
            </Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F3F4F6" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
    backgroundColor: "#FFFFFF",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 3,
    marginBottom: 10,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
  },
  backButton: { marginRight: 16, padding: 6 },
  title: { fontSize: 20, fontWeight: "700", color: "#1E293B" },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 20 },
  card: {
    backgroundColor: "#FFFFFF",
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  bulan: { fontSize: 16, fontWeight: "600", color: "#64748B", marginBottom: 4 },
  jumlah: { fontSize: 18, fontWeight: "700", color: "#1E293B", marginBottom: 4 },
  status: { fontSize: 14, fontWeight: "600" },
  lunas: { color: "#16A34A" },
  belum: { color: "#DC2626" },
});
