import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Switch,
  TouchableOpacity,
  ScrollView,
  Alert,
  TextInput,
  Modal,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../context/ThemeContext";
import { useUser } from "../context/UserContext";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Toast from "react-native-toast-message";
import * as Notifications from 'expo-notifications';

export default function SettingNotifikasiScreen({ navigation }) {
  const { theme } = useTheme();
  const { userData } = useUser();
  
  const [notifAktif, setNotifAktif] = useState(true);
  const [jamReguler, setJamReguler] = useState("06:00");
  const [jamNonReguler, setJamNonReguler] = useState("15:00");
  const [loading, setLoading] = useState(false);
  
  // State untuk modal input jam
  const [showRegulerModal, setShowRegulerModal] = useState(false);
  const [showNonRegulerModal, setShowNonRegulerModal] = useState(false);
  const [tempJamReguler, setTempJamReguler] = useState("06:00");
  const [tempJamNonReguler, setTempJamNonReguler] = useState("15:00");

  useEffect(() => {
    loadSettings();
    setupNotifications();
    setupNotificationHandler();
  }, []);

  const setupNotificationHandler = () => {
    // Handler ketika notifikasi ditekan
    Notifications.addNotificationResponseReceivedListener(response => {
      const { screen } = response.notification.request.content.data;
      
      if (screen === "Dashboard") {
        navigation.navigate("Dashboard");
      }
    });
  };

  const setupNotifications = async () => {
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        "Izin Notifikasi",
        "Aktifkan notifikasi untuk mendapatkan pengingat jadwal",
        [{ text: "OK" }]
      );
    }

    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
  };

  const loadSettings = async () => {
    try {
      const settings = await AsyncStorage.getItem(`notif_settings_${userData.nim}`);
      
      if (settings) {
        const parsed = JSON.parse(settings);
        setNotifAktif(parsed.notifAktif !== false);
        
        if (parsed.jamReguler) {
          setJamReguler(parsed.jamReguler);
        }
        
        if (parsed.jamNonReguler) {
          setJamNonReguler(parsed.jamNonReguler);
        }
      }
    } catch (error) {
      console.error("Error loading notification settings:", error);
    }
  };

  const saveSettings = async () => {
    setLoading(true);
    try {
      const settings = {
        notifAktif,
        jamReguler,
        jamNonReguler,
        lastUpdated: new Date().toISOString(),
      };
      
      await AsyncStorage.setItem(`notif_settings_${userData.nim}`, JSON.stringify(settings));
      
      // Simpan ke global storage untuk dashboard
      await AsyncStorage.setItem('global_notif_settings', JSON.stringify({
        jamReguler,
        jamNonReguler,
        notifAktif,
        userKelas: userData.kelas,
        userNim: userData.nim
      }));
      
      // Schedule notifikasi
      await scheduleNotifications();
      
      Toast.show({
        type: "success",
        text1: "Berhasil",
        text2: "Pengaturan notifikasi disimpan",
        visibilityTime: 2000,
      });
      
    } catch (error) {
      console.error("Error saving settings:", error);
      Toast.show({
        type: "error",
        text1: "Gagal",
        text2: "Gagal menyimpan pengaturan",
      });
    } finally {
      setLoading(false);
    }
  };

  const scheduleNotifications = async () => {
    try {
      // Cancel semua notifikasi sebelumnya
      await Notifications.cancelAllScheduledNotificationsAsync();
      
      if (!notifAktif) return;
      
      // Data jadwal (contoh data)
      const jadwalDefault = {
        "Reguler": [
          { hari: "Senin", mataKuliah: "Bahasa Inggris III", jam: "08:00" },
          { hari: "Selasa", mataKuliah: "Rekayasa Sistem Informasi", jam: "10:00" },
          { hari: "Rabu", mataKuliah: "Testing & Implementasi SI", jam: "13:00" },
          { hari: "Kamis", mataKuliah: "Statistik Komputasi", jam: "08:00" },
        ],
        "Non Reguler": [
          { hari: "Senin", mataKuliah: "Pemrograman Mobile 2", jam: "18:00" },
          { hari: "Selasa", mataKuliah: "Manajemen Resiko TI", jam: "19:00" },
          { hari: "Rabu", mataKuliah: "Kontrol & Audit SI", jam: "18:00" },
          { hari: "Kamis", mataKuliah: "Leadership & Communication Skill", jam: "19:00" },
        ]
      };
      
      const hariMap = { 
        0: "Minggu", 1: "Senin", 2: "Selasa", 3: "Rabu", 
        4: "Kamis", 5: "Jumat", 6: "Sabtu" 
      };
      const hariIni = new Date().getDay();
      const hariNama = hariMap[hariIni];
      
      // Schedule untuk setiap kelas
      const kelasList = ["Reguler", "Non Reguler"];
      
      for (const kelas of kelasList) {
        const jadwalKelas = jadwalDefault[kelas];
        const jadwalHariIni = jadwalKelas?.find(j => j.hari === hariNama);
        
        if (jadwalHariIni) {
          // Parse jam notifikasi
          const [notifHour, notifMinute] = (kelas === "Reguler" ? jamReguler : jamNonReguler)
            .split(':')
            .map(Number);
          
          // Parse jam kuliah untuk pesan
          const [kuliahHour, kuliahMinute] = jadwalHariIni.jam.split(':').map(Number);
          
          const message = userData.jenisAkun === "Dosen"
            ? `Anda mengajar ${jadwalHariIni.mataKuliah} jam ${jadwalHariIni.jam}`
            : `Anda ada kuliah ${jadwalHariIni.mataKuliah} jam ${jadwalHariIni.jam}`;
          
          // Schedule notifikasi
          await Notifications.scheduleNotificationAsync({
            content: {
              title: `📚 Pengingat Kelas ${kelas}`,
              body: message,
              sound: true,
              data: { 
                screen: "Dashboard",
                type: `jadwal_${kelas.toLowerCase().replace(' ', '_')}`,
                userId: userData.nim 
              },
            },
            trigger: {
              hour: notifHour,
              minute: notifMinute,
              repeats: true,
            },
          });
          
          console.log(`✅ Notifikasi ${kelas} dijadwalkan jam ${notifHour}:${notifMinute}`);
        }
      }
      
    } catch (error) {
      console.error("Error scheduling notifications:", error);
    }
  };

  const handleSaveRegulerTime = () => {
    // Validasi format HH:MM
    const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
    if (!timeRegex.test(tempJamReguler)) {
      Alert.alert("Format Salah", "Masukkan jam dengan format HH:MM (contoh: 06:00)");
      return;
    }
    
    setJamReguler(tempJamReguler);
    setShowRegulerModal(false);
  };

  const handleSaveNonRegulerTime = () => {
    // Validasi format HH:MM
    const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
    if (!timeRegex.test(tempJamNonReguler)) {
      Alert.alert("Format Salah", "Masukkan jam dengan format HH:MM (contoh: 15:00)");
      return;
    }
    
    setJamNonReguler(tempJamNonReguler);
    setShowNonRegulerModal(false);
  };

  const testNotifikasi = async () => {
    // Tentukan kelas user
    const kelasUser = userData.kelas || "Reguler";
    const jamUser = kelasUser === "Reguler" ? jamReguler : jamNonReguler;
    
    const message = userData.jenisAkun === "Dosen"
      ? `🔔 [TEST] Anda mengajar kelas ${kelasUser}. Notifikasi akan muncul setiap hari jam ${jamUser}`
      : `🔔 [TEST] Anda kuliah kelas ${kelasUser}. Notifikasi akan muncul setiap hari jam ${jamUser}`;
    
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `Test Notifikasi ${kelasUser}`,
        body: message,
        sound: true,
        data: { 
          screen: "Dashboard",
          type: "test_notification",
          userId: userData.nim 
        },
      },
      trigger: {
        seconds: 2,
      },
    });
    
    Toast.show({
      type: "info",
      text1: "Test Notifikasi",
      text2: `Notifikasi test akan muncul dalam 2 detik untuk kelas ${kelasUser}`,
      visibilityTime: 2000,
    });
  };

  // Modal untuk input jam Reguler
  const RegulerTimeModal = () => (
    <Modal
      visible={showRegulerModal}
      transparent={true}
      animationType="fade"
      onRequestClose={() => setShowRegulerModal(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme.colors.card }]}>
          <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
            Atur Jam Notifikasi Reguler
          </Text>
          
          <Text style={[styles.modalLabel, { color: theme.colors.textSecondary }]}>
            Format: HH:MM (24 jam)
          </Text>
          
          <TextInput
            style={[styles.timeInput, { 
              backgroundColor: theme.colors.background,
              color: theme.colors.text,
              borderColor: theme.colors.border
            }]}
            value={tempJamReguler}
            onChangeText={setTempJamReguler}
            placeholder="06:00"
            placeholderTextColor={theme.colors.textSecondary}
            keyboardType="numbers-and-punctuation"
            maxLength={5}
          />
          
          <Text style={[styles.exampleText, { color: theme.colors.textSecondary }]}>
            Contoh: 06:00, 07:30, 13:45
          </Text>
          
          <View style={styles.modalButtons}>
            <TouchableOpacity
              style={[styles.modalButton, styles.cancelButton]}
              onPress={() => setShowRegulerModal(false)}
            >
              <Text style={styles.cancelButtonText}>Batal</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.modalButton, styles.saveModalButton]}
              onPress={handleSaveRegulerTime}
            >
              <Text style={styles.saveModalButtonText}>Simpan</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  // Modal untuk input jam Non Reguler
  const NonRegulerTimeModal = () => (
    <Modal
      visible={showNonRegulerModal}
      transparent={true}
      animationType="fade"
      onRequestClose={() => setShowNonRegulerModal(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme.colors.card }]}>
          <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
            Atur Jam Notifikasi Non Reguler
          </Text>
          
          <Text style={[styles.modalLabel, { color: theme.colors.textSecondary }]}>
            Format: HH:MM (24 jam)
          </Text>
          
          <TextInput
            style={[styles.timeInput, { 
              backgroundColor: theme.colors.background,
              color: theme.colors.text,
              borderColor: theme.colors.border
            }]}
            value={tempJamNonReguler}
            onChangeText={setTempJamNonReguler}
            placeholder="15:00"
            placeholderTextColor={theme.colors.textSecondary}
            keyboardType="numbers-and-punctuation"
            maxLength={5}
          />
          
          <Text style={[styles.exampleText, { color: theme.colors.textSecondary }]}>
            Contoh: 15:00, 18:30, 19:45
          </Text>
          
          <View style={styles.modalButtons}>
            <TouchableOpacity
              style={[styles.modalButton, styles.cancelButton]}
              onPress={() => setShowNonRegulerModal(false)}
            >
              <Text style={styles.cancelButtonText}>Batal</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.modalButton, styles.saveModalButton]}
              onPress={handleSaveNonRegulerTime}
            >
              <Text style={styles.saveModalButtonText}>Simpan</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="chevron-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        
        <Text style={[styles.headerTitle, { color: theme.colors.text }]}>
          Pengaturan Notifikasi
        </Text>
        
        <View style={{ width: 40 }} />
      </View>
      
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Status Notifikasi */}
        <View style={[styles.settingCard, { backgroundColor: theme.colors.card }]}>
          <View style={styles.settingHeader}>
            <View style={styles.settingTitleContainer}>
              <Ionicons name="notifications" size={24} color={theme.colors.primary} />
              <View style={styles.settingTextContainer}>
                <Text style={[styles.settingTitle, { color: theme.colors.text }]}>
                  Notifikasi Jadwal
                </Text>
                <Text style={[styles.settingSubtitle, { color: theme.colors.textSecondary }]}>
                  {notifAktif ? "Aktif" : "Nonaktif"}
                </Text>
              </View>
            </View>
            <Switch
              value={notifAktif}
              onValueChange={setNotifAktif}
              trackColor={{ false: "#767577", true: theme.colors.primary }}
              thumbColor="#FFF"
            />
          </View>
          
          <Text style={[styles.settingDescription, { color: theme.colors.textSecondary }]}>
            Dapatkan pengingat jadwal kuliah sesuai kelas Anda
          </Text>
        </View>
        
        {/* Pengaturan Jam per Kelas */}
        <View style={[styles.settingCard, { backgroundColor: theme.colors.card }]}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            Atur Jam Notifikasi per Kelas
          </Text>
          
          {/* Jam Kelas Reguler */}
          <View style={styles.timeSetting}>
            <View style={styles.timeLabelContainer}>
              <View style={[styles.timeIconContainer, { backgroundColor: '#E8F5E9' }]}>
                <Ionicons name="sunny" size={20} color="#4CAF50" />
              </View>
              <View style={styles.timeTextContainer}>
                <Text style={[styles.timeLabel, { color: theme.colors.text }]}>
                  Kelas Reguler
                </Text>
                <Text style={[styles.timeSubLabel, { color: theme.colors.textSecondary }]}>
                  Notifikasi pagi untuk kelas reguler
                </Text>
              </View>
            </View>
            
            <TouchableOpacity
              style={[styles.timeButton, { 
                backgroundColor: theme.colors.surface,
                opacity: notifAktif ? 1 : 0.5
              }]}
              onPress={() => {
                setTempJamReguler(jamReguler);
                setShowRegulerModal(true);
              }}
              disabled={!notifAktif}
            >
              <Text style={[
                styles.timeButtonText, 
                { color: notifAktif ? theme.colors.text : theme.colors.textSecondary }
              ]}>
                {jamReguler}
              </Text>
              <Ionicons 
                name="create-outline" 
                size={20} 
                color={notifAktif ? theme.colors.primary : theme.colors.textSecondary} 
              />
            </TouchableOpacity>
          </View>
          
          {/* Separator */}
          <View style={[styles.separator, { backgroundColor: theme.colors.border }]} />
          
          {/* Jam Kelas Non Reguler */}
          <View style={styles.timeSetting}>
            <View style={styles.timeLabelContainer}>
              <View style={[styles.timeIconContainer, { backgroundColor: '#E3F2FD' }]}>
                <Ionicons name="moon" size={20} color="#2196F3" />
              </View>
              <View style={styles.timeTextContainer}>
                <Text style={[styles.timeLabel, { color: theme.colors.text }]}>
                  Kelas Non Reguler
                </Text>
                <Text style={[styles.timeSubLabel, { color: theme.colors.textSecondary }]}>
                  Notifikasi sore/malam untuk kelas non reguler
                </Text>
              </View>
            </View>
            
            <TouchableOpacity
              style={[styles.timeButton, { 
                backgroundColor: theme.colors.surface,
                opacity: notifAktif ? 1 : 0.5
              }]}
              onPress={() => {
                setTempJamNonReguler(jamNonReguler);
                setShowNonRegulerModal(true);
              }}
              disabled={!notifAktif}
            >
              <Text style={[
                styles.timeButtonText, 
                { color: notifAktif ? theme.colors.text : theme.colors.textSecondary }
              ]}>
                {jamNonReguler}
              </Text>
              <Ionicons 
                name="create-outline" 
                size={20} 
                color={notifAktif ? theme.colors.primary : theme.colors.textSecondary} 
              />
            </TouchableOpacity>
          </View>
          
          <View style={[styles.infoBox, { backgroundColor: theme.colors.surface + '80' }]}>
            <Ionicons name="information-circle-outline" size={16} color={theme.colors.primary} />
            <Text style={[styles.infoBoxText, { color: theme.colors.textSecondary }]}>
              Notifikasi akan dikirim setiap hari sesuai jadwal kelas Anda
            </Text>
          </View>
        </View>
        
        {/* Info Kelas Anda */}
        <View style={[
          styles.infoCard, 
          { 
            backgroundColor: theme.colors.primary + '15',
            borderLeftColor: theme.colors.primary,
            borderLeftWidth: 4
          }
        ]}>
          <Ionicons name="school" size={24} color={theme.colors.primary} />
          <View style={styles.infoCardContent}>
            <Text style={[styles.infoCardTitle, { color: theme.colors.primary }]}>
              Kelas Anda: {userData?.kelas || "Reguler"}
            </Text>
            <Text style={[styles.infoCardText, { color: theme.colors.text }]}>
              {userData?.jenisAkun === "Dosen" 
                ? `Anda akan menerima notifikasi untuk kelas ${userData?.kelas || "Reguler"}`
                : `Notifikasi untuk kelas ${userData?.kelas || "Reguler"} akan muncul jam ${userData?.kelas === "Non Reguler" ? jamNonReguler : jamReguler}`}
            </Text>
          </View>
        </View>
        
        {/* Tombol Aksi */}
        <View style={styles.buttonsContainer}>
          <TouchableOpacity
            style={[styles.testButton, { backgroundColor: "#FF9800" }]}
            onPress={testNotifikasi}
            disabled={loading || !notifAktif}
          >
            <Ionicons name="notifications-outline" size={20} color="#FFF" />
            <Text style={styles.testButtonText}>Test Notifikasi</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[
              styles.saveButton, 
              { backgroundColor: theme.colors.primary },
              loading && { opacity: 0.7 }
            ]}
            onPress={saveSettings}
            disabled={loading}
          >
            <Text style={styles.saveButtonText}>
              {loading ? "Menyimpan..." : "Simpan Pengaturan"}
            </Text>
          </TouchableOpacity>
        </View>
        
        {/* Status Saat Ini */}
        <View style={[styles.statusCard, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.statusTitle, { color: theme.colors.text }]}>
            Status Saat Ini
          </Text>
          
          <View style={styles.statusRow}>
            <Text style={[styles.statusLabel, { color: theme.colors.textSecondary }]}>
              Status Notifikasi:
            </Text>
            <View style={[
              styles.statusBadge, 
              { backgroundColor: notifAktif ? '#4CAF50' : '#9E9E9E' }
            ]}>
              <Text style={styles.statusBadgeText}>
                {notifAktif ? 'AKTIF' : 'NONAKTIF'}
              </Text>
            </View>
          </View>
          
          <View style={styles.statusRow}>
            <Text style={[styles.statusLabel, { color: theme.colors.textSecondary }]}>
              Kelas Reguler:
            </Text>
            <Text style={[styles.statusValue, { color: theme.colors.text }]}>
              {jamReguler}
            </Text>
          </View>
          
          <View style={styles.statusRow}>
            <Text style={[styles.statusLabel, { color: theme.colors.textSecondary }]}>
              Kelas Non Reguler:
            </Text>
            <Text style={[styles.statusValue, { color: theme.colors.text }]}>
              {jamNonReguler}
            </Text>
          </View>
          
          <View style={styles.statusRow}>
            <Text style={[styles.statusLabel, { color: theme.colors.textSecondary }]}>
              Kelas Anda:
            </Text>
            <View style={[styles.kelasBadge, { backgroundColor: theme.colors.primary }]}>
              <Text style={styles.kelasBadgeText}>
                {userData?.kelas || "Reguler"}
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
      
      {/* Modals */}
      <RegulerTimeModal />
      <NonRegulerTimeModal />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 16,
    paddingTop: 50,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  backButton: {
    padding: 8,
    marginRight: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "700",
    flex: 1,
    textAlign: "center",
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 30,
  },
  settingCard: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  settingHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  settingTitleContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  settingTextContainer: {
    marginLeft: 12,
  },
  settingTitle: {
    fontSize: 18,
    fontWeight: "600",
  },
  settingSubtitle: {
    fontSize: 14,
    marginTop: 2,
  },
  settingDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 20,
  },
  timeSetting: {
    marginBottom: 16,
  },
  timeLabelContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  timeIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  timeTextContainer: {
    flex: 1,
  },
  timeLabel: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 2,
  },
  timeSubLabel: {
    fontSize: 13,
  },
  timeButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E0E0E0",
  },
  timeButtonText: {
    fontSize: 18,
    fontWeight: "600",
  },
  separator: {
    height: 1,
    marginVertical: 16,
  },
  infoBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: 12,
    borderRadius: 8,
    marginTop: 12,
  },
  infoBoxText: {
    fontSize: 12,
    marginLeft: 8,
    flex: 1,
    lineHeight: 16,
  },
  infoCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 8,
    marginBottom: 20,
  },
  infoCardContent: {
    marginLeft: 12,
    flex: 1,
  },
  infoCardTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  infoCardText: {
    fontSize: 14,
    lineHeight: 20,
  },
  buttonsContainer: {
    gap: 12,
    marginBottom: 20,
  },
  testButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    borderRadius: 12,
  },
  testButtonText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 10,
  },
  saveButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
  },
  saveButtonText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "600",
  },
  statusCard: {
    padding: 20,
    borderRadius: 12,
    marginTop: 8,
  },
  statusTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 16,
  },
  statusRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  statusLabel: {
    fontSize: 14,
  },
  statusValue: {
    fontSize: 14,
    fontWeight: "600",
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusBadgeText: {
    color: "#FFF",
    fontSize: 12,
    fontWeight: "600",
  },
  kelasBadge: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 12,
  },
  kelasBadgeText: {
    color: "#FFF",
    fontSize: 12,
    fontWeight: "600",
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '90%',
    padding: 24,
    borderRadius: 16,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'center',
  },
  modalLabel: {
    fontSize: 14,
    marginBottom: 16,
    textAlign: 'center',
  },
  timeInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 16,
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 8,
  },
  exampleText: {
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 24,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#F5F5F5',
  },
  saveModalButton: {
    backgroundColor: '#2196F3',
  },
  cancelButtonText: {
    color: '#666',
    fontWeight: '600',
  },
  saveModalButtonText: {
    color: '#FFF',
    fontWeight: '600',
  },
});