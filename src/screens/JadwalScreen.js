import React, { useState, useEffect, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
  FlatList,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../context/ThemeContext";
import { useUser } from "../context/UserContext";
import { collection, query, where, getDocs } from "firebase/firestore";
import { db } from "../firebase";

const { width } = Dimensions.get("window");
const DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const MONTHS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

export default function JadwalScreen({ navigation }) {
  const { theme } = useTheme();
  const { userData } = useUser();
  const [loading, setLoading] = useState(true);
  const [allJadwal, setAllJadwal] = useState([]);
  
  // State untuk calendar
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [calendarDays, setCalendarDays] = useState([]);

  // Data hardcoded sesuai input kamu
  const jadwalDefault = [
    // SENIN
    {
      id: 1,
      hari: "Senin",
      mataKuliah: "Bahasa Inggris III",
      waktu: "13.30 - 15.10",
      waktuMulai: "13:30",
      waktuSelesai: "15:10",
      ruangan: "A204",
      kelas: "Aziz",
      dosen: "Bu Eva Meldi Kulsum, S.Hum, M.Pd",
      semester: 5,
      jenisKelas: "Reguler",
      warna: "#FF6B6B",
    },
    // SELASA
    {
      id: 2,
      hari: "Selasa",
      mataKuliah: "Rekayasa Sistem Informasi",
      waktu: "07.30 - 10.00",
      waktuMulai: "07:30",
      waktuSelesai: "10:00",
      ruangan: "A212",
      kelas: "Reggi",
      dosen: "Pak M. Fahmi Nugraha, M.Kom",
      semester: 5,
      jenisKelas: "Reguler",
      warna: "#4ECDC4",
    },
    {
      id: 3,
      hari: "Selasa",
      mataKuliah: "Manajemen Resiko TI",
      waktu: "10.10 - 11.50",
      waktuMulai: "10:10",
      waktuSelesai: "11:50",
      ruangan: "A204",
      kelas: "Tiara",
      dosen: "Pak Miki Wijaya, S.T, M.Kom",
      semester: 5,
      jenisKelas: "Reguler",
      warna: "#FFD166",
    },
    {
      id: 4,
      hari: "Selasa", 
      mataKuliah: "Pemrograman Mobile 2",
      waktu: "13.00 - 15.40",
      waktuMulai: "13:00",
      waktuSelesai: "15:40",
      ruangan: "B302",
      kelas: "Wini",
      dosen: "Pak Iin Solihin, S.T, M.Kom",
      semester: 5,
      jenisKelas: "Reguler",
      warna: "#06D6A0",
    },
    // RABU
    {
      id: 5,
      hari: "Rabu",
      mataKuliah: "Testing & Implementasi SI",
      waktu: "07.30 - 10.00", 
      waktuMulai: "07:30",
      waktuSelesai: "10:00",
      ruangan: "A204",
      kelas: "Yogi",
      dosen: "Bu Sofia Dewi S.T, M.Kom",
      semester: 5,
      jenisKelas: "Reguler",
      warna: "#118AB2",
    },
    {
      id: 6,
      hari: "Rabu",
      mataKuliah: "KPAM V",
      waktu: "10.00 - 11.00",
      waktuMulai: "10:00",
      waktuSelesai: "11:00",
      ruangan: "A204",
      kelas: "Nella", 
      dosen: "Pak Yanyan Suryana, M.E",
      semester: 5,
      jenisKelas: "Reguler",
      warna: "#EF476F",
    },
    {
      id: 7,
      hari: "Rabu",
      mataKuliah: "Kontrol & Audit SI",
      waktu: "13.00 - 15.30",
      waktuMulai: "13:00",
      waktuSelesai: "15:30",
      ruangan: "A204",
      kelas: "Yadi",
      dosen: "Pak Nano Suryatna, S.E, M.Kom, A.K, CA",
      semester: 5,
      jenisKelas: "Reguler",
      warna: "#073B4C",
    },
    // KAMIS
    {
      id: 8,
      hari: "Kamis",
      mataKuliah: "Statistik Komputasi",
      waktu: "08.20 - 10.00",
      waktuMulai: "08:20",
      waktuSelesai: "10:00",
      ruangan: "Labjar",
      kelas: "Reza",
      dosen: "Pak Nova Indrayana Y., S.T, M.Kom",
      semester: 5,
      jenisKelas: "Reguler",
      warna: "#7209B7",
    },
    {
      id: 9,
      hari: "Kamis",
      mataKuliah: "Leadership & Communication Skill",
      waktu: "10.10 - 12.30",
      waktuMulai: "10:10",
      waktuSelesai: "12:30",
      ruangan: "A210", 
      kelas: "Puja",
      dosen: "Bu Yelly A.M. Salam, Dra., M.Pd",
      semester: 5,
      jenisKelas: "Reguler",
      warna: "#F3722C",
    },
  ];

  // Generate calendar days
  useEffect(() => {
    generateCalendar();
  }, [currentMonth, currentYear]);

  // Load jadwal
  useEffect(() => {
    loadJadwal();
  }, []);

  const generateCalendar = () => {
    const firstDay = new Date(currentYear, currentMonth, 1);
    const lastDay = new Date(currentYear, currentMonth + 1, 0);
    const startDay = firstDay.getDay();
    const daysInMonth = lastDay.getDate();
    
    const today = new Date();
    const currentDate = today.getDate();
    const currentMonthNow = today.getMonth();
    const currentYearNow = today.getFullYear();

    const days = [];
    
    // Add empty cells for days before the first day of month
    for (let i = 0; i < startDay; i++) {
      days.push({ day: null, isToday: false, isCurrentMonth: false, date: null });
    }

    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(currentYear, currentMonth, day);
      const isToday = 
        day === currentDate && 
        currentMonth === currentMonthNow && 
        currentYear === currentYearNow;
      
      const dayName = DAYS[date.getDay()];
      const jadwalHariIni = getJadwalForDay(dayName, day);
      
      days.push({
        day,
        isToday,
        isCurrentMonth: true,
        date,
        dayName,
        hasJadwal: jadwalHariIni.length > 0,
        jadwalCount: jadwalHariIni.length,
        jadwal: jadwalHariIni,
      });
    }

    setCalendarDays(days);
  };

  const getJadwalForDay = (dayName, dayNumber) => {
    if (!allJadwal || allJadwal.length === 0) return [];
    
    // Filter jadwal berdasarkan nama hari
    return allJadwal.filter(jadwal => jadwal.hari === dayName);
  };

const getStatusJadwal = (jadwal) => {
  const now = new Date();
  
  // Dapatkan hari ini dalam format yang sama dengan data jadwal
  const hariIni = DAYS[now.getDay()]; // 'Minggu', 'Senin', dll
  
  // Cek apakah hari ini sama dengan hari jadwal
  if (hariIni !== jadwal.hari) {
    return "lain_hari";
  }
  
  // Parse waktu jadwal
  const [mulaiHour, mulaiMinute] = jadwal.waktuMulai.split(':').map(Number);
  const [selesaiHour, selesaiMinute] = jadwal.waktuSelesai.split(':').map(Number);
  
  const waktuMulai = new Date();
  waktuMulai.setHours(mulaiHour, mulaiMinute, 0, 0);
  
  const waktuSelesai = new Date();
  waktuSelesai.setHours(selesaiHour, selesaiMinute, 0, 0);
  
  // Cek status berdasarkan waktu sekarang
  if (now < waktuMulai) {
    return "akan_berjalan";
  } else if (now >= waktuMulai && now <= waktuSelesai) {
    return "sedang_berjalan";
  } else {
    return "sudah_berakhir";
  }
};

  const loadJadwal = async () => {
    setLoading(true);
    
    try {
      // Coba load dari Firestore dulu
      const schedulesRef = collection(db, "schedules");
      const q = query(
        schedulesRef,
        where("semester", "==", userData?.semester || 5),
        where("jenisKelas", "==", userData?.kelas || "Reguler")
      );
      
      const querySnapshot = await getDocs(q);
      
      if (!querySnapshot.empty) {
        // Jika ada di Firestore
        const jadwalFirestore = [];
        querySnapshot.forEach((doc) => {
          const data = doc.data();
          jadwalFirestore.push({ 
            id: doc.id, 
            ...data,
            warna: data.warna || getRandomColor(),
            waktuMulai: data.waktuMulai || "08:00",
            waktuSelesai: data.waktuSelesai || "10:00"
          });
        });
        
        setAllJadwal(jadwalFirestore);
      } else {
        // Jika kosong, pakai default
        setAllJadwal(jadwalDefault);
      }
    } catch (error) {
      console.error("Error loading schedule:", error);
      // Fallback ke default
      setAllJadwal(jadwalDefault);
    } finally {
      setLoading(false);
    }
  };

  const getRandomColor = () => {
    const colors = [
      '#FF6B6B', '#4ECDC4', '#FFD166', '#06D6A0',
      '#118AB2', '#EF476F', '#073B4C', '#7209B7',
      '#F3722C', '#43AA8B', '#577590', '#F94144'
    ];
    return colors[Math.floor(Math.random() * colors.length)];
  };

  const navigateMonth = (direction) => {
    if (direction === 'prev') {
      if (currentMonth === 0) {
        setCurrentMonth(11);
        setCurrentYear(currentYear - 1);
      } else {
        setCurrentMonth(currentMonth - 1);
      }
    } else {
      if (currentMonth === 11) {
        setCurrentMonth(0);
        setCurrentYear(currentYear + 1);
      } else {
        setCurrentMonth(currentMonth + 1);
      }
    }
  };

  const goToToday = () => {
    const today = new Date();
    setCurrentMonth(today.getMonth());
    setCurrentYear(today.getFullYear());
    setSelectedDate(today);
  };

  const renderCalendarHeader = () => (
    <View style={[styles.calendarHeader, { backgroundColor: theme.colors.surface }]}>
      <TouchableOpacity onPress={() => navigateMonth('prev')} style={styles.monthNavButton}>
        <Ionicons name="chevron-back" size={24} color={theme.colors.text} />
      </TouchableOpacity>
      
      <View style={styles.monthYearContainer}>
        <Text style={[styles.monthYearText, { color: theme.colors.text }]}>
          {MONTHS[currentMonth]} {currentYear}
        </Text>
        <TouchableOpacity onPress={goToToday} style={styles.todayButton}>
          <Text style={styles.todayButtonText}>Hari Ini</Text>
        </TouchableOpacity>
      </View>
      
      <TouchableOpacity onPress={() => navigateMonth('next')} style={styles.monthNavButton}>
        <Ionicons name="chevron-forward" size={24} color={theme.colors.text} />
      </TouchableOpacity>
    </View>
  );

  const renderDayNames = () => (
    <View style={styles.dayNamesRow}>
      {DAYS.map((day, index) => (
        <View key={index} style={styles.dayNameCell}>
          <Text style={[styles.dayNameText, { color: theme.colors.textSecondary }]}>
            {day.substring(0, 3)}
          </Text>
        </View>
      ))}
    </View>
  );

  const renderCalendarDay = ({ item, index }) => {
    if (!item.isCurrentMonth) {
      return <View key={index} style={styles.emptyDayCell} />;
    }

    const isSelected = 
      selectedDate.getDate() === item.day &&
      selectedDate.getMonth() === currentMonth &&
      selectedDate.getFullYear() === currentYear;

    return (
      <TouchableOpacity
        key={index}
        style={[
          styles.dayCell,
          item.isToday && styles.todayCell,
          isSelected && styles.selectedCell,
          { borderColor: theme.colors.border }
        ]}
        onPress={() => {
          if (item.date) {
            setSelectedDate(item.date);
          }
        }}
      >
        <View style={styles.dayNumberContainer}>
          <Text style={[
            styles.dayNumber,
            { color: theme.colors.text },
            item.isToday && styles.todayDayNumber,
            isSelected && styles.selectedDayNumber
          ]}>
            {item.day}
          </Text>
        </View>

        {/* Jadwal indicators */}
        {item.hasJadwal && (
          <View style={styles.jadwalIndicators}>
            {item.jadwal.slice(0, 3).map((jadwal, idx) => (
              <View
                key={idx}
                style={[
                  styles.jadwalIndicator,
                  { backgroundColor: jadwal.warna }
                ]}
              />
            ))}
            {item.jadwalCount > 3 && (
              <Text style={[styles.moreText, { color: theme.colors.textSecondary }]}>
                +{item.jadwalCount - 3}
              </Text>
            )}
          </View>
        )}

        {/* Today indicator */}
        {item.isToday && (
          <View style={[styles.todayDot, { backgroundColor: theme.colors.primary }]} />
        )}
      </TouchableOpacity>
    );
  };

  const renderCalendarGrid = () => (
    <View style={styles.calendarGrid}>
      {renderDayNames()}
      <View style={styles.calendarDays}>
        {calendarDays.map((day, index) => renderCalendarDay({ item: day, index }))}
      </View>
    </View>
  );

  const getJadwalForSelectedDate = () => {
    const dayName = DAYS[selectedDate.getDay()];
    return allJadwal.filter(jadwal => jadwal.hari === dayName);
  };

  const renderSelectedDateJadwal = () => {
    const jadwalHariIni = getJadwalForSelectedDate();
    const today = new Date();
    const isToday = 
      selectedDate.getDate() === today.getDate() &&
      selectedDate.getMonth() === today.getMonth() &&
      selectedDate.getFullYear() === today.getFullYear();

    if (jadwalHariIni.length === 0) {
      return (
        <View style={styles.emptyJadwalContainer}>
          <Ionicons name="calendar-outline" size={48} color={theme.colors.textSecondary} />
          <Text style={[styles.emptyJadwalText, { color: theme.colors.textSecondary }]}>
            Tidak ada jadwal untuk {DAYS[selectedDate.getDay()]}
          </Text>
          {isToday && (
            <Text style={[styles.emptySubtext, { color: theme.colors.textSecondary }]}>
              Yeay! Hari ini libur 🎉
            </Text>
          )}
        </View>
      );
    }

    return (
      <ScrollView style={styles.jadwalList}>
        {jadwalHariIni.map((jadwal, index) => {
          const status = isToday ? getStatusJadwal(jadwal) : "lain_hari";
          
          return (
            <View 
              key={index} 
              style={[
                styles.jadwalCard,
                { 
                  backgroundColor: theme.colors.card,
                  borderLeftColor: jadwal.warna,
                  borderLeftWidth: 4,
                }
              ]}
            >
              <View style={styles.jadwalCardHeader}>
                <View style={styles.jadwalTimeContainer}>
                  <Ionicons name="time-outline" size={16} color={theme.colors.primary} />
                  <Text style={[styles.jadwalTime, { color: theme.colors.text }]}>
                    {jadwal.waktu}
                  </Text>
                </View>
                
                {isToday && status !== "lain_hari" && (
                  <View style={[
                    styles.statusBadge,
                    { 
                      backgroundColor: 
                        status === "sedang_berjalan" ? '#4CAF50' :
                        status === "akan_berjalan" ? '#2196F3' :
                        '#9E9E9E'
                    }
                  ]}>
                    <Text style={styles.statusText}>
                      {status === "sedang_berjalan" ? '🔴 LIVE' :
                       status === "akan_berjalan" ? '⏰ Akan Dimulai' :
                       '✅ Selesai'}
                    </Text>
                  </View>
                )}
              </View>
              
              <Text style={[styles.mataKuliahText, { color: theme.colors.text }]}>
                {jadwal.mataKuliah}
              </Text>
              
              <View style={styles.jadwalDetails}>
                <View style={styles.detailRow}>
                  <Ionicons name="location-outline" size={14} color={theme.colors.textSecondary} />
                  <Text style={[styles.detailText, { color: theme.colors.textSecondary }]}>
                    {jadwal.ruangan}
                  </Text>
                </View>
                
                <View style={styles.detailRow}>
                  <Ionicons name="person-outline" size={14} color={theme.colors.textSecondary} />
                  <Text style={[styles.detailText, { color: theme.colors.textSecondary }]}>
                    {jadwal.dosen}
                  </Text>
                </View>
                
                <View style={styles.detailRow}>
                  <Ionicons name="people-outline" size={14} color={theme.colors.textSecondary} />
                  <Text style={[styles.detailText, { color: theme.colors.textSecondary }]}>
                    Kelas: {jadwal.kelas}
                  </Text>
                </View>
              </View>
            </View>
          );
        })}
      </ScrollView>
    );
  };

  const renderSummary = () => {
    const jadwalToday = getJadwalForSelectedDate();
    const today = new Date();
    const isToday = 
      selectedDate.getDate() === today.getDate() &&
      selectedDate.getMonth() === today.getMonth() &&
      selectedDate.getFullYear() === today.getFullYear();
    
    if (!isToday || jadwalToday.length === 0) return null;

    const sedangBerjalan = jadwalToday.filter(j => getStatusJadwal(j) === "sedang_berjalan").length;
    const akanBerjalan = jadwalToday.filter(j => getStatusJadwal(j) === "akan_berjalan").length;
    const sudahSelesai = jadwalToday.filter(j => getStatusJadwal(j) === "sudah_berakhir").length;

    return (
      <View style={[styles.summaryCard, { backgroundColor: theme.colors.card }]}>
        <Text style={[styles.summaryTitle, { color: theme.colors.text }]}>
          Ringkasan Hari Ini
        </Text>
        <View style={styles.summaryStats}>
          <View style={styles.statItem}>
            <View style={[styles.statIcon, { backgroundColor: '#4CAF50' }]}>
              <Ionicons name="play-circle" size={16} color="#FFF" />
            </View>
            <Text style={[styles.statNumber, { color: theme.colors.text }]}>
              {sedangBerjalan}
            </Text>
            <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
              Sedang Berjalan
            </Text>
          </View>
          
          <View style={styles.statItem}>
            <View style={[styles.statIcon, { backgroundColor: '#2196F3' }]}>
              <Ionicons name="time" size={16} color="#FFF" />
            </View>
            <Text style={[styles.statNumber, { color: theme.colors.text }]}>
              {akanBerjalan}
            </Text>
            <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
              Akan Berjalan
            </Text>
          </View>
          
          <View style={styles.statItem}>
            <View style={[styles.statIcon, { backgroundColor: '#9E9E9E' }]}>
              <Ionicons name="checkmark-circle" size={16} color="#FFF" />
            </View>
            <Text style={[styles.statNumber, { color: theme.colors.text }]}>
              {sudahSelesai}
            </Text>
            <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
              Sudah Selesai
            </Text>
          </View>
        </View>
      </View>
    );
  };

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
        
        <View style={styles.headerCenter}>
          <Text style={[styles.headerTitle, { color: theme.colors.text }]}>
            Kalender Jadwal
          </Text>
          <Text style={[styles.headerSubtitle, { color: theme.colors.textSecondary }]}>
            Semester {userData?.semester || 5} • {userData?.kelas || "Reguler"}
          </Text>
        </View>
        
        <TouchableOpacity 
          style={styles.settingButton}
          onPress={() => navigation.navigate("SettingNotifikasi")}
        >
          <Ionicons name="notifications-outline" size={24} color={theme.colors.text} />
        </TouchableOpacity>
      </View>

      {/* Calendar Section */}
      <ScrollView style={styles.scrollView}>
        {/* Calendar Header */}
        {renderCalendarHeader()}
        
        {/* Calendar Grid */}
        {renderCalendarGrid()}
        
        {/* Selected Date */}
        <View style={styles.selectedDateContainer}>
          <Text style={[styles.selectedDateText, { color: theme.colors.text }]}>
            {DAYS[selectedDate.getDay()]}, {selectedDate.getDate()} {MONTHS[selectedDate.getMonth()]} {selectedDate.getFullYear()}
          </Text>
        </View>
        
        {/* Summary */}
        {renderSummary()}
        
        {/* Loading */}
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>
              Memuat jadwal...
            </Text>
          </View>
        ) : (
          <>
            {/* Jadwal List */}
            {renderSelectedDateJadwal()}
            
            {/* Legend */}
            <View style={[styles.legendCard, { backgroundColor: theme.colors.card }]}>
              <Text style={[styles.legendTitle, { color: theme.colors.text }]}>
                Keterangan:
              </Text>
              <View style={styles.legendItems}>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: '#4CAF50' }]} />
                  <Text style={[styles.legendText, { color: theme.colors.text }]}>
                    Sedang Berjalan
                  </Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: '#2196F3' }]} />
                  <Text style={[styles.legendText, { color: theme.colors.text }]}>
                    Akan Berjalan
                  </Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: '#9E9E9E' }]} />
                  <Text style={[styles.legendText, { color: theme.colors.text }]}>
                    Sudah Selesai
                  </Text>
                </View>
              </View>
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 16,
    paddingTop: 50,
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  backButton: {
    padding: 8,
    marginRight: 8,
  },
  headerCenter: {
    flex: 1,
    marginLeft: 8,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "700",
  },
  headerSubtitle: {
    fontSize: 14,
    marginTop: 2,
  },
  settingButton: {
    padding: 8,
  },
  scrollView: {
    flex: 1,
  },
  
  // Calendar Header
  calendarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginTop: 8,
  },
  monthNavButton: {
    padding: 8,
  },
  monthYearContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthYearText: {
    fontSize: 20,
    fontWeight: '600',
    marginRight: 12,
  },
  todayButton: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  todayButtonText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
  },
  
  // Calendar Grid
  calendarGrid: {
    paddingHorizontal: 16,
    marginTop: 8,
  },
  dayNamesRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  dayNameCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
  },
  dayNameText: {
    fontSize: 12,
    fontWeight: '600',
  },
  calendarDays: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: (width - 32) / 7,
    height: 70,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 4,
    justifyContent: 'space-between',
  },
  emptyDayCell: {
    width: (width - 32) / 7,
    height: 70,
  },
  todayCell: {
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    borderColor: '#3B82F6',
  },
  selectedCell: {
    backgroundColor: 'rgba(59, 130, 246, 0.2)',
    borderColor: '#3B82F6',
    borderWidth: 2,
  },
  dayNumberContainer: {
    alignItems: 'flex-end',
  },
  dayNumber: {
    fontSize: 14,
    fontWeight: '500',
  },
  todayDayNumber: {
    color: '#3B82F6',
    fontWeight: 'bold',
  },
  selectedDayNumber: {
    color: '#3B82F6',
    fontWeight: 'bold',
  },
  jadwalIndicators: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginTop: 2,
  },
  jadwalIndicator: {
    width: 4,
    height: 4,
    borderRadius: 2,
    marginHorizontal: 1,
    marginVertical: 1,
  },
  moreText: {
    fontSize: 8,
    marginLeft: 2,
  },
  todayDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 2,
  },
  
  // Selected Date
  selectedDateContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginTop: 16,
  },
  selectedDateText: {
    fontSize: 18,
    fontWeight: '600',
  },
  
  // Summary Card
  summaryCard: {
    marginHorizontal: 16,
    marginTop: 4,
    marginBottom: 16,
    padding: 16,
    borderRadius: 12,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  summaryStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  statNumber: {
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  statLabel: {
    fontSize: 11,
    textAlign: 'center',
    marginTop: 2,
  },
  
  // Jadwal List
  emptyJadwalContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
    marginHorizontal: 16,
  },
  emptyJadwalText: {
    fontSize: 16,
    marginTop: 16,
    marginBottom: 8,
    textAlign: "center",
  },
  emptySubtext: {
    fontSize: 14,
    textAlign: "center",
  },
  jadwalList: {
    maxHeight: 300,
    marginHorizontal: 16,
  },
  jadwalCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  jadwalCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  jadwalTimeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  jadwalTime: {
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 6,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#FFF',
  },
  mataKuliahText: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
  },
  jadwalDetails: {
    marginTop: 8,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  detailText: {
    fontSize: 13,
    marginLeft: 8,
    flex: 1,
  },
  
  // Loading
  loadingContainer: {
    paddingVertical: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
  },
  
  // Legend
  legendCard: {
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 30,
    padding: 16,
    borderRadius: 12,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  legendTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
  },
  legendItems: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 6,
  },
  legendText: {
    fontSize: 12,
  },
});