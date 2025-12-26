import { View, Text, Pressable, Image, StyleSheet, Platform } from "react-native";

import { useFonts, Poppins_400Regular, Poppins_600SemiBold, Poppins_700Bold } from "@expo-google-fonts/poppins";


export default function LandingScreen({ navigation }) {
  const [fontsLoaded] = useFonts({
    Poppins_400Regular,
    Poppins_600SemiBold,
    Poppins_700Bold,
  });

  if (!fontsLoaded) return null;

  return (
    <View style={styles.container}>
      <View style={styles.logoWrapper}>
        <Image source={require("../../assets/logo.png")} style={styles.logo} />
      </View>

      <Text style={styles.title}>KHS Mahasiswa</Text>
      <Text style={styles.subtitle}>Aplikasi Kartu Hasil Studi</Text>

      <Text style={styles.credit}>Created by: Reggi Ramdhani</Text>
      <Text style={styles.version}>Versi 1.0</Text>

      <Pressable
        onPress={() => navigation.navigate("Login")}
        style={({ pressed }) => [
          styles.button,
          pressed && { transform: [{ scale: 0.96 }], opacity: 0.8 }, // Efek Hover/Press
        ]}
      >
        <Text style={styles.buttonText}>Login</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 30,
  },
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

  logo: {
    width: 110,
    height: 110,
    borderRadius: 60,
  },
  title: {
    fontSize: 28,
    fontFamily: "Poppins_700Bold",
    color: "#000000ff",
    letterSpacing: 1,
  },
  subtitle: {
    fontSize: 16,
    fontFamily: "Poppins_400Regular",
    marginTop: 4,
    marginBottom: 35,
    color: "#4B5563",
  },
  credit: {
    fontSize: 14,
    fontFamily: "Poppins_400Regular",
    color: "#6B7280",
  },
  version: {
    fontSize: 12,
    fontFamily: "Poppins_400Regular",
    color: "#9CA3AF",
    marginBottom: 40,
  },
  button: {
    backgroundColor: "#000000ff",
    paddingVertical: 14,
    paddingHorizontal: 60,
    borderRadius: 12,
    elevation: 5,
    shadowColor: "#5e5e5eff",
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
  },
  buttonText: {
    color: "#fff",
    fontSize: 18,
    fontFamily: "Poppins_600SemiBold",
    letterSpacing: 0.5,
  },
});
