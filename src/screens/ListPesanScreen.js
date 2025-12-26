import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useUser } from "../context/UserContext";
import { useTheme } from "../context/ThemeContext";
import Toast from "react-native-toast-message";
export default function ListPesanScreen({ navigation }) {
  const { theme } = useTheme();
  const { userData } = useUser();
  const [pesanList, setPesanList] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadPesan = async () => {
    try {
      const storageKey = `pesan_${userData.nim}`;
      const stored = await AsyncStorage.getItem(storageKey);
      if (stored) {
        const parsed = JSON.parse(stored);
        setPesanList(parsed);
      } else {
        setPesanList([]);
      }
    } catch (error) {
      console.error("Error loading pesan:", error);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadPesan();
    }, [userData?.nim])
  );

  // Tambah import Toast
const hapusPesan = (index) => {
  console.log("🔄 Index yang akan dihapus:", index);
  
  // Hapus langsung dari state
  const newList = [...pesanList];
  const pesanDihapus = newList.splice(index, 1)[0];
  
  // Update UI langsung
  setPesanList(newList);
  
  // Simpan ke AsyncStorage
  (async () => {
    try {
      const storageKey = `pesan_${userData.nim}`;
      await AsyncStorage.setItem(storageKey, JSON.stringify(newList));
      
      // Toast konfirmasi hapus
      Toast.show({
        type: "success",
        text1: "Berhasil",
        text2: `"${pesanDihapus.judul}" berhasil dihapus`,
        visibilityTime: 2000,
      });
      
    } catch (error) {
      console.error("❌ Error:", error);
      
      // Rollback jika gagal
      setPesanList(pesanList);
      
      Toast.show({
        type: "error",
        text1: "Gagal",
        text2: "Gagal menghapus pesan",
      });
    }
  })();
};

// Update onPress di action button:
<TouchableOpacity
  onPress={() => hapusPesan(item.id, item.judul)}
  style={styles.actionButton}
>
  <Ionicons name="trash" size={18} color="#F44336" />
</TouchableOpacity>
const renderPesan = ({ item, index }) => (
  <TouchableOpacity
    style={[
      styles.pesanCard,
      { 
        backgroundColor: theme.colors.card,
        borderLeftColor: item.dibaca ? "#4CAF50" : "#FF9800"
      }
    ]}
    onPress={() => navigation.navigate("DetailPesan", { pesanId: item.id })}
  >
    <View style={styles.pesanHeader}>
      <Text style={[styles.pesanJudul, { color: theme.colors.text }]}>
        {item.judul}
      </Text>
      {!item.dibaca && (
        <View style={styles.badgeBaru}>
          <Text style={styles.badgeText}>BARU</Text>
        </View>
      )}
    </View>
    
    <Text style={[styles.pesanIsi, { color: theme.colors.textSecondary }]} numberOfLines={2}>
      {item.isi}
    </Text>
    
    <View style={styles.pesanFooter}>
      <Text style={[styles.pesanWaktu, { color: theme.colors.textSecondary }]}>
        {item.waktu}
      </Text>

<Text style={[styles.pesanDari, { color: theme.colors.textSecondary }]}>
  Dari: {item.dari || userData.nama}
</Text>
      <View style={styles.actionButtons}>
        <TouchableOpacity
          onPress={() => navigation.navigate("EditPesan", { pesanId: item.id })}
          style={styles.actionButton}
        >
          <Ionicons name="pencil" size={18} color="#2196F3" />
        </TouchableOpacity>
        
        <TouchableOpacity
          onPress={() => hapusPesan(index)} // 🔥 INDEX DARI PARAMETER
          style={styles.actionButton}
        >
          <Ionicons name="trash" size={18} color="#F44336" />
        </TouchableOpacity>
      </View>
    </View>
  </TouchableOpacity>
);

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="chevron-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: theme.colors.text }]}>Pesan Saya</Text>
        <TouchableOpacity 
          onPress={() => navigation.navigate("BuatPesan")}
          style={styles.tambahButton}
        >
          <Ionicons name="add" size={24} color={theme.colors.primary} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.emptyState}>
          <Text style={{ color: theme.colors.textSecondary }}>Memuat...</Text>
        </View>
      ) : pesanList.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="chatbubble-outline" size={64} color={theme.colors.textSecondary} />
          <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
            Belum ada pesan
          </Text>
          <TouchableOpacity 
            style={[styles.btnBuatPesan, { backgroundColor: theme.colors.primary }]}
            onPress={() => navigation.navigate("BuatPesan")}
          >
            <Text style={styles.btnBuatText}>Buat Pesan Pertama</Text>
          </TouchableOpacity>
        </View>
      ) : (
     <FlatList
  data={pesanList}
  renderItem={({ item, index }) => renderPesan({ item, index })} // 🔥 PASS INDEX
  keyExtractor={(item) => item.id}
  contentContainerStyle={styles.listContainer}
/>
      )}

      {/* Stats */}
      {pesanList.length > 0 && (
        <View style={[styles.statsCard, { backgroundColor: theme.colors.card }]}>
          <Text style={[styles.statsText, { color: theme.colors.text }]}>
            Total: {pesanList.length} pesan • 
            Belum dibaca: {pesanList.filter(p => !p.dibaca).length}
          </Text>
        </View>
      )}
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
  tambahButton: { padding: 8 },
  listContainer: { paddingHorizontal: 20, paddingBottom: 20 },
  pesanCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderLeftWidth: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  pesanHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  pesanJudul: {
    fontSize: 16,
    fontWeight: "600",
    flex: 1,
  },
  badgeBaru: {
    backgroundColor: "#FF9800",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    marginLeft: 10,
  },
  badgeText: {
    color: "white",
    fontSize: 10,
    fontWeight: "bold",
  },
  pesanIsi: {
    fontSize: 14,
    marginBottom: 12,
    lineHeight: 20,
  },
  pesanFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  pesanWaktu: {
    fontSize: 12,
    fontStyle: "italic",
  },
  actionButtons: {
    flexDirection: "row",
  },
  actionButton: {
    padding: 6,
    marginLeft: 10,
  },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 40,
  },
  emptyText: {
    fontSize: 16,
    textAlign: "center",
    marginTop: 16,
    marginBottom: 24,
  },
  btnBuatPesan: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  btnBuatText: {
    color: "white",
    fontWeight: "600",
    fontSize: 16,
  },
  statsCard: {
    padding: 12,
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 10,
    alignItems: "center",
  },
  statsText: {
    fontSize: 14,
    fontWeight: "500",
  },
});