import React, { useState, useEffect, useCallback } from "react";
import { useFocusEffect } from "@react-navigation/native";
import * as ImagePicker from "expo-image-picker";
import { useUser } from "../context/UserContext";
// DashboardScreen.js - tambahkan di sidebar
import ThemeToggle from '../components/ThemeToggle';
import { useTheme } from '../context/ThemeContext';

import Toast from "react-native-toast-message";
import {
  View,
  Text,
  StyleSheet,
  Image,
  ScrollView,
  TouchableOpacity,
  Animated,
  Dimensions,
  Pressable,
} from "react-native";
import { signOut } from "firebase/auth";
import { auth } from "../firebase";
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";


const { width } = Dimensions.get("window");

export default function DashboardScreen({ route, navigation }) {
    const { theme } = useTheme();
  // 🔥 GANTI: Pakai context, bukan route.params
  const { userData, updateUserData } = useUser();
  const { clearUserData } = useUser();
const [kelas, setKelas] = useState(userData?.kelas || "-");
  const [jenisAkun, setJenisAkun] = useState(userData?.jenisAkun || "-");
    const [totalPesan, setTotalPesan] = useState(0);
 const [pesanBelumDibaca, setPesanBelumDibaca] = useState(0); // 🔥 Hanya ini
  const [tugasBelumDikerjakan, setTugasBelumDikerjakan] = useState(0);
  
  
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [ipSemester, setIpSemester] = useState(0);
  const sidebarAnim = useState(new Animated.Value(-width * 0.7))[0];
  // Tambah state baru
const [jadwalHariIni, setJadwalHariIni] = useState(0);

// Fungsi cek jadwal hari ini
const checkJadwalHariIni = () => {
  const hariIni = new Date().getDay();
  const hariMap = { 1: "Senin", 2: "Selasa", 3: "Rabu", 4: "Kamis", 5: "Jumat", 6: "Sabtu" };
  const hariNama = hariMap[hariIni];
  
  // Data jadwal (hardcoded)
  const jadwalDefault = [
    { hari: "Senin", mataKuliah: "Bahasa Inggris III" },
    { hari: "Selasa", mataKuliah: ["Rekayasa Sistem Informasi", "Manajemen Resiko TI", "Pemrograman Mobile 2"] },
    { hari: "Rabu", mataKuliah: ["Testing & Implementasi SI", "KPAM V", "Kontrol & Audit SI"] },
    { hari: "Kamis", mataKuliah: ["Statistik Komputasi", "Leadership & Communication Skill"] },
  ];
  
  const jadwal = jadwalDefault.find(j => j.hari === hariNama);
  if (jadwal) {
    const count = Array.isArray(jadwal.mataKuliah) ? jadwal.mataKuliah.length : 1;
    setJadwalHariIni(count);
  } else {
    setJadwalHariIni(0);
  }
};

// Panggil di useFocusEffect
useFocusEffect(
  useCallback(() => {
    // ... kode yang sudah ada
    checkJadwalHariIni(); // 🔥 TAMBAH INI
  }, [userData?.nim])
);
    const isDosen = jenisAkun === "Dosen";
  const loadTugasStats = async () => {
    try {
      const tasksRef = collection(db, "tasks");
      const q = query(tasksRef);
      const querySnapshot = await getDocs(q);
      
      let belumDikerjakanCount = 0;
      
      for (const docSnap of querySnapshot.docs) {
        const task = docSnap.data();
        
        // Cek apakah tugas ini buatan sendiri
        if (task.createdBy === userData?.nim) continue;
        
        // Cek apakah sudah dikerjakan
        const submissionsRef = collection(db, "submissions");
        const submissionQuery = query(
          submissionsRef,
          where("taskId", "==", docSnap.id),
          where("studentNim", "==", userData.nim)
        );
        
        const submissionSnap = await getDocs(submissionQuery);
        if (submissionSnap.empty) {
          belumDikerjakanCount++;
        }
      }
      
      setTugasBelumDikerjakan(belumDikerjakanCount);
    } catch (error) {
      console.error("Error loading tugas stats:", error);
      setTugasBelumDikerjakan(0);
    }
  };
  const loadPesanStats = async () => {
  if (!userData?.nim) return;
  
  try {
    const storageKey = `pesan_${userData.nim}`;
    const stored = await AsyncStorage.getItem(storageKey);
    
    if (stored) {
      const pesanList = JSON.parse(stored);
      
      // 🔥 HANYA HITUNG YANG BELUM DIBACA
      const belumDibaca = pesanList.filter(p => !p.dibaca).length;
      setPesanBelumDibaca(belumDibaca);
    } else {
      setPesanBelumDibaca(0);
    }
  } catch (error) {
    console.error("Error loading pesan stats:", error);
    setPesanBelumDibaca(0);
  }
};
  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 1,
    });

    if (!result.canceled) {
      const uri = result.assets[0].uri;
      
      // 🔥 UPDATE: Pakai context update
      const updatedUser = { 
        ...userData, 
        foto: uri 
      };
      
      await updateUserData(updatedUser);
      
      Toast.show({
        type: "success",
        text1: "Foto Profil Berhasil Diubah",
        visibilityTime: 2000,
      });
    }
  };

  const toggleSidebar = () => {
    Animated.timing(sidebarAnim, {
      toValue: sidebarOpen ? -width * 0.7 : 0,
      duration: 300,
      useNativeDriver: false,
    }).start(() => setSidebarOpen(!sidebarOpen));
  };
const handleLogout = async () => {
  try {
    await signOut(auth);
    await clearUserData();  // Tambahkan ini
    Toast.show({
      type: "success",
      text1: "Logout Berhasil",
      text2: "Sampai jumpa!",
      visibilityTime: 2000,
    });
    navigation.reset({
      index: 1,
      routes: [{ name: "Landing" }, { name: "Login" }],
    });
  } catch (error) {
    console.log("Logout Error:", error);
  }
};
useFocusEffect(
  useCallback(() => {
    // Load data user termasuk kelas dan jenis akun
    if (userData) {
      setKelas(userData.kelas || "-");
      setJenisAkun(userData.jenisAkun || "-");
    }
     loadPesanStats();
      loadTugasStats(); // 🔥 PANGGIL FUNGSI INI
      
      
    // Load IP dari KHS (kode yang sudah ada)
    const loadIP = async () => {
      // ... kode load IP yang sudah ada
      
    };
    
    loadIP();
  }, [userData]) // 🔥 Update dependency
);
// Di DashboardScreen.js atau JadwalScreen.js
useFocusEffect(
  useCallback(() => {
    const checkAndScheduleNotifications = async () => {
      // Cek apakah hari ini ada jadwal
      // Schedule notifikasi untuk hari ini
      // Simpan di AsyncStorage bahwa sudah di-schedule
    };
    
    checkAndScheduleNotifications();
  }, [])
);
  useFocusEffect(
    useCallback(() => {
      // Load IP dari KHS
          loadPesanStats();
      const loadIP = async () => {
        if (!userData?.nim) return;
        
        const storageKey = `khsData_${userData.nim}`;
        const storedKHS = await AsyncStorage.getItem(storageKey);
        
        if (storedKHS) {
          const list = JSON.parse(storedKHS);
          const konversi = { A: 4, B: 3, C: 2, D: 1 };
          let totalNilai = 0;
          let totalSKS = 0;
          
          list.forEach((item) => {
            totalNilai += konversi[item.nilai] * item.sks;
            totalSKS += item.sks;
          });
          
          const ip = totalNilai / totalSKS || 0;
          setIpSemester(ip.toFixed(2));
        }
      };
      
      loadIP();
    }, [userData?.nim]) // 🔥 DEPENDENCY: userData.nim
  );

  // 🔥 FIX: Navigasi ke Profile tanpa params (karena udah pakai context)
  const goToProfile = () => {
    navigation.navigate("Profile");
  };

  // 🔥 FIX: Navigasi ke EditProfile
  const goToEditProfile = () => {
    navigation.navigate("EditProfile");
  };

  return (
   <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
    {/* Sidebar Overlay */}
    {sidebarOpen && (
      <Pressable style={styles.overlay} onPress={toggleSidebar} />
    )}


   <Animated.View style={[
      styles.sidebar, 
      { 
        left: sidebarAnim,
        backgroundColor: theme.colors.surface // 🔥 UPDATE
      }
    ]}>
     
      {/* 🔥 TAMBAH THEME TOGGLE DI SINI */}
      <ThemeToggle />

      
       
      <TouchableOpacity
        style={styles.sidebarItem}
        onPress={() => navigation.navigate("Dashboard")}
      >
        <Ionicons name="home-outline" size={24} color={theme.colors.text} />
        <Text style={[styles.sidebarText, { color: theme.colors.text }]}>Dashboard</Text>
      </TouchableOpacity>
        
         <TouchableOpacity
        style={styles.sidebarItem}
        onPress={goToProfile}
      >
        <Ionicons name="person-outline" size={24} color={theme.colors.text} />
        <Text style={[styles.sidebarText, { color: theme.colors.text }]}>Profile</Text>
      </TouchableOpacity>
      
  <TouchableOpacity
  style={styles.sidebarItem}
  onPress={() => navigation.navigate("JadwalScreen")}
>
  <View style={{ position: 'relative' }}>
    <Ionicons name="calendar-outline" size={24} color={theme.colors.text} />
    {jadwalHariIni > 0 && (
      <View style={styles.sidebarBadge}>
        <Text style={styles.sidebarBadgeText}>
          {jadwalHariIni}
        </Text>
      </View>
    )}
  </View>
  <Text style={[styles.sidebarText, { color: theme.colors.text }]}>Jadwal</Text>
</TouchableOpacity>
<TouchableOpacity
  style={styles.sidebarItem}
  onPress={() => navigation.navigate("KHSScreen")}
>
  <MaterialIcons 
    name="school" 
    size={24} 
    color={theme.colors.text}  // 🔥 GANTI: #fff dengan theme.colors.text
  />
  <Text style={[styles.sidebarText, { color: theme.colors.text }]}>KHS</Text>
</TouchableOpacity>
<TouchableOpacity style={styles.sidebarItem} onPress={() => navigation.navigate("MenuTugas")}>
  <MaterialIcons name="assignment" size={24} color="#FF9800" />
  <Text style={[styles.sidebarText, { color: theme.colors.text }]}>Tugas</Text>
</TouchableOpacity>


<TouchableOpacity style={styles.sidebarItem} onPress={() => navigation.navigate("ListPesan")}>
  <MaterialIcons name="message" size={24} color="#2196F3" />
  <Text style={[styles.sidebarText, { color: theme.colors.text }]}>Pesan Saya</Text>
</TouchableOpacity>

<TouchableOpacity
  style={[styles.sidebarItem, { marginTop: 50 }]}
  onPress={handleLogout}
>
  <Ionicons 
    name="log-out-outline" 
    size={24} 
    color={theme.colors.text}  // 🔥 GANTI: #fff dengan theme.colors.text
  />
  <Text style={[styles.sidebarText, { color: theme.colors.text }]}>Logout</Text>
</TouchableOpacity>

      </Animated.View>

      {/* Main Screen */}
     <ScrollView
  style={[styles.screen, { backgroundColor: theme.colors.background }]}
  contentContainerStyle={styles.scrollContent}
>
        {/* Menu Button */}
      <TouchableOpacity 
        style={[
          styles.menuButton, 
          { backgroundColor: theme.colors.card } // 🔥 UPDATE
        ]} 
        onPress={toggleSidebar}
      >
        <Ionicons name="menu" size={30} color={theme.colors.text} />
      </TouchableOpacity>

        {/* Header */}
         <View style={[
        styles.header, 
        { backgroundColor: theme.colors.surface } // 🔥 UPDATE
      ]}>
        <Image
          source={{ 
            uri: userData?.foto || "https://i.pravatar.cc/150?img=3" 
          }}
          style={styles.avatar}
        />

       
        <TouchableOpacity onPress={pickImage} style={styles.editPhotoButton}>
          <Ionicons name="camera-outline" size={20} color="#fff" />
        </TouchableOpacity>

        <View style={styles.headerTextContainer}>
          <Text style={[styles.name, { color: theme.colors.text }]}>
            {userData?.nama || "Loading..."}
          </Text>
         <Text style={[styles.nim, { color: theme.colors.textSecondary }]}>
              {isDosen ? "NID" : "NIM"}: {userData?.nim || ""}
            </Text>
        </View>
          {/* 🔥 FIX: Tombol edit profile */}
      
        <TouchableOpacity
          onPress={goToEditProfile}
          style={{ position: "absolute", right: 24, top: 24 }}
        >
          <Ionicons name="pencil-outline" size={22} color={theme.colors.text} />
        </TouchableOpacity>
      </View>

 <View style={[
        styles.card, 
        { 
          backgroundColor: theme.colors.card,
          borderColor: theme.colors.border 
        }
      ]}>
       
{/* Card Jadwal Hari Ini */}
<View style={[
  styles.card, 
  { 
    backgroundColor: theme.colors.card,
    borderColor: theme.colors.border 
  }
]}>
  <Text style={[styles.cardTitle, { color: theme.colors.text }]}>
    📅 Jadwal Hari Ini
  </Text>
  
  <View style={styles.infoRow}>
    <Text style={[styles.label, { color: theme.colors.textSecondary }]}>
      Mata Kuliah
    </Text>
    <TouchableOpacity 
      onPress={() => navigation.navigate("JadwalScreen")}
    >
      <Text style={[
        styles.value, 
        { 
          color: jadwalHariIni > 0 ? theme.colors.primary : theme.colors.textSecondary,
          fontWeight: jadwalHariIni > 0 ? "bold" : "normal"
        }
      ]}>
        {jadwalHariIni > 0 ? `${jadwalHariIni} mata kuliah` : "Tidak ada jadwal"}
      </Text>
    </TouchableOpacity>
  </View>
  
  <View style={styles.infoRow}>
    <Text style={[styles.label, { color: theme.colors.textSecondary }]}>
      Notifikasi
    </Text>
    <TouchableOpacity 
      onPress={() => navigation.navigate("SettingNotifikasi")}
    >
      <Text style={[
        styles.value, 
        { 
          color: theme.colors.primary,
          fontWeight: "600"
        }
      ]}>
        {userData?.kelas === "Reguler" ? "06:00" : "15:00"}
      </Text>
    </TouchableOpacity>
  </View>
  
  <TouchableOpacity
    style={[styles.khsButton, { backgroundColor: theme.colors.primary }]}
    onPress={() => navigation.navigate("JadwalScreen")}
  >
    <Text style={styles.khsText}>Lihat Jadwal Lengkap</Text>
  </TouchableOpacity>
</View>
        <Text style={[styles.cardTitle, { color: theme.colors.text }]}>
          Informasi Akademik
        </Text>
          {/* 🔥 TAMBAHKAN DI SINI - Baris baru */}
   {!isDosen && (
            <View style={styles.infoRow}>
              <Text style={[styles.label, { color: theme.colors.textSecondary }]}>Kelas</Text>
              <Text style={[styles.value, { color: theme.colors.text }]}>{kelas}</Text>
            </View>
          )}
  
  <View style={styles.infoRow}>
    <Text style={[styles.label, { color: theme.colors.textSecondary }]}>Jenis Akun</Text>
    <Text style={[styles.value, { color: theme.colors.text }]}>{jenisAkun}</Text>
  </View>
  {/* 🔥 END TAMBAHAN */}
  
        <View style={styles.infoRow}>
          <Text style={[styles.label, { color: theme.colors.textSecondary }]}>Fakultas</Text>
          <Text style={[styles.value, { color: theme.colors.text }]}>Komputer</Text>
        </View>
  {!isDosen && (
  <View style={styles.infoRow}>
    <Text style={[styles.label, { color: theme.colors.textSecondary }]}>Program Studi</Text>
    <Text style={[styles.value, { color: theme.colors.text }]}>{userData?.jurusan || "-"}</Text>
  </View>
)}

       {!isDosen && (
            <View style={styles.infoRow}>
              <Text style={[styles.label, { color: theme.colors.textSecondary }]}>Semester</Text>
              <Text style={[styles.value, { color: theme.colors.text }]}>{userData?.semester || "5"}</Text>
            </View>
          )}
         {!isDosen && (
            <View style={styles.infoRow}>
              <Text style={[styles.label, { color: theme.colors.textSecondary }]}>IP Semester</Text>
              <Text style={[styles.value, { color: theme.colors.text }]}>{ipSemester}</Text>
            </View>
          )}
          {!isDosen && (
            <View style={styles.infoRow}>
              <Text style={[styles.label, { color: theme.colors.textSecondary }]}>IPK Sementara</Text>
              <Text style={[styles.value, { color: theme.colors.text }]}>{ipSemester}</Text>
            </View>
          )}
        {!isDosen && (
            <View style={styles.infoRow}>
              <Text style={[styles.label, { color: theme.colors.textSecondary }]}>Tugas Belum Dikerjakan</Text>
              <TouchableOpacity 
                onPress={() => navigation.navigate("MenuTugas")}
              >
                <Text style={[
                  styles.value, 
                  { 
                    color: "#2196F3",
                    fontWeight: "600"
                  }
                ]}>
                  {tugasBelumDikerjakan} tugas
                </Text>
              </TouchableOpacity>
            </View>
          )}  {!isDosen && (
            <View style={styles.infoRow}>
              <Text style={[styles.label, { color: theme.colors.textSecondary }]}>Pesan Baru</Text>
              <TouchableOpacity 
                onPress={() => navigation.navigate("ListPesan")}
                disabled={pesanBelumDibaca === 0}
              >
                <Text style={[
                  styles.value, 
                  { 
                    color: pesanBelumDibaca > 0 ? "#FF9800" : theme.colors.textSecondary,
                    fontWeight: pesanBelumDibaca > 0 ? "bold" : "normal"
                  }
                ]}>
                  {pesanBelumDibaca > 0 ? `${pesanBelumDibaca} pesan baru` : "Tidak ada"}
                </Text>
              </TouchableOpacity>
            </View>
          )}
          {!isDosen && (
            <TouchableOpacity
              style={[styles.khsButton, { backgroundColor: theme.colors.primary }]}
              onPress={() => navigation.navigate("KHSScreen")}
            >
              <Text style={styles.khsText}>Lihat KHS</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  screen: { flex: 1, backgroundColor: "#F8FAFC" },
  scrollContent: { paddingTop: 50, paddingBottom: 20 },
  menuButton: {
    position: "absolute",
    top: 15,
    left: 20,
    zIndex: 10,
    padding: 10,
    backgroundColor: "rgba(255,255,255,0.9)",
    borderRadius: 50,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: 24,
    backgroundColor: "#1E293B",
    borderRadius: 20,
    marginHorizontal: 20,
    marginTop: 30,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
    position: "relative", // 🔥 ADD: untuk tombol edit
  },
  avatar: {
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 3,
    borderColor: "#E2E8F0",
  },
  headerTextContainer: { 
    flex: 1, 
    marginLeft: 20,
    marginRight: 40, // 🔥 ADD: space untuk tombol edit
  },
  name: { 
    fontSize: 24, 
    fontWeight: "700", 
    color: "#FFFFFF", 
    marginBottom: 4 
  },
  nim: { 
    fontSize: 16, 
    color: "#CBD5E1", 
    marginBottom: 2 
  },
   jadwalBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#4CAF50",
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 6,
  },
  
  jadwalBadgeText: {
    color: "#FFF",
    fontSize: 12,
    fontWeight: "600",
    marginLeft: 4,
  },
  editPhotoButton: {
    position: "absolute",
    right: 18,
    top: 85,
    backgroundColor: "#3B82F6",
    padding: 8,
    borderRadius: 20,
    elevation: 3,
  },
  card: {
    backgroundColor: "#FFFFFF",
    margin: 30,
    padding: 24,
    borderRadius: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 16,
    color: "#1E293B",
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 8,
    paddingVertical: 4,
  },
  label: { 
    color: "#64748B", 
    fontSize: 16, 
    fontWeight: "500" 
  },
  value: { 
    fontWeight: "600", 
    color: "#0F172A", 
    fontSize: 16 
  },
  khsButton: {
    marginTop: 20,
    backgroundColor: "#3B82F6",
    padding: 16,
    borderRadius: 16,
    alignItems: "center",
    shadowColor: "#3B82F6",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  khsText: { 
    color: "#FFFFFF", 
    fontWeight: "600", 
    fontSize: 16 
  },
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.4)",
    zIndex: 998,
  },
  sidebar: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: width * 0.7,
    backgroundColor: "#1E293B",
    paddingTop: 10,
    paddingHorizontal: 24,
    zIndex: 999,
    shadowColor: "#000",
    shadowOffset: { width: 2, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 10,
  },
  sidebarTitle: {
    fontSize: 10,
    fontWeight: "700",
    color: "#FFFFFF",
    marginBottom: 10,
  },
  sidebarItem: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 16,
    paddingVertical: 2,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  sidebarText: {
    color: "#FFFFFF",
    fontSize: 18,
    marginLeft: 20,
    fontWeight: "500",
  },
});