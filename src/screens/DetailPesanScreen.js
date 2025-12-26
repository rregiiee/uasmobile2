import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useUser } from "../context/UserContext";
import { useTheme } from "../context/ThemeContext";
import Toast from "react-native-toast-message";
export default function DetailPesanScreen({ navigation, route }) {
  const { theme } = useTheme();
  const { userData } = useUser();
  const { pesanId } = route.params;
  
  const [pesan, setPesan] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPesan();
  }, []);

  const loadPesan = async () => {
    try {
      const storageKey = `pesan_${userData.nim}`;
      const stored = await AsyncStorage.getItem(storageKey);
      if (stored) {
        const pesanList = JSON.parse(stored);
        const foundPesan = pesanList.find(p => p.id === pesanId);
        
        if (foundPesan) {
          setPesan(foundPesan);
          
          // Tandai sebagai sudah dibaca
          if (!foundPesan.dibaca) {
            const updatedList = pesanList.map(p => {
              if (p.id === pesanId) {
                return { ...p, dibaca: true };
              }
              return p;
            });
            await AsyncStorage.setItem(storageKey, JSON.stringify(updatedList));
          }
        }
      }
    } catch (error) {
      console.error("Error loading pesan:", error);
    } finally {
      setLoading(false);
    }
  };
const hapusPesan = () => {
  Alert.alert(
    "Hapus Pesan",
    `Yakin ingin menghapus pesan "${pesan.judul}"?`,
    [
      { text: "Batal", style: "cancel" },
      {
        text: "Hapus",
        style: "destructive",
        onPress: async () => {
          try {
            const storageKey = `pesan_${userData.nim}`;
            const stored = await AsyncStorage.getItem(storageKey);
            if (stored) {
              const pesanList = JSON.parse(stored);
              const newList = pesanList.filter(p => p.id !== pesanId);
              await AsyncStorage.setItem(storageKey, JSON.stringify(newList));
              
              // 🔥 TOAST SUKSES HAPUS
              Toast.show({
                type: "success",
                text1: "Berhasil",
                text2: "Pesan berhasil dihapus",
                visibilityTime: 2000,
              });
              
              // Navigasi setelah toast
              setTimeout(() => {
                navigation.goBack();
              }, 1000);
            }
          } catch (error) {
            console.error("Error deleting pesan:", error);
            Toast.show({
              type: "error",
              text1: "Gagal",
              text2: "Gagal menghapus pesan",
            });
          }
        },
      },
    ]
  );
};

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <Text style={{ color: theme.colors.text }}>Memuat...</Text>
      </View>
    );
  }

  if (!pesan) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <Text style={{ color: theme.colors.text }}>Pesan tidak ditemukan</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="chevron-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: theme.colors.text }]}>Detail Pesan</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity
            onPress={() => navigation.navigate("EditPesan", { pesanId })}
            style={styles.actionButton}
          >
            <Ionicons name="pencil" size={22} color={theme.colors.primary} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={hapusPesan}
            style={styles.actionButton}
          >
            <Ionicons name="trash" size={22} color="#F44336" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={[styles.pesanContainer, { backgroundColor: theme.colors.card }]}>
          <View style={styles.pesanHeader}>
            <Text style={[styles.judul, { color: theme.colors.text }]}>
              {pesan.judul}
            </Text>
            {!pesan.dibaca && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>BARU</Text>
              </View>
            )}
          </View>

          <View style={styles.metaInfo}>
            
           
               
<View style={styles.metaItem}>
  <Ionicons name="person-outline" size={14} color={theme.colors.textSecondary} />
  <Text style={[styles.metaText, { color: theme.colors.textSecondary }]}>
    Dari: {pesan.dari || pesan.dibuatOleh}
  </Text>
</View>
              
        
            
            <View style={styles.metaItem}>
              <Ionicons name="time" size={14} color={theme.colors.textSecondary} />
              <Text style={[styles.metaText, { color: theme.colors.textSecondary }]}>
                {pesan.waktu}
              </Text>
            </View>
            
            <View style={styles.metaItem}>
              <Ionicons name="eye" size={14} color={theme.colors.textSecondary} />
              <Text style={[styles.metaText, { color: theme.colors.textSecondary }]}>
                {pesan.dibaca ? "Sudah dibaca" : "Belum dibaca"}
              </Text>
            </View>
          </View>

          <View style={styles.separator} />

          <Text style={[styles.isi, { color: theme.colors.text }]}>
            {pesan.isi}
          </Text>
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
  title: { fontSize: 20, fontWeight: "700", flex: 1, textAlign: "center" },
  headerActions: {
    flexDirection: "row",
  },
  actionButton: {
    padding: 8,
    marginLeft: 10,
  },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 30 },
  pesanContainer: {
    padding: 24,
    borderRadius: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  pesanHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  judul: {
    fontSize: 22,
    fontWeight: "700",
    flex: 1,
    marginRight: 12,
  },
  badge: {
    backgroundColor: "#FF9800",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    color: "white",
    fontSize: 12,
    fontWeight: "bold",
  },
  metaInfo: {
    marginBottom: 20,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  metaText: {
    fontSize: 14,
    marginLeft: 8,
  },
  separator: {
    height: 1,
    backgroundColor: "#E0E0E0",
    marginVertical: 16,
  },
  isi: {
    fontSize: 16,
    lineHeight: 24,
  },
});