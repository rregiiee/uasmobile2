import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Toast from "react-native-toast-message";
import { Ionicons } from "@expo/vector-icons";
export default function AddKHSForm({ route, navigation }) {
  const { userData } = route.params; // ✅ terima data user
  const [nama, setNama] = useState("");
  const [sks, setSks] = useState("");
  const [nilai, setNilai] = useState("");

  const saveData = async () => {
    const storageKey = `khsData_${userData.nim}`; // ✅ key khusus per user
    const newData = { nama, sks: parseInt(sks), nilai };

    const stored = await AsyncStorage.getItem(storageKey);
    let current = stored ? JSON.parse(stored) : [];

    current.push(newData);
    await AsyncStorage.setItem(storageKey, JSON.stringify(current));
// Setelah berhasil tambah data
Toast.show({
  type: "success",
  text1: "Berhasil",
  text2: "Data KHS berhasil ditambahkan",
  visibilityTime: 2000,
});

    navigation.goBack();
  };

  return (
    <View style={styles.container}>
      
      <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
        <Ionicons name="chevron-back" size={24} color="#000000ff" />
      </TouchableOpacity>
      <Text style={styles.title}>Tambah Mata Kuliah</Text>

      <TextInput placeholder="Nama Mata Kuliah" style={styles.input} onChangeText={setNama} />
      <TextInput placeholder="SKS" keyboardType="numeric" style={styles.input} onChangeText={setSks} />
      <TextInput placeholder="Nilai (A/B/C/D)" style={styles.input} onChangeText={setNilai} />

      <TouchableOpacity style={styles.saveButton} onPress={saveData}>
        <Text style={styles.saveText}>Simpan</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  title: { fontSize: 20, marginBottom: 20,marginTop: 60, fontWeight: "600" },
  input: { borderWidth: 1, padding: 10, borderRadius: 6, marginBottom: 12 },
  saveButton: { backgroundColor: "#007bff", padding: 12, alignItems: "center", borderRadius: 6 },
    backButton: { position: "absolute", top: 25, left: 20, padding: 6 },
  saveText: { color: "white", fontWeight: "bold" },
});
