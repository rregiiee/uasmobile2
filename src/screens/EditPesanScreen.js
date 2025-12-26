import React, { useState, useEffect } from "react";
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
export default function EditPesanScreen({ navigation, route }) {
  const { theme } = useTheme();
  const { userData } = useUser();
  const { pesanId } = route.params;
  const [dari, setDari] = useState("");
  const [judul, setJudul] = useState("");
  const [isi, setIsi] = useState("");
  const [loading, setLoading] = useState(false);
  const [originalPesan, setOriginalPesan] = useState(null);

  useEffect(() => {
    loadPesan();
  }, []);

  const loadPesan = async () => {
    try {
      const storageKey = `pesan_${userData.nim}`;
      const stored = await AsyncStorage.getItem(storageKey);
      if (stored) {
        const pesanList = JSON.parse(stored);
        const pesan = pesanList.find(p => p.id === pesanId);
        if (pesan) {
          setOriginalPesan(pesan);
           setDari(pesan.dari || ""); // 🔥 LOAD FIELD DARI
          setJudul(pesan.judul);
          setIsi(pesan.isi);
        }
      }
    } catch (error) {
      console.error("Error loading pesan:", error);
    }
  };
const updatePesan = async () => {
  if (!judul.trim() || !isi.trim()) {
    Toast.show({
      type: "error",
      text1: "Peringatan",
      text2: "Judul dan isi pesan tidak boleh kosong",
    });
    return;
  }

  if (judul === originalPesan.judul && isi === originalPesan.isi) {
    Toast.show({
      type: "info",
      text1: "Tidak ada perubahan",
      text2: "Tidak ada perubahan yang disimpan",
    });
    return;
  }

  setLoading(true);
  try {
    const storageKey = `pesan_${userData.nim}`;
    const stored = await AsyncStorage.getItem(storageKey);
    if (stored) {
      const pesanList = JSON.parse(stored);
      const updatedList = pesanList.map(p => {
        if (p.id === pesanId) {
          return {
            ...p,
            judul: judul.trim(),
            isi: isi.trim(),
            waktu: new Date().toLocaleDateString("id-ID", {
              day: "2-digit",
              month: "short",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            }),
          };
        }
        return p;
      });

      await AsyncStorage.setItem(storageKey, JSON.stringify(updatedList));

      // 🔥 TOAST SUKSES EDIT
      Toast.show({
        type: "success",
        text1: "Berhasil!",
        text2: "Pesan berhasil diperbarui",
        visibilityTime: 2000,
      });

      // Navigasi setelah toast
      setTimeout(() => {
        navigation.goBack();
      }, 1000);
    }
  } catch (error) {
    console.error("Error updating pesan:", error);
    Toast.show({
      type: "error",
      text1: "Gagal",
      text2: "Gagal memperbarui pesan",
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
        <Text style={[styles.title, { color: theme.colors.text }]}>Edit Pesan</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {originalPesan && (
          <View style={styles.formContainer}>
            
// Di form (sebelum judul):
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
              onPress={updatePesan}
              disabled={loading}
            >
              <Text style={styles.simpanText}>
                {loading ? "Memperbarui..." : "Simpan Perubahan"}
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
        )}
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