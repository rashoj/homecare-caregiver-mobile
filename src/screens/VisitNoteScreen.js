import React, { useState } from "react"
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
} from "react-native"

import api from "../api/api"

export default function VisitNoteScreen({ user, token, assignment, onBack }) {
  const [generalNotes, setGeneralNotes] = useState("")
  const [meals, setMeals] = useState("")
  const [medicationNotes, setMedicationNotes] = useState("")
  const [mobilityNotes, setMobilityNotes] = useState("")
  const [moodNotes, setMoodNotes] = useState("")
  const [hygieneCare, setHygieneCare] = useState("")
  const [safetyConcerns, setSafetyConcerns] = useState("")
  const [familyUpdate, setFamilyUpdate] = useState("")
  const [incidentReported, setIncidentReported] = useState(false)
  const [incidentDetails, setIncidentDetails] = useState("")
  const [loading, setLoading] = useState(false)

  const appointmentId = assignment?.appointmentId || assignment?.id

  async function submitVisitNote() {
    if (!appointmentId) {
      Alert.alert("Missing Appointment", "Appointment ID was not found.")
      return
    }

    if (!generalNotes.trim()) {
      Alert.alert("Missing Notes", "Please enter general visit notes.")
      return
    }

    try {
      setLoading(true)

      await api.post(
        "/visit-notes",
        {
          appointmentId,
          generalNotes,
          meals,
          medicationNotes,
          mobilityNotes,
          moodNotes,
          hygieneCare,
          safetyConcerns,
          familyUpdate,
          incidentReported,
          incidentDetails: incidentReported ? incidentDetails : null,
        },
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }
      )

      Alert.alert("Saved", "Visit note submitted successfully.")
      onBack()
    } catch (error) {
      Alert.alert(
        "Submit Failed",
        error?.response?.data?.message || "Unable to submit visit note."
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onBack} style={styles.backButton}>
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>

          <View>
            <Text style={styles.smallText}>Care Documentation</Text>
            <Text style={styles.title}>
              {assignment?.client?.name || "Client"} Visit Note
            </Text>
          </View>
        </View>

        <Field
          label="General Notes"
          value={generalNotes}
          onChangeText={setGeneralNotes}
          placeholder="Describe the visit and client condition..."
          required
        />

        <Field
          label="Meals / Hydration"
          value={meals}
          onChangeText={setMeals}
          placeholder="Meal prep, appetite, fluids..."
        />

        <Field
          label="Medication Notes"
          value={medicationNotes}
          onChangeText={setMedicationNotes}
          placeholder="Medication reminders or observations..."
        />

        <Field
          label="Mobility Notes"
          value={mobilityNotes}
          onChangeText={setMobilityNotes}
          placeholder="Walking, transfers, fall risk..."
        />

        <Field
          label="Mood / Behavior"
          value={moodNotes}
          onChangeText={setMoodNotes}
          placeholder="Mood, behavior, engagement..."
        />

        <Field
          label="Hygiene Care"
          value={hygieneCare}
          onChangeText={setHygieneCare}
          placeholder="Bathing, grooming, toileting..."
        />

        <Field
          label="Safety Concerns"
          value={safetyConcerns}
          onChangeText={setSafetyConcerns}
          placeholder="Hazards, falls, unsafe conditions..."
        />

        <Field
          label="Family Update"
          value={familyUpdate}
          onChangeText={setFamilyUpdate}
          placeholder="Family or responsible party update..."
        />

        <TouchableOpacity
          style={[
            styles.incidentToggle,
            incidentReported && styles.incidentToggleActive,
          ]}
          onPress={() => setIncidentReported(!incidentReported)}
        >
          <Text
            style={[
              styles.incidentToggleText,
              incidentReported && styles.incidentToggleTextActive,
            ]}
          >
            {incidentReported ? "Incident Reported: Yes" : "Incident Reported: No"}
          </Text>
        </TouchableOpacity>

        {incidentReported ? (
          <Field
            label="Incident Details"
            value={incidentDetails}
            onChangeText={setIncidentDetails}
            placeholder="Describe the incident..."
            required
          />
        ) : null}

        <TouchableOpacity
          style={[styles.submitButton, loading && styles.submitButtonDisabled]}
          onPress={submitVisitNote}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.submitButtonText}>Submit Visit Note</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  )
}

function Field({ label, value, onChangeText, placeholder, required }) {
  return (
    <View style={styles.fieldBlock}>
      <Text style={styles.label}>
        {label} {required ? <Text style={styles.required}>*</Text> : null}
      </Text>

      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#94a3b8"
        multiline
        textAlignVertical="top"
      />
    </View>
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
    fontSize: 23,
    fontWeight: "900",
    color: "#0f172a",
  },
  fieldBlock: {
    marginBottom: 16,
  },
  label: {
    marginBottom: 8,
    color: "#334155",
    fontWeight: "900",
  },
  required: {
    color: "#dc2626",
  },
  input: {
    minHeight: 86,
    backgroundColor: "#ffffff",
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    color: "#0f172a",
  },
  incidentToggle: {
    backgroundColor: "#ffffff",
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    marginBottom: 16,
  },
  incidentToggleActive: {
    backgroundColor: "#fee2e2",
    borderColor: "#dc2626",
  },
  incidentToggleText: {
    color: "#334155",
    fontWeight: "900",
  },
  incidentToggleTextActive: {
    color: "#991b1b",
  },
  submitButton: {
    marginTop: 8,
    backgroundColor: "#2563eb",
    borderRadius: 20,
    paddingVertical: 18,
    alignItems: "center",
  },
  submitButtonDisabled: {
    backgroundColor: "#93c5fd",
  },
  submitButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "900",
  },
})