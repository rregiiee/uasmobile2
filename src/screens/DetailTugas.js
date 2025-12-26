import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  TextInput,
} from "react-native";
import {
  Ionicons,
  MaterialIcons,
  Feather,
} from "@expo/vector-icons";
import { useTheme } from "../context/ThemeContext";
import { useUser } from "../context/UserContext";
import {
  doc,
  getDoc,
  collection,
  query,
  where,
  getDocs,
  addDoc,
  updateDoc,
  serverTimestamp,
  onSnapshot,
  deleteDoc,
} from "firebase/firestore";
import { db } from "../firebase";
import * as DocumentPicker from "expo-document-picker";
import Toast from "react-native-toast-message";

export default function DetailTugas({ navigation, route }) {
  const { theme } = useTheme();
  const { userData } = useUser();
  const { taskId } = route.params || {};

  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submission, setSubmission] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [catatan, setCatatan] = useState("");
  const [file, setFile] = useState(null);

  // Load data tugas
  useEffect(() => {
    if (taskId) {
      loadTaskData();
      
      // Real-time listener untuk submission
      const submissionsRef = collection(db, "submissions");
      const q = query(
        submissionsRef,
        where("taskId", "==", taskId),
        where("studentNim", "==", userData?.nim)
      );
      
      const unsubscribe = onSnapshot(q, (snapshot) => {
        if (!snapshot.empty) {
          const docSnap = snapshot.docs[0];
          const subData = docSnap.data();
          setSubmission({
            id: docSnap.id,
            ...subData,
            submittedAtDate: subData.submittedAt?.toDate(),
          });
        } else {
          setSubmission(null);
        }
      });
      
      return () => unsubscribe();
    }
  }, [taskId]);

  const loadTaskData = async () => {
    try {
      setLoading(true);
      const taskRef = doc(db, "tasks", taskId);
      const taskSnap = await getDoc(taskRef);

      if (taskSnap.exists()) {
        const taskData = {
          id: taskSnap.id,
          ...taskSnap.data(),
          deadlineDate: taskSnap.data().deadline?.toDate(),
          createdAtDate: taskSnap.data().createdAt?.toDate(),
        };
        setTask(taskData);
      } else {
        Toast.show({
          type: "error",
          text1: "Tugas tidak ditemukan",
        });
        navigation.goBack();
      }
    } catch (error) {
      console.error("Error loading task:", error);
      Toast.show({
        type: "error",
        text1: "Gagal memuat data",
        text2: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  // Pilih file
  const pickFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          "application/pdf",
          "application/msword",
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          "image/*",
        ],
      });

      if (!result.canceled) {
        setFile({
          uri: result.assets[0].uri,
          name: result.assets[0].name,
          type: result.assets[0].mimeType,
        });
      }
    } catch (error) {
      console.error("Error picking file:", error);
    }
  };

  // Kumpulkan/Update tugas
  const handleSubmit = async () => {
    if (!catatan.trim() && !file) {
      Toast.show({
        type: "error",
        text1: "Form tidak lengkap",
        text2: "Isi catatan atau upload file"
      });
      return;
    }

    try {
      setIsSubmitting(true);

      // Simulasi file URL (dalam real app, upload ke storage dulu)
      const fileUrl = file ? `https://example.com/uploads/${Date.now()}_${file.name}` : null;

      const submissionData = {
        taskId: taskId,
        studentNim: userData.nim,
        studentName: userData.nama,
        catatan: catatan.trim(),
        fileUrl: fileUrl,
        fileName: file?.name || null,
        submittedAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      if (submission) {
        // Update submission yang sudah ada
        await updateDoc(doc(db, "submissions", submission.id), submissionData);
        Toast.show({
          type: "success",
          text1: "Perubahan disimpan",
          text2: "Pengumpulan berhasil diperbarui"
        });
      } else {
        // Buat submission baru
        await addDoc(collection(db, "submissions"), submissionData);
        Toast.show({
          type: "success",
          text1: "Tugas dikumpulkan",
          text2: "Tugas berhasil dikumpulkan"
        });
      }

      // Reset form
      setCatatan("");
      setFile(null);
      
    } catch (error) {
      console.error("Error submitting:", error);
      Toast.show({
        type: "error",
        text1: "Gagal mengumpulkan",
        text2: error.message
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Hapus submission
  const handleDeleteSubmission = () => {
    if (!submission) return;
    
    Alert.alert(
      "Hapus Pengumpulan",
      "Apakah Anda yakin ingin menghapus pengumpulan ini?",
      [
        { text: "Batal", style: "cancel" },
        { 
          text: "Hapus", 
          style: "destructive",
          onPress: async () => {
            try {
              await deleteDoc(doc(db, "submissions", submission.id));
              Toast.show({
                type: "success",
                text1: "Pengumpulan dihapus",
                text2: "Pengumpulan berhasil dihapus"
              });
              setSubmission(null);
              setCatatan("");
              setFile(null);
            } catch (error) {
              Toast.show({
                type: "error",
                text1: "Gagal menghapus",
                text2: error.message
              });
            }
          }
        }
      ]
    );
  };

  // Format tanggal
  const formatDate = (date) => {
    if (!date) return "-";
    return date.toLocaleDateString("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Cek apakah sudah lewat deadline
  const isOverdue = task?.deadlineDate
    ? new Date() > task.deadlineDate
    : false;

  // Cek apakah user pembuat tugas
  const isCreator = task?.createdBy === userData?.nim;

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={[styles.loadingText, { color: theme.colors.text }]}>
          Memuat tugas...
        </Text>
      </View>
    );
  }

  if (!task) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <Text style={[styles.errorText, { color: theme.colors.text }]}>
          Tugas tidak ditemukan
        </Text>
      </View>
    );
  }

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

        <View style={styles.headerTitleContainer}>
          <Text style={[styles.headerTitle, { color: theme.colors.text }]}>
            Detail Tugas
          </Text>
          <Text style={[styles.headerSubtitle, { color: theme.colors.textSecondary }]}>
            {isCreator ? "Tugas Anda" : "Tugas Orang Lain"}
          </Text>
        </View>

        {isCreator && (
          <TouchableOpacity
            style={styles.editButton}
            onPress={() => navigation.navigate("EditTugas", { taskId: task.id })}
          >
            <Feather name="edit-2" size={20} color={theme.colors.primary} />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView style={styles.content}>
        {/* Card Tugas */}
        <View style={[styles.taskCard, { backgroundColor: theme.colors.card }]}>
          {/* Status Badge */}
          <View style={styles.statusBadgeContainer}>
            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor: isCreator ? "#9C27B020" :
                                  isOverdue ? "#F4433620" :
                                  submission ? "#4CAF5020" : "#2196F320",
                },
              ]}
            >
              <Ionicons
                name={
                  isCreator ? "person" :
                  isOverdue ? "alert-circle" :
                  submission ? "checkmark-circle" : "time-outline"
                }
                size={14}
                color={
                  isCreator ? "#9C27B0" :
                  isOverdue ? "#F44336" :
                  submission ? "#4CAF50" : "#2196F3"
                }
              />
              <Text
                style={[
                  styles.statusText,
                  {
                    color: isCreator ? "#9C27B0" :
                           isOverdue ? "#F44336" :
                           submission ? "#4CAF50" : "#2196F3",
                  },
                ]}
              >
                {isCreator ? "Tugas Anda" :
                 isOverdue ? "Terlambat" :
                 submission ? "Sudah Dikerjakan" : "Belum Dikerjakan"}
              </Text>
            </View>
          </View>

          {/* Judul */}
          <Text style={[styles.taskTitle, { color: theme.colors.text }]}>
            {task.judul}
          </Text>

          {/* Deskripsi */}
          <Text style={[styles.taskDesc, { color: theme.colors.text }]}>
            {task.deskripsi}
          </Text>

          {/* Info Detail */}
          <View style={styles.infoGrid}>
            <View style={styles.infoItem}>
              <Ionicons name="person-outline" size={16} color="#666" />
              <Text style={[styles.infoLabel, { color: theme.colors.textSecondary }]}>
                Pembuat:
              </Text>
              <Text style={[styles.infoValue, { color: theme.colors.text }]}>
                {task.createdByName}
              </Text>
            </View>

            <View style={styles.infoItem}>
              <Ionicons name="calendar-outline" size={16} color="#666" />
              <Text style={[styles.infoLabel, { color: theme.colors.textSecondary }]}>
                Deadline:
              </Text>
              <Text
                style={[
                  styles.infoValue,
                  {
                    color: isOverdue ? "#F44336" : theme.colors.text,
                    fontWeight: isOverdue ? "600" : "400",
                  },
                ]}
              >
                {formatDate(task.deadlineDate)}
              </Text>
            </View>

            {task.mataKuliah && (
              <View style={styles.infoItem}>
                <Ionicons name="book-outline" size={16} color="#666" />
                <Text style={[styles.infoLabel, { color: theme.colors.textSecondary }]}>
                  Mata Kuliah:
                </Text>
                <Text style={[styles.infoValue, { color: theme.colors.text }]}>
                  {task.mataKuliah}
                </Text>
              </View>
            )}

            <View style={styles.infoItem}>
              <Ionicons name="time-outline" size={16} color="#666" />
              <Text style={[styles.infoLabel, { color: theme.colors.textSecondary }]}>
                Dibuat:
              </Text>
              <Text style={[styles.infoValue, { color: theme.colors.text }]}>
                {formatDate(task.createdAtDate)}
              </Text>
            </View>
          </View>
        </View>

        {/* Form Pengumpulan - TAMPIL UNTUK SEMUA */}
        <View style={[styles.submissionCard, { backgroundColor: theme.colors.card }]}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            {submission ? "Pengumpulan Anda" : "Kumpulkan Tugas"}
          </Text>

          {/* Info submission yang sudah ada */}
          {submission && (
            <View style={styles.currentSubmission}>
              <View style={styles.submissionHeader}>
                <View style={styles.submissionStatus}>
                  <Ionicons name="checkmark-circle" size={16} color="#4CAF50" />
                  <Text style={[styles.submissionStatusText, { color: theme.colors.text }]}>
                    Dikumpulkan pada {formatDate(submission.submittedAtDate)}
                  </Text>
                </View>
                
                <TouchableOpacity
                  style={styles.deleteSubmissionBtn}
                  onPress={handleDeleteSubmission}
                >
                  <Feather name="trash-2" size={16} color="#F44336" />
                </TouchableOpacity>
              </View>
              
              {submission.catatan && (
                <View style={styles.submissionNote}>
                  <Text style={[styles.noteLabel, { color: theme.colors.textSecondary }]}>
                    Catatan:
                  </Text>
                  <Text style={[styles.noteText, { color: theme.colors.text }]}>
                    {submission.catatan}
                  </Text>
                </View>
              )}
              
              {submission.fileUrl && (
                <TouchableOpacity style={styles.fileLink}>
                  <MaterialIcons name="attach-file" size={16} color="#2196F3" />
                  <Text style={[styles.fileLinkText, { color: "#2196F3" }]}>
                    {submission.fileName || "Lihat File"}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* Form input */}
          {(!submission || submission.catatan !== catatan.trim() || file) && (
            <>
              {/* Input Catatan */}
              <View style={styles.formGroup}>
                <Text style={[styles.label, { color: theme.colors.text }]}>
                  {submission ? "Perbarui Catatan" : "Catatan (opsional)"}
                </Text>
                <TextInput
                  style={[
                    styles.textarea,
                    {
                      backgroundColor: theme.colors.background,
                      color: theme.colors.text,
                      borderColor: theme.colors.border,
                    },
                  ]}
                  value={catatan}
                  onChangeText={setCatatan}
                  placeholder="Tambahkan catatan..."
                  placeholderTextColor={theme.colors.textSecondary}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                />
              </View>

              {/* Upload File */}
              <View style={styles.formGroup}>
                <Text style={[styles.label, { color: theme.colors.text }]}>
                  {submission ? "Perbarui File" : "Upload File (opsional)"}
                </Text>
                <TouchableOpacity
                  style={[styles.uploadButton, { 
                    backgroundColor: theme.colors.background,
                    borderColor: theme.colors.border 
                  }]}
                  onPress={pickFile}
                >
                  <MaterialIcons name="attach-file" size={20} color={theme.colors.primary} />
                  <Text style={[styles.uploadButtonText, { color: theme.colors.text }]}>
                    {file ? file.name : "Pilih File"}
                  </Text>
                </TouchableOpacity>
                
                {file && (
                  <TouchableOpacity 
                    style={styles.removeFileBtn}
                    onPress={() => setFile(null)}
                  >
                    <Ionicons name="close-circle" size={18} color="#F44336" />
                    <Text style={styles.removeFileText}>Hapus file</Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* Submit Button */}
              <TouchableOpacity
                style={[
                  styles.submitButton,
                  {
                    backgroundColor: isSubmitting
                      ? "#CCC"
                      : isOverdue
                      ? "#F44336"
                      : theme.colors.primary,
                  },
                ]}
                onPress={handleSubmit}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <>
                    <Ionicons name="cloud-upload-outline" size={20} color="#FFF" />
                    <Text style={styles.submitButtonText}>
                      {submission ? "Perbarui Pengumpulan" : "Kumpulkan Tugas"}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </>
          )}

          {isOverdue && !submission && (
            <Text style={[styles.warningText, { color: "#F44336" }]}>
              ⚠️ Deadline sudah lewat
            </Text>
          )}
        </View>

        {/* Spacer */}
        <View style={{ height: 30 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  backButton: {
    padding: 8,
    marginRight: 8,
  },
  headerTitleContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "600",
  },
  headerSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  editButton: {
    padding: 8,
  },
  content: {
    flex: 1,
  },
  taskCard: {
    margin: 16,
    padding: 20,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statusBadgeContainer: {
    alignItems: "flex-start",
    marginBottom: 16,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "600",
    marginLeft: 6,
  },
  taskTitle: {
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 12,
  },
  taskDesc: {
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 20,
  },
  infoGrid: {
    gap: 12,
  },
  infoItem: {
    flexDirection: "row",
    alignItems: "center",
  },
  infoLabel: {
    fontSize: 12,
    marginLeft: 8,
    marginRight: 4,
    width: 70,
  },
  infoValue: {
    fontSize: 12,
    flex: 1,
  },
  submissionCard: {
    margin: 16,
    marginTop: 0,
    padding: 20,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 16,
  },
  currentSubmission: {
    marginBottom: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  submissionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  submissionStatus: {
    flexDirection: "row",
    alignItems: "center",
  },
  submissionStatusText: {
    fontSize: 12,
    marginLeft: 6,
  },
  deleteSubmissionBtn: {
    padding: 6,
  },
  submissionNote: {
    marginBottom: 12,
  },
  noteLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  noteText: {
    fontSize: 13,
    lineHeight: 18,
  },
  fileLink: {
    flexDirection: "row",
    alignItems: "center",
  },
  fileLinkText: {
    fontSize: 12,
    marginLeft: 6,
    textDecorationLine: "underline",
  },
  formGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 8,
  },
  textarea: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 14,
    minHeight: 80,
  },
  uploadButton: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  uploadButtonText: {
    fontSize: 14,
    marginLeft: 8,
    flex: 1,
  },
  removeFileBtn: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
    padding: 4,
    alignSelf: 'flex-start',
  },
  removeFileText: {
    fontSize: 12,
    color: "#F44336",
    marginLeft: 4,
  },
  submitButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    borderRadius: 8,
    gap: 8,
  },
  submitButtonText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "600",
  },
  warningText: {
    fontSize: 11,
    textAlign: "center",
    marginTop: 12,
  },
});