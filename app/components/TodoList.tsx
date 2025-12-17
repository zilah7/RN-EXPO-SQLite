import React, { useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Modal,
  SafeAreaView,
  ScrollView,
} from "react-native";
import { AntDesign, MaterialIcons, Feather } from "@expo/vector-icons";
import { useTodo } from "../contexts/TodoContext";

export default function TodoList() {
  const {
    filteredTodos,
    selectedStatus,
    statistics,
    handleAddTodo,
    handleUpdateTodo,
    handleToggleStatus,
    handleDeleteTodo,
    filterByStatus,
    loadTodos,
    loading
  } = useTodo();

  const [text, setText] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [editText, setEditText] = useState("");

  // Format tanggal
  const formatDate = (dateString?: string) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  async function handleAddOrUpdate() {
    if (!text.trim()) {
      Alert.alert("Error", "Todo tidak boleh kosong");
      return;
    }

    try {
      if (editingId) {
        await handleUpdateTodo(editingId, text.trim());
        setEditingId(null);
      } else {
        await handleAddTodo(text.trim());
      }
      setText("");
    } catch (e) {
      console.error(e);
      Alert.alert("Error", "Gagal menyimpan todo");
    }
  }

  function startEdit(item: any) {
    setEditingId(item.id ?? null);
    setText(item.text);
  }

  function startEditModal(item: any) {
    setEditText(item.text);
    setModalVisible(true);
  }

  async function handleEditSave() {
    if (!editText.trim() || !editingId) {
      Alert.alert("Error", "Todo tidak boleh kosong");
      return;
    }

    try {
      await handleUpdateTodo(editingId, editText.trim());
      setModalVisible(false);
      setEditText("");
      setEditingId(null);
    } catch (e) {
      console.error(e);
      Alert.alert("Error", "Gagal mengupdate todo");
    }
  }

  function confirmDelete(item: any) {
    Alert.alert("Hapus Todo", "Yakin ingin menghapus?", [
      { text: "Batal", style: "cancel" },
      {
        text: "Hapus",
        style: "destructive",
        onPress: async () => {
          try {
            await handleDeleteTodo(item.id!);
          } catch (e) {
            console.error(e);
          }
        },
      },
    ]);
  }

  function renderItem({ item }: { item: any }) {
    return (
      <View style={[styles.itemCard, item.status === 'Done' && styles.itemCardDone]}>
        <View style={styles.itemContent}>
          <TouchableOpacity 
            onPress={() => handleToggleStatus(item.id!, item.status)}
            style={styles.statusButton}
          >
            <MaterialIcons
              name={item.status === 'Done' ? 'check-circle' : 'radio-button-unchecked'}
              size={24}
              color={item.status === 'Done' ? '#4CAF50' : '#FF9800'}
            />
          </TouchableOpacity>
          
          <View style={styles.textContainer}>
            <Text style={[styles.itemText, item.status === 'Done' && styles.doneText]}>
              {item.text}
            </Text>
            
            <View style={styles.itemMeta}>
              <View style={[
                styles.statusBadge,
                item.status === 'Done' ? styles.statusDone : styles.statusUndone
              ]}>
                <Text style={styles.statusText}>
                  {item.status === 'Done' ? 'Selesai' : 'Belum Selesai'}
                </Text>
              </View>
              
              <View style={styles.dateInfo}>
                <Text style={styles.dateText}>
                  Dibuat: {formatDate(item.created_at)}
                </Text>
                {item.finished_at && (
                  <Text style={styles.dateText}>
                    Selesai: {formatDate(item.finished_at)}
                  </Text>
                )}
              </View>
            </View>
          </View>
        </View>

        <View style={styles.actionButtons}>
          <TouchableOpacity 
            onPress={() => startEditModal(item)}
            style={styles.actionButton}
          >
            <Feather name="edit-2" size={18} color="#3498db" />
          </TouchableOpacity>
          
          <TouchableOpacity 
            onPress={() => confirmDelete(item)}
            style={styles.actionButton}
          >
            <AntDesign name="delete" size={18} color="#e74c3c" />
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  function renderFilterButtons() {
    const filters = [
      { key: 'all', label: 'Semua', count: statistics.total },
      { key: 'Undone', label: 'Belum Selesai', count: statistics.undone },
      { key: 'Done', label: 'Selesai', count: statistics.done },
    ];

    return (
      <View style={styles.filterContainer}>
        {filters.map((filter) => (
          <TouchableOpacity
            key={filter.key}
            style={[
              styles.filterButton,
              selectedStatus === filter.key && styles.filterButtonActive
            ]}
            onPress={() => filterByStatus(filter.key as any)}
          >
            <Text style={[
              styles.filterButtonText,
              selectedStatus === filter.key && styles.filterButtonTextActive
            ]}>
              {filter.label} ({filter.count})
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    );
  }

  function renderStatistics() {
    return (
      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{statistics.total}</Text>
          <Text style={styles.statLabel}>Total</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={[styles.statNumber, styles.statDone]}>{statistics.done}</Text>
          <Text style={styles.statLabel}>Selesai</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={[styles.statNumber, styles.statUndone]}>{statistics.undone}</Text>
          <Text style={styles.statLabel}>Belum</Text>
        </View>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text>Loading...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollContainer}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Todo List (SQLite)</Text>
          {renderStatistics()}
        </View>

        {/* Filter Buttons */}
        {renderFilterButtons()}

        {/* Input Form */}
        <View style={styles.inputCard}>
          <TextInput
            placeholder="Tulis todo baru..."
            value={text}
            onChangeText={setText}
            style={styles.input}
          />
          <TouchableOpacity
            onPress={handleAddOrUpdate}
            style={styles.addButton}
          >
            <Text style={styles.addButtonText}>
              {editingId ? "Update" : "Tambah"}
            </Text>
          </TouchableOpacity>
          
          {editingId && (
            <TouchableOpacity
              onPress={() => {
                setEditingId(null);
                setText("");
              }}
              style={styles.cancelButton}
            >
              <Text style={styles.cancelButtonText}>Batal</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Todo List */}
        <FlatList
          data={filteredTodos}
          keyExtractor={(i) => String(i.id)}
          renderItem={renderItem}
          scrollEnabled={false}
          ListEmptyComponent={() => (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>
                {selectedStatus === 'all' 
                  ? "Belum ada todo." 
                  : `Tidak ada todo dengan status "${selectedStatus === 'Done' ? 'Selesai' : 'Belum Selesai'}"`
                }
              </Text>
            </View>
          )}
        />

        {/* Edit Modal */}
        <Modal
          animationType="slide"
          transparent={true}
          visible={modalVisible}
          onRequestClose={() => setModalVisible(false)}
        >
          <View style={styles.modalContainer}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Edit Todo</Text>
              
              <TextInput
                style={styles.modalInput}
                placeholder="Edit todo..."
                value={editText}
                onChangeText={setEditText}
                multiline
              />
              
              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={[styles.modalButton, styles.cancelModalButton]}
                  onPress={() => setModalVisible(false)}
                >
                  <Text style={styles.cancelModalButtonText}>Batal</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[styles.modalButton, styles.saveModalButton]}
                  onPress={handleEditSave}
                >
                  <Text style={styles.saveModalButtonText}>Simpan</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#F8F9FA' 
  },
  scrollContainer: {
    flex: 1,
    padding: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    marginBottom: 20,
  },
  title: { 
    fontSize: 28, 
    fontWeight: "700", 
    color: '#2C3E50',
    marginBottom: 16,
  },
  statsContainer: {
    flexDirection: "row",
    backgroundColor: '#F5F7FA',
    borderRadius: 12,
    padding: 16,
    marginTop: 8,
  },
  statItem: {
    flex: 1,
    alignItems: "center",
  },
  statNumber: {
    fontSize: 24,
    fontWeight: "700",
    color: '#3498DB',
  },
  statDone: {
    color: '#4CAF50',
  },
  statUndone: {
    color: '#FF9800',
  },
  statLabel: {
    fontSize: 14,
    color: '#7F8C8D',
    marginTop: 4,
  },
  statDivider: {
    width: 1,
    backgroundColor: '#E0E0E0',
    marginHorizontal: 8,
  },
  filterContainer: {
    flexDirection: "row",
    backgroundColor: '#F5F7FA',
    borderRadius: 10,
    padding: 4,
    marginBottom: 20,
  },
  filterButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: 8,
    marginHorizontal: 2,
  },
  filterButtonActive: {
    backgroundColor: 'white',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  filterButtonText: {
    fontSize: 14,
    color: '#7F8C8D',
    fontWeight: "500",
  },
  filterButtonTextActive: {
    color: '#3498DB',
    fontWeight: "600",
  },
  inputCard: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  input: { 
    borderWidth: 1, 
    borderColor: "#ddd", 
    padding: 12, 
    borderRadius: 8,
    fontSize: 16,
    marginBottom: 12,
  },
  addButton: {
    backgroundColor: '#3498DB',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 8,
  },
  addButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  cancelButton: {
    backgroundColor: '#F5F7FA',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#DFE6E9',
  },
  cancelButtonText: {
    color: '#7F8C8D',
    fontSize: 16,
    fontWeight: '600',
  },
  itemCard: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  itemCardDone: {
    backgroundColor: '#FAFAFA',
  },
  itemContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  statusButton: {
    padding: 4,
    marginRight: 12,
  },
  textContainer: {
    flex: 1,
  },
  itemText: { 
    fontSize: 16, 
    color: '#2C3E50',
    fontWeight: '500',
    marginBottom: 8,
  },
  doneText: { 
    textDecorationLine: "line-through", 
    color: "#95A5A6" 
  },
  itemMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusDone: {
    backgroundColor: '#E8F5E9',
  },
  statusUndone: {
    backgroundColor: '#FFF3E0',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
  },
  dateInfo: {
    alignItems: 'flex-end',
  },
  dateText: {
    fontSize: 11,
    color: '#78909C',
    marginTop: 2,
  },
  actionButtons: {
    flexDirection: 'row',
    marginLeft: 8,
  },
  actionButton: {
    padding: 8,
    marginLeft: 8,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
    backgroundColor: 'white',
    borderRadius: 12,
  },
  emptyText: {
    fontSize: 16,
    color: '#95A5A6',
    textAlign: 'center',
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 24,
    width: '90%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#2C3E50',
    marginBottom: 20,
    textAlign: 'center',
  },
  modalInput: {
    backgroundColor: '#F8F9FA',
    borderWidth: 1,
    borderColor: '#DFE6E9',
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    marginBottom: 20,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  cancelModalButton: {
    backgroundColor: '#F5F7FA',
    borderWidth: 1,
    borderColor: '#DFE6E9',
  },
  cancelModalButtonText: {
    color: '#7F8C8D',
    fontSize: 16,
    fontWeight: '600',
  },
  saveModalButton: {
    backgroundColor: '#3498DB',
  },
  saveModalButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});