import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../context/ThemeContext";
import { useUser } from "../context/UserContext";
import AsyncStorage from "@react-native-async-storage/async-storage";

export default function DashboardNotification({ onPress }) {
  const { theme } = useTheme();
  const { userData } = useUser();
  
  const [notification, setNotification] = useState(null);
  const [isVisible, setIsVisible] = useState(false);
  const [fadeAnim] = useState(new Animated.Value(0));
  const [slideAnim] = useState(new Animated.Value(-100));
 const [selectedNotification, setSelectedNotification] = useState(null);

  const handleNotificationPress = (notification) => {
    setSelectedNotification(notification);
    // Navigasi ke halaman detail jadwal
    navigation.navigate('JadwalDetail', { notification });
  };

  // Jadwal default (sama dengan di SettingNotifikasiScreen)
  const jadwalDefault = [
    { 
      hari: "Senin", 
      mataKuliah: "Bahasa Inggris III",
      waktu: "08:00 - 09:40"
    },
    { 
      hari: "Selasa", 
      mataKuliah: ["Rekayasa Sistem Informasi", "Manajemen Resiko TI", "Pemrograman Mobile 2"],
      waktu: "08:00 - 15:30"
    },
    { 
      hari: "Rabu", 
      mataKuliah: ["Testing & Implementasi SI", "KPAM V", "Kontrol & Audit SI"],
      waktu: "08:00 - 15:30"
    },
    { 
      hari: "Kamis", 
      mataKuliah: ["Statistik Komputasi", "Leadership & Communication Skill"],
      waktu: "08:00 - 12:20"
    },
  ];

  useEffect(() => {
    checkAndShowNotification();
    const interval = setInterval(checkAndShowNotification, 60000); // Cek setiap menit
    
    return () => clearInterval(interval);
  }, []);

  const checkAndShowNotification = async () => {
    try {
      // Load pengaturan notifikasi
      const settings = await AsyncStorage.getItem(`notif_settings_${userData.nim}`);
      if (!settings) return;
      
      const parsed = JSON.parse(settings);
      if (!parsed.notifAktif) {
        setIsVisible(false);
        return;
      }
      
      // Tentukan jam notifikasi berdasarkan kelas user
      const targetTime = userData.kelas === "Reguler" 
        ? parsed.jamReguler 
        : parsed.jamNonReguler;
      
      const now = new Date();
      const currentHour = now.getHours().toString().padStart(2, '0');
      const currentMinute = now.getMinutes().toString().padStart(2, '0');
      const currentTime = `${currentHour}:${currentMinute}`;
      
      // Cek apakah sekarang adalah waktu notifikasi
      if (currentTime === targetTime) {
        // Cek apakah sudah pernah ditampilkan hari ini
        const lastShown = await AsyncStorage.getItem(`last_shown_${userData.nim}_${now.toDateString()}`);
        
        if (!lastShown) {
          // Tampilkan notifikasi
          showNotification();
          await AsyncStorage.setItem(`last_shown_${userData.nim}_${now.toDateString()}`, 'true');
        }
      }
    } catch (error) {
      console.error("Error checking notification:", error);
    }
  };

  const showNotification = () => {
    const today = new Date();
    const dayNames = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
    const todayName = dayNames[today.getDay()];
    
    // Cari jadwal hari ini
    const jadwalHariIni = jadwalDefault.find(j => j.hari === todayName);
    
    if (jadwalHariIni) {
      const mataKuliahList = Array.isArray(jadwalHariIni.mataKuliah) 
        ? jadwalHariIni.mataKuliah.join(", ")
        : jadwalHariIni.mataKuliah;
      
      const notifData = {
        title: "📚 Jadwal Kuliah Hari Ini",
        message: `Anda ada ${userData.jenisAkun === "Dosen" ? "mengajar" : "kuliah"}: ${mataKuliahList}`,
        waktu: jadwalHariIni.waktu,
        hari: todayName,
        timestamp: new Date().toISOString(),
      };
      
      setNotification(notifData);
      setIsVisible(true);
      
      // Animasi masuk
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        }),
      ]).start();
      
      // Auto hide setelah 1 jam
      setTimeout(() => {
        hideNotification();
      }, 3600000); // 1 jam
    }
  };

  const hideNotification = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: -100,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setIsVisible(false);
      setNotification(null);
    });
  };

  const handlePress = () => {
    if (onPress && notification) {
      onPress(notification);
      hideNotification();
    }
  };

  const handleClose = () => {
    hideNotification();
  };

  if (!isVisible || !notification) return null;

  return (
    <Animated.View 
      style={[
        styles.container,
        { 
          backgroundColor: theme.colors.card,
          transform: [{ translateY: slideAnim }],
          opacity: fadeAnim,
        }
      ]}
    >
      <TouchableOpacity 
        style={styles.notificationContent}
        onPress={handlePress}
        activeOpacity={0.8}
      >
        <View style={styles.iconContainer}>
          <Ionicons name="calendar" size={24} color="#2196F3" />
        </View>
        
        <View style={styles.textContainer}>
          <Text style={[styles.title, { color: theme.colors.text }]}>
            {notification.title}
          </Text>
          <Text style={[styles.message, { color: theme.colors.textSecondary }]}>
            {notification.message}
          </Text>
          <Text style={[styles.timeInfo, { color: theme.colors.primary }]}>
            ⏰ {notification.waktu} • {notification.hari}
          </Text>
        </View>
        
        <TouchableOpacity 
          style={styles.closeButton}
          onPress={handleClose}
        >
          <Ionicons name="close" size={20} color={theme.colors.textSecondary} />
        </TouchableOpacity>
      </TouchableOpacity>
      
      {/* Progress bar untuk auto-hide */}
      <Animated.View 
        style={[
          styles.progressBar,
          { 
            backgroundColor: theme.colors.primary,
            width: fadeAnim.interpolate({
              inputRange: [0, 1],
              outputRange: ['100%', '0%']
            })
          }
        ]}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 100,
    left: 16,
    right: 16,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
    zIndex: 1000,
    overflow: 'hidden',
  },
  notificationContent: {
    flexDirection: 'row',
    padding: 16,
    alignItems: 'center',
  },
  iconContainer: {
    marginRight: 12,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  message: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 4,
  },
  timeInfo: {
    fontSize: 12,
    fontWeight: '500',
  },
  closeButton: {
    padding: 4,
    marginLeft: 8,
  },
  progressBar: {
    height: 3,
    width: '100%',
  },
});