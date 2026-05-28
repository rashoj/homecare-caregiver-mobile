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
  Image,
} from "react-native"

import * as ImagePicker from "expo-image-picker"
import api from "../api/api"

export default function IncidentScreen({ user, token, assignment, onBack }) {
  const [incidentType, setIncidentType] = useState("FALL_RISK")
  const [severity, setSeverity] = useState("MEDIUM")
  const [description, setDescription] = useState("")
  const [immediateActionTaken, setImmediateActionTaken] = useState("")
  const [witnessName, setWitnessName] = useState("")
  const [witnessPhone, setWitnessPhone] = useState("")
  const [witnessStatement, setWitnessStatement] = useState("")
  const [stateReportable, setStateReportable] = useState(false)
  const [selectedImage, setSelectedImage] = useState(null)
  const [loading, setLoading] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)

  const appointmentId = assignment?.appointmentId || assignment?.id
  const clientId = assignment?.client?.id
  const caregiverId = user?.id

  async function pickImage() {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync()

      if (permission.status !== "granted") {
        Alert.alert("Permission Required", "Gallery permission is required.")
        return
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.7,
      })

      if (!result.canceled) {
        setSelectedImage(result.assets[0])
      }
    } catch {
      Alert.alert("Error", "Unable to pick image.")
    }
  }

  async function submitIncident() {
    if (!appointmentId || !clientId || !caregiverId) {
      Alert.alert(
        "Missing Data",
        "Appointment, client, or caregiver was not found."
      )
      return
    }

    if (!description.trim()) {
      Alert.alert("Missing Description", "Please describe what happened.")
      return
    }

    if (!immediateActionTaken.trim()) {
      Alert.alert(
        "Missing Action Taken",
        "Please enter the immediate action taken."
      )
      return
    }

    try {
      setLoading(true)

      const response = await api.post(
        "/incidents",
        {
          appointmentId,
          clientId,
          caregiverId,
          incidentDateTime: new Date().toISOString(),
          incidentType,
          severity,
          description,
          immediateActionTaken,
          witnessName,
          witnessPhone,
          witnessStatement,
          stateReportable,
        },
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }
      )

      const incidentId = response.data.id

      if (selectedImage && incidentId) {
        setUploadingImage(true)

        const formData = new FormData()

        formData.append("file", {
          uri: selectedImage.uri,
          name: "incident-photo.jpg",
          type: "image/jpeg",
        })

        await api.post(`/incidents/${incidentId}/attachments`, formData, {
          headers: {
            "Content-Type": "multipart/form-data",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        })

        setUploadingImage(false)
      }

      Alert.alert("Submitted", "Incident report submitted successfully.")
      onBack()
    } catch (error) {
      Alert.alert(
        "Submit Failed",
        error?.response?.data?.message || "Unable to submit incident report."
      )
    } finally {
      setLoading(false)
      setUploadingImage(false)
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
            <Text style={styles.smallText}>Risk & Compliance</Text>
            <Text style={styles.title}>
              {assignment?.client?.name || "Client"} Incident
            </Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Incident Type</Text>
        <View style={styles.optionGrid}>
          {[
            "FALL_RISK",
            "BEHAVIORAL_INCIDENT",
            "MEDICATION_ERROR",
            "INJURY",
          ].map((type) => (
            <OptionButton
              key={type}
              label={type}
              active={incidentType === type}
              onPress={() => setIncidentType(type)}
            />
          ))}
        </View>

        <Text style={styles.sectionTitle}>Severity</Text>
        <View style={styles.optionGrid}>
          {["LOW", "MEDIUM", "HIGH", "CRITICAL"].map((level) => (
            <OptionButton
              key={level}
              label={level}
              active={severity === level}
              onPress={() => setSeverity(level)}
            />
          ))}
        </View>

        <Field
          label="Description"
          value={description}
          onChangeText={setDescription}
          placeholder="Describe what happened..."
          required
        />

        <Field
          label="Immediate Action Taken"
          value={immediateActionTaken}
          onChangeText={setImmediateActionTaken}
          placeholder="What did the caregiver do immediately?"
          required
        />

        <Field
          label="Witness Name"
          value={witnessName}
          onChangeText={setWitnessName}
          placeholder="Optional witness name"
        />

        <Field
          label="Witness Phone"
          value={witnessPhone}
          onChangeText={setWitnessPhone}
          placeholder="Optional witness phone"
        />

        <Field
          label="Witness Statement"
          value={witnessStatement}
          onChangeText={setWitnessStatement}
          placeholder="Optional witness statement"
        />

        <TouchableOpacity
          style={[
            styles.reportableToggle,
            stateReportable && styles.reportableToggleActive,
          ]}
          onPress={() => setStateReportable(!stateReportable)}
        >
          <Text
            style={[
              styles.reportableText,
              stateReportable && styles.reportableTextActive,
            ]}
          >
            {stateReportable
              ? "State Reportable: Yes"
              : "State Reportable: No"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.imageButton} onPress={pickImage}>
          <Text style={styles.imageButtonText}>
            {selectedImage ? "Change Image" : "Upload Incident Image"}
          </Text>
        </TouchableOpacity>

        {selectedImage ? (
          <Image
            source={{ uri: selectedImage.uri }}
            style={styles.previewImage}
          />
        ) : null}

        <TouchableOpacity
          style={[styles.submitButton, loading && styles.submitButtonDisabled]}
          onPress={submitIncident}
          disabled={loading || uploadingImage}
        >
          {loading || uploadingImage ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.submitButtonText}>
              Submit Incident Report
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  )
}

function OptionButton({ label, active, onPress }) {
  return (
    <TouchableOpacity
      style={[styles.optionButton, active && styles.optionButtonActive]}
      onPress={onPress}
    >
      <Text style={[styles.optionText, active && styles.optionTextActive]}>
        {label.replaceAll("_", " ")}
      </Text>
    </TouchableOpacity>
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
  sectionTitle: {
    color: "#334155",
    fontWeight: "900",
    marginBottom: 10,
    marginTop: 8,
  },
  optionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 18,
  },
  optionButton: {
    backgroundColor: "#ffffff",
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  optionButtonActive: {
    backgroundColor: "#2563eb",
    borderColor: "#2563eb",
  },
  optionText: {
    color: "#334155",
    fontWeight: "900",
    fontSize: 12,
  },
  optionTextActive: {
    color: "#ffffff",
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
  reportableToggle: {
    backgroundColor: "#ffffff",
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    marginBottom: 18,
  },
  reportableToggleActive: {
    backgroundColor: "#fee2e2",
    borderColor: "#dc2626",
  },
  reportableText: {
    color: "#334155",
    fontWeight: "900",
  },
  reportableTextActive: {
    color: "#991b1b",
  },
  imageButton: {
    backgroundColor: "#ffffff",
    borderRadius: 18,
    paddingVertical: 16,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    marginBottom: 16,
  },
  imageButtonText: {
    color: "#2563eb",
    fontWeight: "900",
  },
  previewImage: {
    width: "100%",
    height: 220,
    borderRadius: 20,
    marginBottom: 18,
  },
  submitButton: {
    backgroundColor: "#dc2626",
    borderRadius: 20,
    paddingVertical: 18,
    alignItems: "center",
  },
  submitButtonDisabled: {
    backgroundColor: "#fca5a5",
  },
  submitButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "900",
  },
})