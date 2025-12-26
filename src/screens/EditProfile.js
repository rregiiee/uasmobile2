import React, { useState } from "react";
import { View, Text, TouchableOpacity, Image, StyleSheet, Alert } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { doc, updateDoc } from "firebase/firestore";
import { storage, db } from "../firebase"; // pastikan exported
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useUser } from "../context/UserContext";


// Dengan ini:
export default function EditProfile({ navigation }) {
  const { userData } = useUser(); // Gunakan context
  const [uploading, setUploading] = useState(false);
  const [localUri, setLocalUri] = useState(userData.foto ?? null);
const { updateUserData } = useUser();

  const pickImage = async () => {
    // minta permission
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission denied", "Kita perlu akses galeri untuk memilih foto.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });

    if (result.canceled) return;
    const uri = result.assets[0].uri;
    setLocalUri(uri);
    await uploadImage(uri);
  };

  const uploadImage = async (uri) => {
    try {
      setUploading(true);

      // convert uri -> blob
      const response = await fetch(uri);
      const blob = await response.blob();

      // buat path unik: misal profile_pics/{nim}_{timestamp}.jpg
      const filename = `profile_pics/${userData.nim}_${Date.now()}.jpg`;
      const storageRef = ref(storage, filename);

      // upload bytes
      await uploadBytes(storageRef, blob);
// Update context
const updatedUserData = {
  ...userData,
  foto: base64Image
};
await updateUserData(updatedUserData);

      // dapatkan downloadURL
      const downloadURL = await getDownloadURL(storageRef);

      // update Firestore user doc (anggap id doc = userData.nim)
      const userDocRef = doc(db, "users", userData.nim);
      await updateDoc(userDocRef, { foto: downloadURL });

      // update local AsyncStorage (jika kamu simpan userData)
      try {
        const stored = await AsyncStorage.getItem("userData");
        if (stored) {
          const parsed = JSON.parse(stored);
          const updated = { ...parsed, foto: downloadURL };
          await AsyncStorage.setItem("userData", JSON.stringify(updated));
          // Update context agar Dashboard dan ProfileScreen langsung terupdate
await updateUserData({
  nim,
  nama: nama.trim(),
  email: email.trim(),
  jurusan,
  foto: foto || null,
});

        }
      } catch (e) {
        console.log("AsyncStorage update error:", e);
      }

      // update navigation params supaya Dashboard segera pakai foto baru
      navigation.setParams({ userData: { ...userData, foto: downloadURL } });

      Alert.alert("Sukses", "Foto profil berhasil di-upload.");
    } catch (err) {
      console.log("Upload error:", err);
      Alert.alert("Error", "Gagal upload foto. Coba lagi.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Edit Profil</Text>

      <View style={styles.preview}>
        <Image
          source={{ uri: localUri ?? "https://i.pravatar.cc/150?img=3" }}
          style={styles.avatar}
        />
      </View>

      <TouchableOpacity style={styles.button} onPress={pickImage} disabled={uploading}>
        <Text style={styles.buttonText}>{uploading ? "Uploading..." : "Ganti Foto Profil"}</Text>
      </TouchableOpacity>

      <TouchableOpacity style={[styles.button, styles.cancel]} onPress={() => navigation.goBack()}>
        <Text style={styles.buttonText}>Kembali</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: "#F8FAFC" },
  title: { fontSize: 20, fontWeight: "700", marginBottom: 20 },
  preview: { alignItems: "center", marginVertical: 20 },
  avatar: { width: 140, height: 140, borderRadius: 70, borderWidth: 2, borderColor: "#E2E8F0" },
  button: { backgroundColor: "#3B82F6", padding: 14, borderRadius: 8, alignItems: "center", marginTop: 12 },
  buttonText: { color: "#fff", fontWeight: "600" },
  cancel: { backgroundColor: "#94A3B8" },
});
