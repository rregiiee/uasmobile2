import React, { useState } from "react";
import { useFonts, Poppins_400Regular, Poppins_600SemiBold, Poppins_700Bold } from "@expo-google-fonts/poppins";
import { Ionicons } from "@expo/vector-icons";
import Toast from "react-native-toast-message";

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Picker,
} from "react-native";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { auth, db } from "../firebase";
import { doc, setDoc } from "firebase/firestore";

export default function RegisterScreen({ navigation }) {
  const [nim, setNim] = useState("");
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [jurusan, setJurusan] = useState("Sistem Informasi");
  const [alamat, setAlamat] = useState("");
  const [kelas, setKelas] = useState("Reguler");

  // alert state
  const [alertMsg, setAlertMsg] = useState("");
  const [alertType, setAlertType] = useState(""); // success / error
  const [alertVisible, setAlertVisible] = useState(false);

  const jurusanOptions = [
    "Sistem Informasi",
    "Bisnis Digital",
    "Komputerisasi Akuntansi",
  ];

  const kelasOptions = ["Reguler", "Non Reguler"];

  const showAlert = (msg, type = "success") => {
    Toast.show({
      type: type, // "success" atau "error"
      text1: msg,
      visibilityTime: 3000,
      position: "top",
    });
  };

  const handleRegister = async () => {
    if (!/^\d{9}$/.test(nim)) return showAlert("NIM harus 9 digit angka.", "error");
    if (!nama.trim()) return showAlert("Nama wajib diisi.", "error");
    if (!password.trim() || password.length < 6)
      return showAlert("Password minimal 6 karakter.", "error");
    if (!alamat.trim()) return showAlert("Alamat wajib diisi.", "error");

    const userEmail = email.trim() ? email : `${nim}@student.com`;

    try {
      // Buat akun di Firebase Auth
      await createUserWithEmailAndPassword(auth, userEmail, password);

      // Simpan data user di Firestore dengan jenisAkun otomatis "mahasiswa"
      await setDoc(doc(db, "users", nim), {
        nim,
        nama,
        email: userEmail,
        jurusan,
        alamat,
        kelas,
        jenisAkun: "Mahasiswa", // ✅ OTOMATIS "mahasiswa"
        foto: null,
        tanggalDaftar: new Date().toISOString(),
      });

      showAlert("Akun berhasil dibuat!", "success");
      setTimeout(() => navigation.navigate("Login"), 3000);
    } catch (error) {
      console.log(error);
      showAlert(
        error.code === "auth/email-already-in-use"
          ? "Email sudah terdaftar."
          : "Terjadi kesalahan, coba lagi.",
        "error"
      );
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
        <Ionicons name="chevron-back" size={24} color="#000000ff" />
      </TouchableOpacity>
      
      <Text style={styles.title}>Register</Text>

      {alertVisible && (
        <View
          style={[
            styles.alertBox,
            { backgroundColor: alertType === "success" ? "#16A34A" : "#DC2626" },
          ]}
        >
          <Text style={styles.alertText}>{alertMsg}</Text>
        </View>
      )}

      <TextInput
        placeholder="NIM"
        style={styles.input}
        value={nim}
        onChangeText={setNim}
        keyboardType="numeric"
      />
      <TextInput
        placeholder="Nama Lengkap"
        style={styles.input}
        value={nama}
        onChangeText={setNama}
      />
      <TextInput
        placeholder="Email"
        style={styles.input}
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
      />
      <TextInput
        placeholder="Password"
        secureTextEntry
        style={styles.input}
        value={password}
        onChangeText={setPassword}
      />
      <TextInput
        placeholder="Alamat"
        style={styles.input}
        value={alamat}
        onChangeText={setAlamat}
        multiline
        numberOfLines={3}
      />

      <View style={styles.dropdownContainer}>
        <Text style={styles.dropdownLabel}>Pilih Jurusan</Text>
        <Picker
          selectedValue={jurusan}
          onValueChange={(itemValue) => setJurusan(itemValue)}
          style={styles.dropdown}
        >
          {jurusanOptions.map((j) => (
            <Picker.Item key={j} label={j} value={j} />
          ))}
        </Picker>
      </View>

      <View style={styles.dropdownContainer}>
        <Text style={styles.dropdownLabel}>Pilih Kelas</Text>
        <Picker
          selectedValue={kelas}
          onValueChange={(itemValue) => setKelas(itemValue)}
          style={styles.dropdown}
        >
          {kelasOptions.map((k) => (
            <Picker.Item key={k} label={k} value={k} />
          ))}
        </Picker>
      </View>

      <TouchableOpacity style={styles.button} onPress={handleRegister}>
        <Text style={styles.buttonText}>Daftar</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 24,
    backgroundColor: "#F3F4F6",
  },
  title: {
    fontSize: 25,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 25,
     marginTop: 40,
    color: "#000000ff",
    fontFamily: "Poppins_400Regular",
  },
  backButton: {
    position: "absolute",
    top: 25,
    left: 20,
    padding: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: "#CBD5E1",
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    backgroundColor: "white",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
    fontFamily: "Poppins_400Regular",
  },
  dropdownContainer: {
    marginBottom: 16,
  },
  dropdownLabel: {
    marginBottom: 5,
    fontSize: 16,
    fontFamily: "Poppins_400Regular",
  },
  dropdown: {
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 12,
    backgroundColor: "white",
    height: 56,
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  button: {
    backgroundColor: "#2563EB",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 10,
    shadowColor: "#2563EB",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 5,
  },
  buttonText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 18,
    fontFamily: "Poppins_400Regular",
  },
  alertBox: {
    padding: 14,
    borderRadius: 12,
    marginBottom: 16,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  alertText: {
    color: "white",
    textAlign: "center",
    fontWeight: "bold",
    fontSize: 16,
    fontFamily: "Poppins_400Regular",
  },
});