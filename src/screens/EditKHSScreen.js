import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Toast from "react-native-toast-message";
export default function EditKHSScreen({ route, navigation }) {
  const { userData, item, index } = route.params;

  const [nama, setNama] = useState(item.nama);
  const [sks, setSks] = useState(item.sks.toString());
  const [nilai, setNilai] = useState(item.nilai);

  const saveEdit = async () => {
    const key = `khsData_${userData.nim}`;
    const stored = await AsyncStorage.getItem(key);
    let current = stored ? JSON.parse(stored) : [];

    current[index] = { nama, sks: parseInt(sks), nilai };
    await AsyncStorage.setItem(key, JSON.stringify(current));
// Setelah berhasil edit data
Toast.show({
  type: "success",
  text1: "Berhasil",
  text2: "Data KHS berhasil diubah",
  visibilityTime: 2000,
});

   
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Edit Mata Kuliah</Text>

      <TextInput value={nama} style={styles.input} onChangeText={setNama} />
      <TextInput value={sks} keyboardType="numeric" style={styles.input} onChangeText={setSks} />
      <TextInput value={nilai} style={styles.input} onChangeText={setNilai} />

      <TouchableOpacity style={styles.saveButton} onPress={saveEdit}>
        <Text style={styles.saveText}>Simpan Perubahan</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  title: { fontSize: 20, marginBottom: 20, fontWeight: "600" },
  input: { borderWidth: 1, padding: 10, borderRadius: 6, marginBottom: 12 },
  saveButton: { backgroundColor: "#007bff", padding: 12, alignItems: "center", borderRadius: 6 },
  saveText: { color: "white", fontWeight: "bold" },
});
