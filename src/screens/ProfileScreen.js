import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  Image,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
} from "react-native";
import { Picker } from "@react-native-picker/picker";
import * as ImagePicker from "expo-image-picker";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { doc, updateDoc } from "firebase/firestore";
import { storage, db } from "../firebase";
import Toast from "react-native-toast-message";
import { Ionicons } from "@expo/vector-icons";

import { useUser } from "../context/UserContext"; // Import context
// Di bagian import atas file ProfileScreen.js
import AsyncStorage from "@react-native-async-storage/async-storage"; // 🔥 TAMBAHKAN INI!
const ProfileItem = ({ label, value }) => (
  <View style={styles.item}>
    <Text style={styles.label}>{label}</Text>
    <Text style={styles.value}>{value}</Text>
  </View>
);

export default function ProfileScreen({ navigation, route }) {
  // Gunakan context instead of route params
  const { userData, updateUserData } = useUser();
const [alamat, setAlamat] = useState(userData?.alamat || "");
  const [kelas, setKelas] = useState(userData?.kelas || "");
  const [isEdit, setIsEdit] = useState(false);
  const [nim, setNim] = useState(userData?.nim || "");
  const [nama, setNama] = useState(userData?.nama || "");
  const [email, setEmail] = useState(userData?.email || "");
  const [jurusan, setJurusan] = useState(userData?.jurusan || "");
  const [foto, setFoto] = useState(userData?.foto || null);
  const [isLoading, setIsLoading] = useState(false);
const [jenisAkun, setJenisAkun] = useState(userData?.jenisAkun || "");

  // Update state when userData changes
   useEffect(() => {
    if (userData) {
      setNim(userData.nim || "");
      setNama(userData.nama || "");
      setEmail(userData.email || "");
      setJurusan(userData.jurusan || "");
      setFoto(userData.foto || null);
      // 🔥 UPDATE STATE BARU
      setAlamat(userData.alamat || "");
      setKelas(userData.kelas || "");
          setJenisAkun(userData.jenisAkun || "");
    }
  }, [userData]);

  // Request permission untuk akses galeri
  useEffect(() => {
    (async () => {
      const { status } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Izin Diperlukan",
          "Akses galeri diperlukan untuk mengubah foto profil."
        );
      }
    })();
  }, []);
  // Fungsi untuk memilih gambar dari galeri
  const pickImage = async () => {
    try {
      // Request permission jika belum
      const { status } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (status !== "granted") {
        Alert.alert(
          "Izin diperlukan",
          "Akses galeri diperlukan untuk mengubah foto profil."
        );
        return;
      }

      // Versi paling simple
      const result = await ImagePicker.launchImageLibraryAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 1,
      });

      console.log("Picker result:", result);

      if (
        result.canceled === false &&
        result.assets &&
        result.assets.length > 0
      ) {
        const uri = result.assets[0].uri;
        console.log("Selected image URI:", uri);
        await uploadImage(uri);
      }
    } catch (error) {
      console.error("Error in pickImage:", error);
      Toast.show({
        type: "error",
        text1: "Error",
        text2: "Gagal membuka galeri: " + error.message,
      });
    }
  };
  // Fungsi untuk mengupload gambar ke Firebase Storage// Fungsi untuk mengupload gambar (Dengan Base64)
  const uploadImage = async (uri) => {
    try {
      if (!nim) {
        Toast.show({
          type: "error",
          text1: "Error",
          text2: "NIM tidak ditemukan",
        });
        return;
      }

      setIsLoading(true);

      console.log("Image URI:", uri);

      // Convert to base64
      const response = await fetch(uri);
      const blob = await response.blob();

      const reader = new FileReader();
      const base64Promise = new Promise((resolve) => {
        reader.onloadend = () => resolve(reader.result);
        reader.readAsDataURL(blob);
      });

      const base64Image = await base64Promise;

      // 1. Update state
      setFoto(base64Image);

      // 2. Update Firestore
      const userRef = doc(db, "users", nim);
      await updateDoc(userRef, {
        foto: base64Image,
      });

      // 3. Update data
      const updatedUserData = {
        ...userData,
        foto: base64Image,
      };

      // 🔥 4. MANUAL UPDATE ASYNCSTORAGE
      const userKey = `userData_${nim}`;
      await AsyncStorage.setItem(userKey, JSON.stringify(updatedUserData));
      await AsyncStorage.setItem("currentActiveUser", nim);

      // 5. Update Context
      await updateUserData(updatedUserData);

      Toast.show({
        type: "success",
        text1: "Berhasil",
        text2: "Foto profil berhasil diubah",
      });
    } catch (error) {
      console.error("Error uploading image:", error);
      Toast.show({
        type: "error",
        text1: "Gagal mengunggah",
        text2: error.message || "Terjadi kesalahan",
      });
    } finally {
      setIsLoading(false);
    }
  };

const handleSave = async () => {
    try {
      if (!nama.trim() || !email.trim() || !jurusan || !alamat.trim()) {
        Toast.show({
          type: "error",
          text1: "Data tidak lengkap",
          text2: "Harap isi semua field",
          visibilityTime: 2000,
        });
        return;
      }

      setIsLoading(true);

      // 1. Update Firestore
     const userRef = doc(db, "users", nim);
      await updateDoc(userRef, {
        nama: nama.trim(),
        email: email.trim(),
        jurusan,
        alamat: alamat.trim(), // 🔥 TAMBAHKAN ALAMAT
        foto: foto || null,
        // KELAS TIDAK DIUPDATE KARENA READ-ONLY
      });


      // 2. Data yang akan disimpan
       const updatedUserData = {
        nim,
        nama: nama.trim(),
        email: email.trim(),
        jurusan,
        alamat: alamat.trim(), // 🔥 TAMBAHKAN ALAMAT
        kelas: kelas, // 🔥 TAMBAHKAN KELAS (dari state, tidak diubah)
          jenisAkun: jenisAkun, // 🔥 TAMBAHKAN JENIS AKUN
        foto: foto || null,
        
      };

      // 🔥 3. MANUAL UPDATE ASYNCSTORAGE (BACKUP)
      const userKey = `userData_${nim}`;
      await AsyncStorage.setItem(userKey, JSON.stringify(updatedUserData));
      await AsyncStorage.setItem("currentActiveUser", nim);

      // 4. Update Context
      await updateUserData(updatedUserData);

      Toast.show({
        type: "success",
        text1: "Berhasil",
        text2: "Profil berhasil diperbarui",
      });

      setIsEdit(false);
    } catch (error) {
      console.error("Error saving profile:", error);
      Toast.show({
        type: "error",
        text1: "Gagal menyimpan",
        text2: "Terjadi kesalahan saat menyimpan perubahan",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* Back Button */}
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => navigation.goBack()}
      >
        <Ionicons name="chevron-back" size={24} color="#333" />
      </TouchableOpacity>

      <Text style={styles.title}>Profil Saya</Text>

      {/* Foto Profil */}
      <View style={styles.avatarContainer}>
        <Image
          source={{
            uri:
              foto && foto.startsWith("data:image")
                ? foto // Base64 image
                : foto || "https://i.pravatar.cc/150?img=3", // URL atau default
          }}
          style={styles.avatar}
        />
        {isEdit && (
          <TouchableOpacity
            style={styles.editPhotoButton}
            onPress={pickImage}
            disabled={isLoading}
          >
            <Ionicons name="camera-outline" size={20} color="#fff" />
          </TouchableOpacity>
        )}
      </View>

      {/* View Mode */}
      {!isEdit ? (
        <View style={styles.card}>
          <ProfileItem label="NIM" value={nim} />
          <ProfileItem label="Nama" value={nama} />
          <ProfileItem label="Email" value={email} />
          <ProfileItem label="Jurusan" value={jurusan} />
          <ProfileItem label="Alamat" value={alamat || "-"} />
      <ProfileItem label="Kelas" value={kelas || "-"} />
          <ProfileItem label="Jenis Akun" value={jenisAkun || "-"} />

          <TouchableOpacity
            style={styles.editButton}
            onPress={() => setIsEdit(true)}
          >
            <Text style={styles.editText}>Edit Profil</Text>
          </TouchableOpacity>
        </View>
      ) : (
        // Edit Mode
        <>
          <TextInput
            style={[styles.input, styles.readonly]}
            value={nim}
            editable={false}
            placeholder="NIM"
          />
          <TextInput
            style={styles.input}
            value={nama}
            onChangeText={setNama}
            placeholder="Nama Lengkap"
          />
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="Email"
            keyboardType="email-address"
            autoCapitalize="none"
          />
     {/* 🔥 TAMBAHKAN INPUT ALAMAT */}
      <TextInput
        style={[styles.input, styles.textArea]}
        value={alamat}
        onChangeText={setAlamat}
        placeholder="Alamat Lengkap"
        multiline={true}
        numberOfLines={3}
        textAlignVertical="top"
      />
          <View style={styles.dropdown}>
            <Picker selectedValue={jurusan} onValueChange={setJurusan}>
              <Picker.Item label="Pilih Jurusan" value="" />
              <Picker.Item label="Sistem Informasi" value="Sistem Informasi" />
              <Picker.Item label="Bisnis Digital" value="Bisnis Digital" />
              <Picker.Item
                label="Komputerisasi Akuntansi"
                value="Komputerisasi Akuntansi"
              />
            </Picker>
          </View>
  {/* 🔥 KELAS (READ-ONLY seperti NIM) */}
  <TextInput
    style={[styles.input, styles.readonly]}
    value={kelas || "Belum diatur"}
    editable={false}
    placeholder="Kelas"
  />
    {/* 🔥 JENIS AKUN (READ-ONLY) */}
    <TextInput
      style={[styles.input, styles.readonly]}
      value={jenisAkun || "Belum diatur"}
      editable={false}
      placeholder="Jenis Akun"
    />
    
          <TouchableOpacity
            style={[styles.button, isLoading && styles.buttonDisabled]}
            onPress={handleSave}
            disabled={isLoading}
          >
            <Text style={styles.buttonText}>
              {isLoading ? "Menyimpan..." : "Simpan Perubahan"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.cancelButton}
            onPress={() => setIsEdit(false)}
            disabled={isLoading}
          >
            <Text style={styles.cancelText}>Batal</Text>
          </TouchableOpacity>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 40,
  },
  backButton: {
    position: "absolute",
    top: 40,
    left: 20,
    zIndex: 10,
    padding: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 30,
    color: "#1E293B",
  },
  avatarContainer: {
    alignItems: "center",
    marginBottom: 30,
  },
  avatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 3,
    borderColor: "#E2E8F0",
  },
  editPhotoButton: {
    position: "absolute",
    bottom: 0,
    right: "35%",
    backgroundColor: "#2563EB",
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: "#F8FAFC",
  },
  card: {
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 16,
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
  },
  item: {
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
    paddingBottom: 12,
  },
  label: {
    color: "#64748B",
    fontSize: 13,
    marginBottom: 4,
  },
  value: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1E293B",
  },
  editButton: {
    marginTop: 20,
    backgroundColor: "#2563EB",
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  editText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
  input: {
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    fontSize: 16,
  },
  readonly: {
    backgroundColor: "#F8FAFC",
    color: "#64748B",
  },
  dropdown: {
    backgroundColor: "#fff",
    borderRadius: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    overflow: "hidden",
  },
  button: {
    backgroundColor: "#2563EB",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 12,
  },
  buttonDisabled: {
    backgroundColor: "#93C5FD",
  },
  buttonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
  cancelButton: {
    padding: 16,
    alignItems: "center",
  },
  cancelText: {
    color: "#EF4444",
    fontWeight: "600",
    fontSize: 16,
  },
});
