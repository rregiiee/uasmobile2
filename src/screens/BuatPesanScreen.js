import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  ScrollView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useUser } from "../context/UserContext";
import { useTheme } from "../context/ThemeContext";
import Toast from "react-native-toast-message";
export default function BuatPesanScreen({ navigation }) {
  const { theme } = useTheme();
  const { userData } = useUser();
  const [dari, setDari] = useState(""); // 🔥 KOSONG AWALNYA
  const [judul, setJudul] = useState("");
  const [isi, setIsi] = useState("");
  const [loading, setLoading] = useState(false);

  const generateId = () => {
    return Date.now().toString() + Math.random().toString(36).substr(2, 9);
  };

  const formatWaktu = () => {
    const now = new Date();
    return now.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };
const simpanPesan = async () => {
  if (!judul.trim() || !isi.trim()) {
    Toast.show({
      type: "error",
      text1: "Peringatan",
      text2: "Judul dan isi pesan tidak boleh kosong",
    });
    return;
  }

  setLoading(true);
  try {
    const newPesan = {
      id: generateId(),
       dari: dari.trim(), // 🔥 PASTIKAN INI ADA
      judul: judul.trim(),
      isi: isi.trim(),
      waktu: formatWaktu(),
      dibaca: false,
      dibuatOleh: userData.nama,
      nimPembuat: userData.nim,
    };

    const storageKey = `pesan_${userData.nim}`;
    const existing = await AsyncStorage.getItem(storageKey);
    const pesanList = existing ? JSON.parse(existing) : [];
    
    pesanList.unshift(newPesan);
    await AsyncStorage.setItem(storageKey, JSON.stringify(pesanList));

    // 🔥 TOAST SUKSES
    Toast.show({
      type: "success",
      text1: "Berhasil!",
      text2: "Pesan baru berhasil dibuat",
      visibilityTime: 2000,
    });

    // Navigasi setelah toast
    setTimeout(() => {
      navigation.goBack();
    }, 1000);
    
  } catch (error) {
    console.error("Error saving pesan:", error);
    Toast.show({
      type: "error",
      text1: "Gagal",
      text2: "Gagal menyimpan pesan",
    });
  } finally {
    setLoading(false);
  }
};

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="chevron-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: theme.colors.text }]}>Buat Pesan Baru</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.formContainer}>
            <Text style={[styles.label, { color: theme.colors.text }]}>Pesan Dari</Text>
<TextInput
  style={[
    styles.input,
    { 
      backgroundColor: theme.colors.card,
      color: theme.colors.text,
      borderColor: theme.colors.border
    }
  ]}
  value={dari}
  onChangeText={setDari}
  placeholder="Misal: Rektor, Dekan, Dosen, dll"
  placeholderTextColor={theme.colors.textSecondary}
  maxLength={50}
/>
          <Text style={[styles.label, { color: theme.colors.text }]}>Judul Pesan</Text>
          <TextInput
            style={[
              styles.input,
              styles.inputJudul,
              { 
                backgroundColor: theme.colors.card,
                color: theme.colors.text,
                borderColor: theme.colors.border
              }
            ]}
            value={judul}
            onChangeText={setJudul}
            placeholder="Masukkan judul pesan"
            placeholderTextColor={theme.colors.textSecondary}
            maxLength={100}
          />

          <Text style={[styles.label, { color: theme.colors.text }]}>Isi Pesan</Text>
          <TextInput
            style={[
              styles.input,
              styles.inputIsi,
              { 
                backgroundColor: theme.colors.card,
                color: theme.colors.text,
                borderColor: theme.colors.border
              }
            ]}
            value={isi}
            onChangeText={setIsi}
            placeholder="Tulis isi pesan di sini..."
            placeholderTextColor={theme.colors.textSecondary}
            multiline
            textAlignVertical="top"
            numberOfLines={8}
            maxLength={1000}
          />

          <View style={styles.charCounter}>
            <Text style={{ color: theme.colors.textSecondary }}>
              {isi.length}/1000 karakter
            </Text>
          </View>

          <TouchableOpacity
            style={[
              styles.simpanButton,
              { backgroundColor: theme.colors.primary },
              loading && styles.buttonDisabled
            ]}
            onPress={simpanPesan}
            disabled={loading}
          >
            <Text style={styles.simpanText}>
              {loading ? "Menyimpan..." : "Simpan Pesan"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.batalButton, { borderColor: theme.colors.border }]}
            onPress={() => navigation.goBack()}
            disabled={loading}
          >
            <Text style={[styles.batalText, { color: theme.colors.text }]}>Batal</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
  },
  backButton: { padding: 8 },
  title: { fontSize: 20, fontWeight: "700" },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 30 },
  formContainer: { marginTop: 10 },
  label: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 8,
    marginTop: 16,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
  },
  inputJudul: {
    height: 56,
  },
  inputIsi: {
    minHeight: 200,
    textAlignVertical: "top",
  },
  charCounter: {
    alignItems: "flex-end",
    marginTop: 8,
    marginBottom: 24,
  },
  simpanButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 12,
  },
  simpanText: {
    color: "white",
    fontWeight: "600",
    fontSize: 16,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  batalButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    borderWidth: 1,
  },
  batalText: {
    fontWeight: "600",
    fontSize: 16,
  },
});