import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, TouchableOpacity, FlatList } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { useCallback } from "react";
import Toast from "react-native-toast-message";
import { useUser } from "../context/UserContext"; // 🔥 TAMBAHKAN INI

export default function KHSScreen({ navigation, route }) {
 const { userData } = useUser(); // 🔥 PAKAI CONTEXT, BUKAN ROUTE PARAMS
  const [khsList, setKhsList] = useState([]);
  const [ip, setIp] = useState(0);
useFocusEffect(
  useCallback(() => {
    const loadData = async () => {
      const key = `khsData_${userData.nim}`;
      const stored = await AsyncStorage.getItem(key);

      if (stored) {
        const parsed = JSON.parse(stored);
        setKhsList(parsed);
        hitungIP(parsed);
      }
    };

    loadData();
  }, [])
);

const handleDelete = async (index) => {
  const key = `khsData_${userData.nim}`;
  const stored = await AsyncStorage.getItem(key);
  let current = stored ? JSON.parse(stored) : [];

  current.splice(index, 1); // hapus data sesuai index

  await AsyncStorage.setItem(key, JSON.stringify(current));
// Setelah berhasil hapus data
Toast.show({
  type: "success",
  text1: "Berhasil",
  text2: "Data KHS berhasil dihapus",
  visibilityTime: 2000,
});

  setKhsList([...current]); // penting! trigger re-render
  hitungIP(current);
};


  const hitungIP = (data) => {
    if (data.length === 0) return setIp(0);

    const konversi = { A: 4, B: 3, C: 2, D: 1 };
    let totalNilai = 0;
    let totalSKS = 0;

    data.forEach((item) => {
      totalNilai += konversi[item.nilai] * item.sks;
      totalSKS += item.sks;
    });

    setIp((totalNilai / totalSKS).toFixed(2));
  };

  return (
    
    <View style={styles.container}>
      <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
        <Ionicons name="chevron-back" size={24} color="#000000ff" />
      </TouchableOpacity>
      <Text style={styles.title}>Kartu Hasil Studi</Text>

      
      <View style={[styles.ipBox, ip >= 3.5 ? styles.cumlaudeBox : styles.normalBox]}>
        <Text style={styles.ipText}>IP Semester: {ip}</Text>
        {ip >= 3.5 ? (
          <Text style={styles.cumlaudeText}> Selamat! Kamu Cumlaude! Pertahankan! </Text>
        ) : (
          <Text style={styles.normalText}>Semangat terus yaa! Kamu pasti bisa!</Text>
        )}
      </View>

      {/* HEADER TABEL */}
      <View style={styles.tableHeader}>
        <Text style={[styles.headerCell, { flex: 2 }]}>Mata Kuliah</Text>
        <Text style={styles.headerCell}>SKS</Text>
        <Text style={styles.headerCell}>Nilai</Text>
               <Text style={styles.headerCell}>Aksi</Text>
      </View>

     <FlatList
  data={khsList}
  keyExtractor={(item, index) => index.toString()}
renderItem={({ item, index }) => (
  <View style={styles.row}>
    <Text style={[styles.cell, { flex: 2 }]}>{item.nama}</Text>
    <Text style={styles.cell}>{item.sks}</Text>
    <Text style={styles.cell}>{item.nilai}</Text>

    {/* Kolom aksi */}
    <View style={styles.actionCell}>
      <TouchableOpacity onPress={() => navigation.navigate("EditKHSScreen", { userData, index, item })}>
        <Ionicons name="create-outline" size={20} color="#007bff" style={{ marginRight: 12 }} />
      </TouchableOpacity>

      <TouchableOpacity onPress={() => handleDelete(index)}>
        <Ionicons name="trash-outline" size={20} color="#d11a2a" />
      </TouchableOpacity>
    </View>
  </View>
)}

/>


      <TouchableOpacity
        style={styles.addButton}
        onPress={() => navigation.navigate("AddKHSForm", { userData })} // ⬅️ Kirim userData ke form
      >
        <Text style={styles.addText}>+ Tambah Mata Kuliah</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: "#F8FAFC" },
  title: { fontSize: 22, fontWeight: "600", marginBottom: 10, marginTop: 50,color: "#1E293B" },

  ipBox: { padding: 14, borderRadius: 8, marginVertical: 12 },
  cumlaudeBox: { backgroundColor: "#D9F7FF", borderLeftWidth: 5, borderLeftColor: "#0077b6" },
  normalBox: { backgroundColor: "#FFE8D9", borderLeftWidth: 5, borderLeftColor: "#b85c00" },
  ipText: { fontSize: 18, fontWeight: "bold", color: "#0F172A" },
  cumlaudeText: { color: "#0077b6", marginTop: 5 },
  normalText: { color: "#b85c00", marginTop: 5 },

  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#1E293B",
    paddingVertical: 10,
    borderRadius: 6,
    marginTop: 10,
  },
  headerCell: {
    flex: 1,
    textAlign: "center",
    fontWeight: "700",
    color: "white",
  },
  backButton: { position: "absolute", top: 25, left: 20, padding: 6 },
  row: {
    flexDirection: "row",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderColor: "#CBD5E1",
  },
  cell: { flex: 1, textAlign: "center", color: "#0F172A" },

  addButton: {
    backgroundColor: "#007bff",
    padding: 12,
    borderRadius: 6,
    alignItems: "center",
    marginTop: 15,
  },
  actionCell: {
  flex: 1,
  flexDirection: "row",
  justifyContent: "center",
  alignItems: "center",
},

  addText: { color: "white", fontWeight: "bold" },
});
