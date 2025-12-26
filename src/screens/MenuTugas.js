import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Alert,
  RefreshControl,
  ActivityIndicator,
  Modal,
  TextInput,
  Platform,
  ScrollView,
} from "react-native";
import { Ionicons, MaterialIcons, Feather } from "@expo/vector-icons";
import { useTheme } from "../context/ThemeContext";
import { useUser } from "../context/UserContext";
import { 
  collection, 
  query, 
  getDocs, 
  onSnapshot,
  orderBy,
  deleteDoc,
  doc,
  addDoc,
  updateDoc,
  serverTimestamp,
  where 
} from "firebase/firestore";
import { db } from "../firebase";
import Toast from "react-native-toast-message";
import DateTimePicker from '@react-native-community/datetimepicker';

export default function MenuTugas({ navigation }) {
  const { theme } = useTheme();
  const { userData } = useUser();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  // State untuk modal buat/edit tugas
  const [modalVisible, setModalVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  
  // Form state
  const [judul, setJudul] = useState("");
  const [deskripsi, setDeskripsi] = useState("");
  const [deadline, setDeadline] = useState(new Date());
  const [mataKuliah, setMataKuliah] = useState("");
  const [showDatePicker, setShowDatePicker] = useState(false);
  
  // Fetch semua tugas dari Firestore
  const fetchTasks = async () => {
    try {
      setLoading(true);
      const tasksRef = collection(db, "tasks");
      const q = query(tasksRef, orderBy("createdAt", "desc"));
      
      const querySnapshot = await getDocs(q);
      const tasksList = [];
      
      for (const docSnap of querySnapshot.docs) {
        const task = { 
          id: docSnap.id, 
          ...docSnap.data(),
          deadlineDate: docSnap.data().deadline?.toDate(),
          createdAtDate: docSnap.data().createdAt?.toDate()
        };
        
        // Cek apakah user ini sudah mengerjakan tugas ini
        if (userData?.nim) {
          const submissionsRef = collection(db, "submissions");
          const submissionQuery = query(
            submissionsRef,
            where("taskId", "==", docSnap.id),
            where("studentNim", "==", userData.nim)
          );
          
          const submissionSnap = await getDocs(submissionQuery);
          if (!submissionSnap.empty) {
            const submission = submissionSnap.docs[0].data();
            task.mySubmission = {
              id: submissionSnap.docs[0].id,
              status: "submitted",
              submittedAt: submission.submittedAt?.toDate(),
              catatan: submission.catatan,
              fileUrl: submission.fileUrl
            };
          } else {
            task.mySubmission = null;
          }
        }
        
        // Hitung deadline
        if (task.deadlineDate) {
          const now = new Date();
          const diffTime = task.deadlineDate - now;
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          task.daysLeft = diffDays;
          task.isOverdue = diffDays < 0;
          task.isUrgent = diffDays >= 0 && diffDays <= 2;
        }
        
        tasksList.push(task);
      }
      
      setTasks(tasksList);
    } catch (error) {
      console.error("Error fetching tasks:", error);
      Toast.show({
        type: "error",
        text1: "Gagal memuat tugas",
        text2: error.message
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Real-time listener
  useEffect(() => {
    const tasksRef = collection(db, "tasks");
    const q = query(tasksRef, orderBy("createdAt", "desc"));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      fetchTasks();
    });
    
    return () => unsubscribe();
  }, []);

  // Refresh
  const onRefresh = () => {
    setRefreshing(true);
    fetchTasks();
  };

  // Buat tugas baru
  const handleCreateTask = async () => {
    if (!judul.trim() || !deskripsi.trim()) {
      Toast.show({
        type: "error",
        text1: "Form tidak lengkap",
        text2: "Judul dan deskripsi wajib diisi"
      });
      return;
    }

    try {
      const newTask = {
        judul: judul.trim(),
        deskripsi: deskripsi.trim(),
        deadline: deadline,
        mataKuliah: mataKuliah.trim() || "Umum",
        createdBy: userData?.nim || "unknown",
        createdByName: userData?.nama || "Anonim",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      await addDoc(collection(db, "tasks"), newTask);
      
      Toast.show({
        type: "success",
        text1: "Tugas dibuat",
        text2: "Tugas berhasil ditambahkan"
      });
      
      // Reset form
      setJudul("");
      setDeskripsi("");
      setMataKuliah("");
      setDeadline(new Date());
      setModalVisible(false);
      
    } catch (error) {
      console.error("Error creating task:", error);
      Toast.show({
        type: "error",
        text1: "Gagal membuat tugas",
        text2: error.message
      });
    }
  };

  // Edit tugas
  const handleEditTask = async () => {
    if (!judul.trim() || !deskripsi.trim() || !selectedTask) return;

    try {
      const taskRef = doc(db, "tasks", selectedTask.id);
      await updateDoc(taskRef, {
        judul: judul.trim(),
        deskripsi: deskripsi.trim(),
        deadline: deadline,
        mataKuliah: mataKuliah.trim() || "Umum",
        updatedAt: serverTimestamp()
      });
      
      Toast.show({
        type: "success",
        text1: "Tugas diperbarui",
        text2: "Perubahan berhasil disimpan"
      });
      
      // Reset
      setJudul("");
      setDeskripsi("");
      setMataKuliah("");
      setDeadline(new Date());
      setSelectedTask(null);
      setEditModalVisible(false);
      
    } catch (error) {
      Toast.show({
        type: "error",
        text1: "Gagal mengupdate",
        text2: error.message
      });
    }
  };
// Hapus tugas - VERSI TOAST SAJA
const handleDeleteTask = async (taskId, createdBy) => {
  // Hanya pembuat tugas yang bisa hapus
  if (createdBy !== userData?.nim) {
    Toast.show({
      type: "error",
      text1: "Tidak diizinkan",
      text2: "Hanya pembuat tugas yang dapat menghapus"
    });
    return;
  }

  try {
    // Hapus semua submission terlebih dahulu
    const submissionsRef = collection(db, "submissions");
    const q = query(submissionsRef, where("taskId", "==", taskId));
    const snapshot = await getDocs(q);
    
    const deletePromises = snapshot.docs.map(docSnap => 
      deleteDoc(doc(db, "submissions", docSnap.id))
    );
    
    await Promise.all(deletePromises);
    
    // Hapus tugas
    await deleteDoc(doc(db, "tasks", taskId));
    
    Toast.show({
      type: "success",
      text1: "Tugas dihapus",
      text2: "Tugas dan semua pengumpulan berhasil dihapus"
    });
  } catch (error) {
    Toast.show({
      type: "error",
      text1: "Gagal menghapus",
      text2: error.message
    });
  }
};

  // Buka form edit
  const openEditForm = (task) => {
    // Hanya pembuat tugas yang bisa edit
    if (task.createdBy !== userData?.nim) {
      Toast.show({
        type: "error",
        text1: "Tidak diizinkan",
        text2: "Hanya pembuat tugas yang dapat mengedit"
      });
      return;
    }

    setSelectedTask(task);
    setJudul(task.judul || "");
    setDeskripsi(task.deskripsi || "");
    setMataKuliah(task.mataKuliah || "");
    setDeadline(task.deadlineDate || new Date());
    setEditModalVisible(true);
  };

  // Format tanggal
  const formatDate = (date) => {
    if (!date) return "-";
    return date.toLocaleDateString('id-ID', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  // Render item tugas
  const renderTaskItem = ({ item }) => {
    const isMyTask = item.createdBy === userData?.nim;
    const hasSubmitted = !!item.mySubmission;
    
    return (
      <TouchableOpacity
        onPress={() => navigation.navigate("DetailTugas", { taskId: item.id })}
        style={[
          styles.taskCard, 
          { backgroundColor: theme.colors.card },
          item.isOverdue && styles.overdueCard,
          item.isUrgent && styles.urgentCard
        ]}
      >
        {/* Header */}
        <View style={styles.taskHeader}>
          <View style={styles.taskTitleContainer}>
            <MaterialIcons 
              name="assignment" 
              size={20} 
              color={isMyTask ? "#9C27B0" : (hasSubmitted ? "#4CAF50" : "#2196F3")} 
            />
            <View style={styles.titleWrapper}>
              <Text style={[styles.taskTitle, { color: theme.colors.text }]}>
                {item.judul}
              </Text>
              <Text style={[styles.taskCreator, { color: theme.colors.textSecondary }]}>
                oleh {item.createdByName} {isMyTask ? "(Tugas Anda)" : ""}
              </Text>
            </View>
          </View>
          
          {isMyTask && (
            <View style={styles.taskActions}>
              <TouchableOpacity 
                style={styles.actionBtn}
                onPress={(e) => {
                  e.stopPropagation();
                  openEditForm(item);
                }}
              >
                <Feather name="edit-2" size={16} color="#2196F3" />
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.actionBtn}
                onPress={(e) => {
                  e.stopPropagation();
                  handleDeleteTask(item.id, item.createdBy);
                }}
              >
                <Feather name="trash-2" size={16} color="#F44336" />
              </TouchableOpacity>
            </View>
          )}
        </View>
        
        {/* Deskripsi */}
        <Text style={[styles.taskDesc, { color: theme.colors.textSecondary }]} numberOfLines={2}>
          {item.deskripsi}
        </Text>
        
        {/* Info mata kuliah */}
        {item.mataKuliah && (
          <View style={styles.mataKuliahContainer}>
            <Ionicons name="book-outline" size={14} color="#666" />
            <Text style={[styles.mataKuliahText, { color: theme.colors.textSecondary }]}>
              {item.mataKuliah}
            </Text>
          </View>
        )}
        
        {/* Footer */}
        <View style={styles.taskFooter}>
          {/* Deadline */}
          <View style={styles.footerLeft}>
            <View style={styles.deadlineContainer}>
              <Ionicons name="calendar-outline" size={14} color="#666" />
              <Text style={[styles.deadlineText, { color: theme.colors.textSecondary }]}>
                {formatDate(item.deadlineDate)}
              </Text>
            </View>
            
            {item.daysLeft !== undefined && (
              <View style={[
                styles.daysLeftBadge,
                { 
                  backgroundColor: item.isOverdue ? "#F4433620" : 
                                  item.isUrgent ? "#FF980020" : "#4CAF5020" 
                }
              ]}>
                <Text style={[
                  styles.daysLeftText,
                  { 
                    color: item.isOverdue ? "#F44336" : 
                            item.isUrgent ? "#FF9800" : "#4CAF50" 
                  }
                ]}>
                  {item.isOverdue ? `Terlambat ${Math.abs(item.daysLeft)} hari` :
                   item.daysLeft === 0 ? "Hari ini!" :
                   item.daysLeft === 1 ? "Besok!" :
                   `${item.daysLeft} hari lagi`}
                </Text>
              </View>
            )}
          </View>
          
          {/* Status Badge */}
          <View style={[
            styles.statusBadge,
            { 
              backgroundColor: isMyTask ? "#9C27B020" :
                            hasSubmitted ? "#4CAF5020" : 
                            item.isOverdue ? "#F4433620" : "#2196F320" 
            }
          ]}>
            <Text style={[
              styles.statusBadgeText,
              { 
                color: isMyTask ? "#9C27B0" :
                       hasSubmitted ? "#4CAF50" : 
                       item.isOverdue ? "#F44336" : "#2196F3" 
              }
            ]}>
              {isMyTask ? "Tugas Anda" :
               hasSubmitted ? "Sudah Dikerjakan" :
               item.isOverdue ? "Terlambat" : "Belum Dikerjakan"}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  // Modal untuk buat tugas
  const renderCreateModal = () => (
    <Modal
      animationType="slide"
      transparent={true}
      visible={modalVisible}
      onRequestClose={() => setModalVisible(false)}
    >
        
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme.colors.background }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
              Buat Tugas Baru
            </Text>
            <TouchableOpacity onPress={() => setModalVisible(false)}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>
          
          <ScrollView style={styles.modalBody}>
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: theme.colors.text }]}>Judul Tugas</Text>
              <TextInput
                style={[styles.input, { 
                  backgroundColor: theme.colors.card,
                  color: theme.colors.text,
                  borderColor: theme.colors.border 
                }]}
                value={judul}
                onChangeText={setJudul}
                placeholder="Masukkan judul tugas"
                placeholderTextColor={theme.colors.textSecondary}
              />
            </View>
            
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: theme.colors.text }]}>Deskripsi</Text>
              <TextInput
                style={[styles.textarea, { 
                  backgroundColor: theme.colors.card,
                  color: theme.colors.text,
                  borderColor: theme.colors.border 
                }]}
                value={deskripsi}
                onChangeText={setDeskripsi}
                placeholder="Deskripsikan tugas..."
                placeholderTextColor={theme.colors.textSecondary}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
            </View>
            
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: theme.colors.text }]}>Mata Kuliah (opsional)</Text>
              <TextInput
                style={[styles.input, { 
                  backgroundColor: theme.colors.card,
                  color: theme.colors.text,
                  borderColor: theme.colors.border 
                }]}
                value={mataKuliah}
                onChangeText={setMataKuliah}
                placeholder="Contoh: Kecerdasan Buatan"
                placeholderTextColor={theme.colors.textSecondary}
              />
            </View>
            
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: theme.colors.text }]}>Deadline</Text>
              <TouchableOpacity 
                style={[styles.dateButton, { 
                  backgroundColor: theme.colors.card,
                  borderColor: theme.colors.border 
                }]}
                onPress={() => setShowDatePicker(true)}
              >
                <Ionicons name="calendar-outline" size={20} color={theme.colors.text} />
                <Text style={[styles.dateText, { color: theme.colors.text }]}>
                  {deadline.toLocaleDateString('id-ID', {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric'
                  })}
                </Text>
              </TouchableOpacity>
              
              {showDatePicker && (
                Platform.OS === 'web' ? (
                  <input
                    type="date"
                    value={deadline.toISOString().split('T')[0]}
                    onChange={(e) => {
                      const selected = new Date(e.target.value);
                      selected.setHours(23, 59, 0, 0);
                      setDeadline(selected);
                    }}
                    style={{
                      marginTop: 8,
                      padding: 8,
                      borderRadius: 6,
                      border: `1px solid ${theme.colors.border}`,
                      backgroundColor: theme.colors.card,
                      color: theme.colors.text
                    }}
                  />
                ) : (
                  <DateTimePicker
                    value={deadline}
                    mode="date"
                    display="default"
                    onChange={(event, selectedDate) => {
                      setShowDatePicker(false);
                      if (selectedDate) {
                        selectedDate.setHours(23, 59, 0, 0);
                        setDeadline(selectedDate);
                      }
                    }}
                  />
                )
              )}
            </View>
          </ScrollView>
          
          <View style={styles.modalFooter}>
            <TouchableOpacity 
              style={[styles.cancelButton, { borderColor: theme.colors.border }]}
              onPress={() => setModalVisible(false)}
            >
              <Text style={[styles.cancelButtonText, { color: theme.colors.text }]}>
                Batal
              </Text>
            </TouchableOpacity>
             
            <TouchableOpacity 
              style={[styles.submitButton, { backgroundColor: theme.colors.primary }]}
              onPress={handleCreateTask}
            >
              <Text style={styles.submitButtonText}>Buat Tugas</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  // Modal untuk edit tugas
  const renderEditModal = () => (
    <Modal
      animationType="slide"
      transparent={true}
      visible={editModalVisible}
      onRequestClose={() => setEditModalVisible(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme.colors.background }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
              Edit Tugas
            </Text>
            <TouchableOpacity onPress={() => setEditModalVisible(false)}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>
          
          <ScrollView style={styles.modalBody}>
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: theme.colors.text }]}>Judul Tugas</Text>
              <TextInput
                style={[styles.input, { 
                  backgroundColor: theme.colors.card,
                  color: theme.colors.text,
                  borderColor: theme.colors.border 
                }]}
                value={judul}
                onChangeText={setJudul}
                placeholder="Masukkan judul tugas"
                placeholderTextColor={theme.colors.textSecondary}
              />
            </View>
            
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: theme.colors.text }]}>Deskripsi</Text>
              <TextInput
                style={[styles.textarea, { 
                  backgroundColor: theme.colors.card,
                  color: theme.colors.text,
                  borderColor: theme.colors.border 
                }]}
                value={deskripsi}
                onChangeText={setDeskripsi}
                placeholder="Deskripsikan tugas..."
                placeholderTextColor={theme.colors.textSecondary}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
            </View>
            
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: theme.colors.text }]}>Mata Kuliah (opsional)</Text>
              <TextInput
                style={[styles.input, { 
                  backgroundColor: theme.colors.card,
                  color: theme.colors.text,
                  borderColor: theme.colors.border 
                }]}
                value={mataKuliah}
                onChangeText={setMataKuliah}
                placeholder="Contoh: Kecerdasan Buatan"
                placeholderTextColor={theme.colors.textSecondary}
              />
            </View>
            
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: theme.colors.text }]}>Deadline</Text>
              <TouchableOpacity 
                style={[styles.dateButton, { 
                  backgroundColor: theme.colors.card,
                  borderColor: theme.colors.border 
                }]}
                onPress={() => setShowDatePicker(true)}
              >
                <Ionicons name="calendar-outline" size={20} color={theme.colors.text} />
                <Text style={[styles.dateText, { color: theme.colors.text }]}>
                  {deadline.toLocaleDateString('id-ID', {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric'
                  })}
                </Text>
              </TouchableOpacity>
              
              {showDatePicker && (
                Platform.OS === 'web' ? (
                  <input
                    type="date"
                    value={deadline.toISOString().split('T')[0]}
                    onChange={(e) => {
                      const selected = new Date(e.target.value);
                      selected.setHours(23, 59, 0, 0);
                      setDeadline(selected);
                    }}
                    style={{
                      marginTop: 8,
                      padding: 8,
                      borderRadius: 6,
                      border: `1px solid ${theme.colors.border}`,
                      backgroundColor: theme.colors.card,
                      color: theme.colors.text
                    }}
                  />
                ) : (
                  <DateTimePicker
                    value={deadline}
                    mode="date"
                    display="default"
                    onChange={(event, selectedDate) => {
                      setShowDatePicker(false);
                      if (selectedDate) {
                        selectedDate.setHours(23, 59, 0, 0);
                        setDeadline(selectedDate);
                      }
                    }}
                  />
                )
              )}
            </View>
          </ScrollView>
          
          <View style={styles.modalFooter}>
            <TouchableOpacity 
              style={[styles.cancelButton, { borderColor: theme.colors.border }]}
              onPress={() => setEditModalVisible(false)}
            >
              <Text style={[styles.cancelButtonText, { color: theme.colors.text }]}>
                Batal
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.submitButton, { backgroundColor: theme.colors.primary }]}
              onPress={handleEditTask}
            >
              <Text style={styles.submitButtonText}>Simpan Perubahan</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  return (
    
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
           <TouchableOpacity 
        style={styles.backButton} 
        onPress={() => navigation.goBack()}
      >
        <Ionicons name="chevron-back" size={24} color={theme.colors.text} />
      </TouchableOpacity>
            <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
   
        <View>
            
          <Text style={[styles.headerTitle, { color: theme.colors.text }]}>
            Tugas
          </Text>
          <Text style={[styles.headerSubtitle, { color: theme.colors.textSecondary }]}>
            {tasks.length} tugas tersedia
          </Text>
        </View>
        
        <TouchableOpacity 
          style={[styles.addButton, { backgroundColor: theme.colors.primary }]}
          onPress={() => setModalVisible(true)}
        >
          <Ionicons name="add" size={24} color="#FFF" />
        </TouchableOpacity>
      </View>
      
      {/* Statistik */}
      <View style={[styles.statsContainer, { backgroundColor: theme.colors.card }]}>
        <View style={styles.statItem}>
          <Text style={[styles.statNumber, { color: theme.colors.text }]}>
            {tasks.length}
          </Text>
          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
            Total Tugas
          </Text>
        </View>
        
        <View style={styles.statDivider} />
        
     <View style={styles.statItem}>
  <Text style={[styles.statNumber, { color: "#2196F3" }]}>
    {tasks.filter(t => t.createdBy !== userData?.nim && !t.mySubmission).length}
  </Text>
  <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
    Belum Dikerjakan
  </Text>
</View>
        
        <View style={styles.statDivider} />
        
        <View style={styles.statItem}>
          <Text style={[styles.statNumber, { color: "#4CAF50" }]}>
            {tasks.filter(t => t.mySubmission).length}
          </Text>
          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
            Dikerjakan
          </Text>
        </View>
      </View>
      
      {/* Loading */}
      {loading && !refreshing ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>
            Memuat tugas...
          </Text>
        </View>
      ) : (
        <FlatList
          data={tasks}
          renderItem={renderTaskItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContainer}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[theme.colors.primary]}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="document-text-outline" size={64} color="#CCC" />
              <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
                Belum ada tugas
              </Text>
              <TouchableOpacity 
                style={[styles.emptyButton, { backgroundColor: theme.colors.primary }]}
                onPress={() => setModalVisible(true)}
              >
                <Text style={styles.emptyButtonText}>Buat Tugas Pertama</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}
      
      {/* Modals */}
      {renderCreateModal()}
      {renderEditModal()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    marginTop:70
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "700",
  },
  headerSubtitle: {
    fontSize: 14,
    marginTop: 2,
  },
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
  },
  statsContainer: {
    flexDirection: "row",
    marginHorizontal: 16,
    marginVertical: 12,
    padding: 16,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statItem: {
    flex: 1,
    alignItems: "center",
  },
  statNumber: {
    fontSize: 24,
    fontWeight: "700",
  },
  statLabel: {
    fontSize: 12,
    marginTop: 4,
  },
  statDivider: {
    width: 1,
    backgroundColor: "#E5E7EB",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
  },
  listContainer: {
    padding: 16,
    paddingBottom: 30,
  },
  taskCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  overdueCard: {
    borderLeftWidth: 4,
    borderLeftColor: "#F44336",
  },
    backButton: { position: "absolute", top: 25, left: 20, padding: 6 },
  urgentCard: {
    borderLeftWidth: 4,
    borderLeftColor: "#FF9800",
  },
  taskHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  taskTitleContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  titleWrapper: {
    flex: 1,
    marginLeft: 10,
  },
  taskTitle: {
    fontSize: 16,
    fontWeight: "600",
  },
  taskCreator: {
    fontSize: 12,
    marginTop: 2,
  },
  taskActions: {
    flexDirection: "row",
  },
  actionBtn: {
    padding: 6,
    marginLeft: 8,
  },
  taskDesc: {
    fontSize: 14,
    marginBottom: 12,
    lineHeight: 20,
  },
  mataKuliahContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  mataKuliahText: {
    fontSize: 12,
    marginLeft: 6,
  },
  taskFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
  },
  footerLeft: {
    flex: 1,
  },
  deadlineContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
  },
  deadlineText: {
    fontSize: 12,
    marginLeft: 6,
  },
  daysLeftBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  daysLeftText: {
    fontSize: 11,
    fontWeight: "600",
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 12,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: "600",
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    marginTop: 16,
    marginBottom: 24,
  },
  emptyButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  emptyButtonText: {
    color: "#FFF",
    fontWeight: "600",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: "90%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "600",
  },
  modalBody: {
    padding: 20,
  },
  formGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  textarea: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 14,
    minHeight: 100,
  },
  dateButton: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  dateText: {
    fontSize: 14,
    marginLeft: 8,
  },
  modalFooter: {
    flexDirection: "row",
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
    marginRight: 8,
  },
  cancelButtonText: {
    fontSize: 14,
    fontWeight: "600",
  },
  submitButton: {
    flex: 2,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
    marginLeft: 8,
  },
  submitButtonText: {
    color: "#FFF",
    fontSize: 14,
    fontWeight: "600",
  },
});