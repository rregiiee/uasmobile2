import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, Image, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth, db } from "../firebase";
import { collection, query, where, getDocs } from "firebase/firestore";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Toast from "react-native-toast-message";
import { useUser } from "../context/UserContext";

export default function LoginScreen({ navigation }) {
  const [nim, setNim] = useState("");
  const [password, setPassword] = useState("");
const { updateUserData } = useUser();


const handleLogin = async () => {
  if (!/^\d{9}$/.test(nim)) {
    Toast.show({ type: "error", text1: "Login Gagal", text2: "NIM harus 9 digit." });
    return;
  }
  if (password.length < 6) {
    Toast.show({ type: "error", text1: "Login Gagal", text2: "Password minimal 6 karakter." });
    return;
  }

  try {
    const q = query(collection(db, "users"), where("nim", "==", nim.trim()));
    const querySnapshot = await getDocs(q);
    if (querySnapshot.empty) {
      Toast.show({ type: "error", text1: "Login Gagal", text2: "Akun belum terdaftar." });
      return;
    }

    const userData = querySnapshot.docs[0].data();
    const email = userData.email;

    await signInWithEmailAndPassword(auth, email, password);
    await AsyncStorage.setItem("userData", JSON.stringify(userData));

await updateUserData(userData);
 Toast.show({
      type: "success",
      text1: "Login Berhasil",
      text2: `Selamat datang, ${userData.nama}!`,
      visibilityTime: 2000,
    });

navigation.reset({
  index: 0,
  routes: [{ name: "Dashboard", params: { userData, justLoggedIn: true } }],
});

  
  } catch (err) {
    console.log(err);
    if (err.code === "auth/wrong-password") {
      Toast.show({ type: "error", text1: "Login Gagal", text2: "Password salah." });
    } else {
      Toast.show({ type: "error", text1: "Login Gagal", text2: "Password salah, Coba lagi." });
    }
  }
};


  return (
    <View style={styles.pageContainer}>
      <View style={styles.container}>
        <View style={styles.logoWrapper}>
          <Image source={require("../../assets/logo.png")} style={styles.logo} />
        </View>
      </View>

      <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
        <Ionicons name="chevron-back" size={24} color="#000000ff" />
      </TouchableOpacity>

      <Text style={styles.title}>Login</Text>

      <TextInput
        placeholder="Masukkan NIM"
        value={nim}
        keyboardType="numeric"
        onChangeText={setNim}
        style={styles.input}
      />

      <TextInput
        placeholder="Masukkan Password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
        style={styles.input}
      />

      <TouchableOpacity style={styles.button} onPress={handleLogin}>
        <Text style={styles.buttonText}>Masuk</Text>
      </TouchableOpacity>

      <View style={styles.registerContainer}>
        <Text style={styles.registerText}>Belum punya akun? </Text>
        <TouchableOpacity onPress={() => navigation.navigate("Register")}>
          <Text style={styles.registerButtonText}>Daftar</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pageContainer: { flex: 1, justifyContent: "center", padding: 24, backgroundColor: "#F9FAFB" },
  container: { alignItems: "center", justifyContent: "center", paddingHorizontal: 30 },
  logoWrapper: {
    backgroundColor: "#FFFFFF",
    padding: 18,
    borderRadius: 100,
    marginBottom: 25,
    elevation: 6,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
    ...(Platform.OS === "web" ? { boxShadow: "0px 4px 12px rgba(0,0,0,0.15)" } : {}),
  },
  logo: { width: 110, height: 110, borderRadius: 60 },
  title: { fontSize: 25, fontWeight: "bold", textAlign: "center", marginBottom: 30, color: "#000000ff", fontFamily: "Poppins_400Regular" },
  input: { borderWidth: 1, borderColor: "#CBD5E1", padding: 14, borderRadius: 10, marginBottom: 16, backgroundColor: "white", fontFamily: "Poppins_400Regular" },
  button: { backgroundColor: "#2563EB", padding: 14, borderRadius: 12, alignItems: "center", marginTop: 8 },
  buttonText: { color: "white", fontWeight: "bold", fontSize: 16, fontFamily: "Poppins_400Regular" },
  registerContainer: { flexDirection: "row", justifyContent: "center", marginTop: 16 },
  registerText: { fontFamily: "Poppins_400Regular", color: "#000" },
  registerButtonText: { fontFamily: "Poppins_600SemiBold", color: "#2563EB" },
  backButton: { position: "absolute", top: 25, left: 20, padding: 6 },
});
