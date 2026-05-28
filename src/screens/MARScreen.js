import React, { useEffect, useState } from "react"
import {
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  TextInput,
} from "react-native"

import api from "../api/api"

export default function MARScreen({ user, token, assignment, onBack }) {
  const [dueMeds, setDueMeds] = useState([])
  const [loading, setLoading] = useState(true)
  const [notes, setNotes] = useState("")
  const [submittingId, setSubmittingId] = useState(null)

  const [selectedMedication, setSelectedMedication] = useState(null)
  const [selectedStatus, setSelectedStatus] = useState("")

  const clientId = assignment?.client?.id

  useEffect(() => {
    loadDueMedications()
  }, [])

  async function loadDueMedications() {
    if (!clientId) {
      Alert.alert(
        "Missing Client",
        "Client ID was not found for this assignment."
      )
      setLoading(false)
      return
    }

    try {
      setLoading(true)

      const response = await api.get(
        `/medications/mar/client/${clientId}/due`,
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }
      )

      setDueMeds(response.data || [])
    } catch (error) {
      Alert.alert(
        "Failed to Load MAR",
        error?.response?.data?.message || "Unable to load due medications."
      )
    } finally {
      setLoading(false)
    }
  }

  function selectMedicationAction(medication, status) {
    setSelectedMedication(medication)
    setSelectedStatus(status)

    if (status === "GIVEN") {
      setNotes("Medication given as scheduled.")
    }

    if (status === "REFUSED") {
      setNotes("")
    }

    if (status === "MISSED") {
      setNotes("")
    }
  }

  async function submitMedication() {
    if (!selectedMedication || !selectedStatus) {
      Alert.alert("Select Action", "Please select Given, Refused, or Missed.")
      return
    }

    if (
      (selectedStatus === "REFUSED" || selectedStatus === "MISSED") &&
      !notes.trim()
    ) {
      Alert.alert(
        "Reason Required",
        "Please enter a reason before submitting."
      )
      return
    }

    try {
      setSubmittingId(selectedMedication.medicationId)

      await api.post(
        "/medications/logs",
        {
          medicationId: selectedMedication.medicationId,
          caregiverId: user.id,
          status: selectedStatus,
          notes,
          prn: selectedStatus === "PRN_GIVEN",
          prnReason: selectedStatus === "PRN_GIVEN" ? notes : null,
          refusalReason: selectedStatus === "REFUSED" ? notes : null,
          missedReason: selectedStatus === "MISSED" ? notes : null,
          caregiverSignature: user.fullName || user.name,
          scheduledAt: selectedMedication.scheduledAt,
        },
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }
      )

      Alert.alert("Saved", `Medication marked as ${selectedStatus}.`)

      setNotes("")
      setSelectedMedication(null)
      setSelectedStatus("")

      await loadDueMedications()
    } catch (error) {
      Alert.alert(
        "MAR Submit Failed",
        error?.response?.data?.message || "Unable to submit medication log."
      )
    } finally {
      setSubmittingId(null)
    }
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.center}>
          <ActivityIndicator color="#2563eb" />
          <Text style={styles.loadingText}>Loading MAR...</Text>
        </View>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onBack} style={styles.backButton}>
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>

          <View>
            <Text style={styles.smallText}>Medication Pass</Text>
            <Text style={styles.title}>
              {assignment?.client?.name || "Client"} MAR
            </Text>
          </View>
        </View>

        {selectedMedication ? (
          <View style={styles.selectedBox}>
            <Text style={styles.selectedLabel}>Selected Action</Text>

            <Text style={styles.selectedTitle}>
              {selectedMedication.medicationName} — {selectedStatus}
            </Text>
          </View>
        ) : null}

        <TextInput
          style={styles.notesInput}
          placeholder="Notes / refusal reason / missed reason"
          placeholderTextColor="#94a3b8"
          value={notes}
          onChangeText={setNotes}
          multiline
        />

        {selectedMedication ? (
          <TouchableOpacity
            style={[
              styles.submitButton,
              submittingId === selectedMedication.medicationId &&
                styles.submitButtonDisabled,
            ]}
            onPress={submitMedication}
            disabled={submittingId === selectedMedication.medicationId}
          >
            {submittingId === selectedMedication.medicationId ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.submitButtonText}>
                Submit {selectedStatus}
              </Text>
            )}
          </TouchableOpacity>
        ) : (
          <View style={styles.helperBox}>
            <Text style={styles.helperText}>
              Select Given, Refused, or Missed below. Then submit your MAR entry.
            </Text>
          </View>
        )}

        {dueMeds.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No medications due</Text>

            <Text style={styles.emptyText}>
              There are no pending medications for this client right now.
            </Text>
          </View>
        ) : (
          dueMeds.map((med) => {
            const isSelected =
              selectedMedication?.medicationId === med.medicationId

            return (
              <View
                key={`${med.medicationId}-${med.scheduledAt || med.scheduledTime}`}
                style={[
                  styles.medCard,
                  isSelected && styles.medCardSelected,
                ]}
              >
                <View style={styles.medHeader}>
                  <View style={styles.medInfo}>
                    <Text style={styles.medName}>{med.medicationName}</Text>

                    <Text style={styles.medMeta}>
                      {med.dosage || "Dose not listed"} •{" "}
                      {med.frequency || "Frequency not listed"}
                    </Text>
                  </View>

                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>
                      {med.alreadyLogged ? "LOGGED" : "DUE"}
                    </Text>
                  </View>
                </View>

                <Text style={styles.instructions}>
                  {med.instructions || "No instructions provided."}
                </Text>

                <Text style={styles.schedule}>
                  Scheduled: {med.scheduledAt || med.scheduledTime || "—"}
                </Text>

                <View style={styles.actionRow}>
                  <TouchableOpacity
                    style={[styles.actionButton, styles.givenButton]}
                    onPress={() => selectMedicationAction(med, "GIVEN")}
                    disabled={submittingId === med.medicationId}
                  >
                    <Text style={styles.actionText}>Given</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.actionButton, styles.refusedButton]}
                    onPress={() => selectMedicationAction(med, "REFUSED")}
                    disabled={submittingId === med.medicationId}
                  >
                    <Text style={styles.actionText}>Refused</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.actionButton, styles.missedButton]}
                    onPress={() => selectMedicationAction(med, "MISSED")}
                    disabled={submittingId === med.medicationId}
                  >
                    <Text style={styles.actionText}>Missed</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )
          })
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#eff6ff",
  },
  container: {
    padding: 20,
    paddingBottom: 40,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 12,
    color: "#64748b",
    fontWeight: "700",
  },
  header: {
    marginBottom: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  backButton: {
    backgroundColor: "#e2e8f0",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
  },
  backText: {
    fontWeight: "900",
    color: "#334155",
  },
  smallText: {
    color: "#64748b",
    fontWeight: "800",
    fontSize: 13,
  },
  title: {
    marginTop: 4,
    fontSize: 24,
    fontWeight: "900",
    color: "#0f172a",
  },
  selectedBox: {
    backgroundColor: "#dbeafe",
    borderRadius: 20,
    padding: 16,
    marginBottom: 14,
  },
  selectedLabel: {
    color: "#1e40af",
    fontSize: 12,
    fontWeight: "900",
    marginBottom: 4,
  },
  selectedTitle: {
    color: "#0f172a",
    fontSize: 16,
    fontWeight: "900",
  },
  notesInput: {
    minHeight: 90,
    backgroundColor: "#ffffff",
    borderRadius: 22,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    color: "#0f172a",
    textAlignVertical: "top",
  },
  submitButton: {
    backgroundColor: "#2563eb",
    borderRadius: 18,
    paddingVertical: 16,
    alignItems: "center",
    marginBottom: 18,
  },
  submitButtonDisabled: {
    backgroundColor: "#93c5fd",
  },
  submitButtonText: {
    color: "#ffffff",
    fontWeight: "900",
    fontSize: 16,
  },
  helperBox: {
    backgroundColor: "#f8fafc",
    borderRadius: 18,
    padding: 14,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  helperText: {
    color: "#64748b",
    fontWeight: "700",
    lineHeight: 20,
  },
  emptyCard: {
    backgroundColor: "#ffffff",
    borderRadius: 26,
    padding: 24,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: "900",
    color: "#0f172a",
  },
  emptyText: {
    marginTop: 10,
    color: "#64748b",
    lineHeight: 22,
  },
  medCard: {
    backgroundColor: "#ffffff",
    borderRadius: 26,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#ffffff",
  },
  medCardSelected: {
    borderColor: "#2563eb",
  },
  medHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  medInfo: {
    flex: 1,
  },
  medName: {
    fontSize: 22,
    fontWeight: "900",
    color: "#0f172a",
  },
  medMeta: {
    marginTop: 4,
    color: "#64748b",
    fontWeight: "700",
  },
  badge: {
    backgroundColor: "#dbeafe",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    alignSelf: "flex-start",
  },
  badgeText: {
    color: "#1e40af",
    fontWeight: "900",
    fontSize: 11,
  },
  instructions: {
    marginTop: 14,
    color: "#334155",
    lineHeight: 21,
  },
  schedule: {
    marginTop: 10,
    color: "#64748b",
    fontWeight: "700",
  },
  actionRow: {
    marginTop: 18,
    flexDirection: "row",
    gap: 8,
  },
  actionButton: {
    flex: 1,
    borderRadius: 16,
    paddingVertical: 13,
    alignItems: "center",
  },
  givenButton: {
    backgroundColor: "#16a34a",
  },
  refusedButton: {
    backgroundColor: "#f97316",
  },
  missedButton: {
    backgroundColor: "#dc2626",
  },
  actionText: {
    color: "#ffffff",
    fontWeight: "900",
    fontSize: 12,
  },
})