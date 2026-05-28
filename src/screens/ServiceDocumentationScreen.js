import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"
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

import SignatureScreen from "react-native-signature-canvas"
import api from "../api/api"

const PROGRESS_STATUSES = [
  "IMPROVED",
  "MAINTAINED",
  "REGRESSED",
  "NOT_ADDRESSED",
]

const PROMPT_LEVELS = [
  "INDEPENDENT",
  "VERBAL_PROMPT",
  "PHYSICAL_ASSIST",
  "FULL_ASSIST",
]

const BEHAVIOR_TYPES = [
  "AGGRESSION",
  "SELF_INJURY",
  "ELOPEMENT",
  "REFUSAL",
  "VERBAL_OUTBURST",
  "PROPERTY_DESTRUCTION",
]

const BEHAVIOR_TRIGGERS = [
  "DEMAND_PLACED",
  "TRANSITION",
  "DENIED_ACCESS",
  "LOUD_NOISE",
  "UNKNOWN",
]

const BEHAVIOR_SEVERITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"]

const BEHAVIOR_OUTCOMES = [
  "RESOLVED",
  "ESCALATED",
  "SUPERVISOR_NOTIFIED",
  "INCIDENT_REPORT_REQUIRED",
]

function formatLabel(value) {
  return value ? value.replaceAll("_", " ") : ""
}

export default function ServiceDocumentationScreen({
  user,
  token,
  assignment,
  onBack,
}) {
  const [shiftTasksCompleted, setShiftTasksCompleted] = useState("")
  const [adlsCompleted, setAdlsCompleted] = useState("")
  const [goalProgressNotes, setGoalProgressNotes] = useState("")
  const [dailyServiceNotes, setDailyServiceNotes] = useState("")
  const [shiftCompleted, setShiftCompleted] = useState(true)

  const [signature, setSignature] = useState("")
  const [scrollEnabled, setScrollEnabled] = useState(true)

  const [ispGoals, setIspGoals] = useState([])
  const [ispLoading, setIspLoading] = useState(false)

  const [behaviorEvents, setBehaviorEvents] = useState([])

  const [submitting, setSubmitting] = useState(false)

  const signatureRef = useRef(null)

  const appointmentId = assignment?.appointmentId || assignment?.id
  const clientId = assignment?.client?.id
  const clientName = assignment?.client?.name || "Client"

  const authHeaders = useMemo(() => {
    return token ? { Authorization: `Bearer ${token}` } : {}
  }, [token])

  const loadGoals = useCallback(async () => {
    if (!clientId) return

    try {
      setIspLoading(true)

      const response = await api.get(`/isp/clients/${clientId}/goals/active`, {
        headers: authHeaders,
      })

      const mappedGoals = (response.data || []).map((goal) => ({
        ...goal,
        progressStatus: "MAINTAINED",
        promptLevel: "VERBAL_PROMPT",
        progressNote: "",
      }))

      setIspGoals(mappedGoals)
    } catch (error) {
      console.log("ISP GOAL LOAD ERROR", error)
      Alert.alert(
        "ISP Goals",
        "Unable to load active ISP goals. You can still submit shift documentation."
      )
    } finally {
      setIspLoading(false)
    }
  }, [clientId, authHeaders])

  useEffect(() => {
    loadGoals()
  }, [loadGoals])

  function updateGoal(index, field, value) {
    setIspGoals((currentGoals) => {
      const updated = [...currentGoals]
      updated[index] = {
        ...updated[index],
        [field]: value,
      }
      return updated
    })
  }

  function addBehaviorEvent() {
    setBehaviorEvents((current) => [
      ...current,
      {
        behaviorType: "AGGRESSION",
        trigger: "UNKNOWN",
        severity: "LOW",
        durationMinutes: "5",
        interventionUsed: "",
        outcome: "RESOLVED",
        notes: "",
      },
    ])
  }

  function updateBehaviorEvent(index, field, value) {
    setBehaviorEvents((current) => {
      const updated = [...current]
      updated[index] = {
        ...updated[index],
        [field]: value,
      }
      return updated
    })
  }

  function removeBehaviorEvent(index) {
    setBehaviorEvents((current) => current.filter((_, i) => i !== index))
  }

  function validateForm() {
    if (!appointmentId) {
      Alert.alert("Missing Appointment", "Appointment ID was not found.")
      return false
    }

    if (!shiftTasksCompleted.trim()) {
      Alert.alert("Missing Tasks", "Please enter completed shift tasks.")
      return false
    }

    if (!dailyServiceNotes.trim()) {
      Alert.alert("Missing Notes", "Please enter daily service notes.")
      return false
    }

    if (!shiftCompleted) {
      Alert.alert(
        "Shift Confirmation Required",
        "Please confirm that the shift was completed."
      )
      return false
    }

    if (!signature) {
      Alert.alert(
        "Missing Signature",
        "Please draw your signature and tap Save Signature."
      )
      return false
    }

    return true
  }

  async function submitDocumentation() {
    if (!validateForm()) return

    const ispGoalProgress = ispGoals
      .filter((goal) => goal.id)
      .map((goal) => ({
        goalId: goal.id,
        progressStatus: goal.progressStatus,
        promptLevel: goal.promptLevel,
        progressNote: goal.progressNote || "",
      }))

    const mappedBehaviorEvents = behaviorEvents.map((event) => ({
      behaviorType: event.behaviorType,
      trigger: event.trigger,
      severity: event.severity,
      durationMinutes: Number(event.durationMinutes || 0),
      interventionUsed: event.interventionUsed,
      outcome: event.outcome,
      notes: event.notes,
    }))

    try {
      setSubmitting(true)

      await api.post(
        "/service-documentation",
        {
          appointmentId,
          shiftTasksCompleted: shiftTasksCompleted.trim(),
          adlsCompleted: adlsCompleted.trim(),
          goalProgressNotes: goalProgressNotes.trim(),
          dailyServiceNotes: dailyServiceNotes.trim(),
          shiftCompleted,
          caregiverSignature: signature,
          ispGoalProgress,
          behaviorEvents: mappedBehaviorEvents,
        },
        {
          headers: authHeaders,
        }
      )

      Alert.alert("Saved", "Service documentation submitted successfully.")
      onBack()
    } catch (error) {
      Alert.alert(
        "Submit Failed",
        error?.response?.data?.message ||
          "Unable to submit service documentation."
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        scrollEnabled={scrollEnabled}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={onBack} style={styles.backButton}>
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>

          <View style={styles.headerTextBlock}>
            <Text style={styles.smallText}>Shift Documentation</Text>
            <Text style={styles.title}>{clientName} Service Doc</Text>
          </View>
        </View>

        <Field
          label="Shift Tasks Completed"
          value={shiftTasksCompleted}
          onChangeText={setShiftTasksCompleted}
          placeholder="Medication reminders, meal prep, mobility assistance..."
          required
        />

        <Field
          label="ADLs Completed"
          value={adlsCompleted}
          onChangeText={setAdlsCompleted}
          placeholder="Bathing, grooming, toileting, dressing..."
        />

        <Field
          label="General Goal Progress Notes"
          value={goalProgressNotes}
          onChangeText={setGoalProgressNotes}
          placeholder="General progress toward care plan or ISP goals..."
        />

        <Field
          label="Daily Service Notes"
          value={dailyServiceNotes}
          onChangeText={setDailyServiceNotes}
          placeholder="Overall shift summary and client response..."
          required
        />

        <View style={styles.ispSection}>
          <View style={styles.ispHeader}>
            <Text style={styles.sectionTitle}>ISP Goal Progress</Text>

            <View style={styles.goalCountBadge}>
              <Text style={styles.goalCountText}>{ispGoals.length} Added</Text>
            </View>
          </View>

          <Text style={styles.ispDescription}>
            Track progress for active ISP goals worked on during this shift.
          </Text>

          {ispLoading ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator color="#4f46e5" />
              <Text style={styles.loadingText}>Loading ISP goals...</Text>
            </View>
          ) : ispGoals.length === 0 ? (
            <View style={styles.emptyGoalBox}>
              <Text style={styles.emptyGoalText}>
                No active ISP goals found for this client.
              </Text>
            </View>
          ) : (
            ispGoals.map((goal, index) => (
              <View key={goal.id} style={styles.modernGoalCard}>
                <View style={styles.goalTopRow}>
                  <View style={styles.goalTitleBlock}>
                    <Text style={styles.modernGoalTitle}>
                      {goal.goalTitle || `Goal Progress #${index + 1}`}
                    </Text>

                    {goal.goalDescription ? (
                      <Text style={styles.goalDescriptionText}>
                        {goal.goalDescription}
                      </Text>
                    ) : null}
                  </View>

                  <View style={styles.goalCategoryBadge}>
                    <Text style={styles.goalCategoryBadgeText}>
                      {goal.category || "GENERAL"}
                    </Text>
                  </View>
                </View>

                <Text style={styles.dropdownLabel}>Progress Status</Text>

                <OptionScroll
                  options={PROGRESS_STATUSES}
                  selected={goal.progressStatus}
                  onSelect={(value) =>
                    updateGoal(index, "progressStatus", value)
                  }
                />

                <Text style={styles.dropdownLabel}>Prompt Level</Text>

                <OptionScroll
                  options={PROMPT_LEVELS}
                  selected={goal.promptLevel}
                  onSelect={(value) => updateGoal(index, "promptLevel", value)}
                />

                <TextInput
                  style={styles.modernGoalInput}
                  placeholder="Describe progress, support provided, and client response..."
                  placeholderTextColor="#94a3b8"
                  multiline
                  value={goal.progressNote}
                  onChangeText={(text) =>
                    updateGoal(index, "progressNote", text)
                  }
                  textAlignVertical="top"
                />
              </View>
            ))
          )}
        </View>

        <View style={styles.behaviorSection}>
          <View style={styles.behaviorHeader}>
            <Text style={styles.sectionTitle}>Behavior Events</Text>

            <TouchableOpacity
              style={styles.addBehaviorButton}
              onPress={addBehaviorEvent}
            >
              <Text style={styles.addBehaviorText}>+ Add</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.ispDescription}>
            Document behavior events, triggers, interventions, and outcomes
            observed during this shift.
          </Text>

          {behaviorEvents.length === 0 ? (
            <View style={styles.emptyGoalBox}>
              <Text style={styles.emptyGoalText}>
                No behavior events added for this shift.
              </Text>
            </View>
          ) : (
            behaviorEvents.map((event, index) => (
              <View key={index} style={styles.behaviorCard}>
                <View style={styles.behaviorCardHeader}>
                  <Text style={styles.behaviorCardTitle}>
                    Behavior Event #{index + 1}
                  </Text>

                  <TouchableOpacity onPress={() => removeBehaviorEvent(index)}>
                    <Text style={styles.removeText}>Remove</Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.dropdownLabel}>Behavior Type</Text>
                <OptionScroll
                  options={BEHAVIOR_TYPES}
                  selected={event.behaviorType}
                  onSelect={(value) =>
                    updateBehaviorEvent(index, "behaviorType", value)
                  }
                />

                <Text style={styles.dropdownLabel}>Trigger</Text>
                <OptionScroll
                  options={BEHAVIOR_TRIGGERS}
                  selected={event.trigger}
                  onSelect={(value) =>
                    updateBehaviorEvent(index, "trigger", value)
                  }
                />

                <Text style={styles.dropdownLabel}>Severity</Text>
                <OptionScroll
                  options={BEHAVIOR_SEVERITIES}
                  selected={event.severity}
                  onSelect={(value) =>
                    updateBehaviorEvent(index, "severity", value)
                  }
                />

                <Text style={styles.dropdownLabel}>Outcome</Text>
                <OptionScroll
                  options={BEHAVIOR_OUTCOMES}
                  selected={event.outcome}
                  onSelect={(value) =>
                    updateBehaviorEvent(index, "outcome", value)
                  }
                />

                <Field
                  label="Duration Minutes"
                  value={event.durationMinutes}
                  onChangeText={(text) =>
                    updateBehaviorEvent(index, "durationMinutes", text)
                  }
                  placeholder="Example: 5"
                />

                <Field
                  label="Intervention Used"
                  value={event.interventionUsed}
                  onChangeText={(text) =>
                    updateBehaviorEvent(index, "interventionUsed", text)
                  }
                  placeholder="Describe redirection, de-escalation, support used..."
                />

                <Field
                  label="Behavior Notes"
                  value={event.notes}
                  onChangeText={(text) =>
                    updateBehaviorEvent(index, "notes", text)
                  }
                  placeholder="Additional behavior details..."
                />
              </View>
            ))
          )}
        </View>

        <TouchableOpacity
          style={[
            styles.shiftToggle,
            shiftCompleted && styles.shiftToggleActive,
          ]}
          onPress={() => setShiftCompleted((current) => !current)}
        >
          <Text
            style={[
              styles.shiftToggleText,
              shiftCompleted && styles.shiftToggleTextActive,
            ]}
          >
            {shiftCompleted
              ? "I confirm this shift was completed."
              : "Shift completion not confirmed."}
          </Text>
        </TouchableOpacity>

        <View style={styles.signatureContainer}>
          <Text style={styles.signatureTitle}>Caregiver Signature</Text>

          <View style={styles.signaturePad}>
            <SignatureScreen
              ref={signatureRef}
              autoClear={false}
              onBegin={() => setScrollEnabled(false)}
              onEnd={() => setScrollEnabled(true)}
              onOK={(sig) => {
                setSignature(sig)
                setScrollEnabled(true)
              }}
              onEmpty={() => setSignature("")}
              descriptionText="Sign above"
              clearText=""
              confirmText=""
              webStyle={`
                .m-signature-pad--footer {
                  display: none;
                }

                .m-signature-pad {
                  box-shadow: none;
                  border: none;
                }

                body, html {
                  width: 100%;
                  height: 100%;
                  overflow: hidden;
                }
              `}
            />
          </View>

          <View style={styles.signatureActions}>
            <TouchableOpacity
              style={styles.clearSignatureButton}
              onPress={() => {
                signatureRef.current?.clearSignature()
                setSignature("")
              }}
            >
              <Text style={styles.clearSignatureText}>Clear</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.saveSignatureButton}
              onPress={() => {
                signatureRef.current?.readSignature()
              }}
            >
              <Text style={styles.saveSignatureText}>Save Signature</Text>
            </TouchableOpacity>
          </View>

          {signature ? (
            <Text style={styles.signatureSaved}>
              Signature saved successfully.
            </Text>
          ) : (
            <Text style={styles.signatureMissing}>
              Draw signature and tap “Save Signature”.
            </Text>
          )}
        </View>

        <TouchableOpacity
          style={[
            styles.submitButton,
            submitting && styles.submitButtonDisabled,
          ]}
          onPress={submitDocumentation}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.submitButtonText}>
              Submit Service Documentation
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  )
}

function OptionScroll({ options, selected, onSelect }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.horizontalOptions}
    >
      {options.map((option) => (
        <TouchableOpacity
          key={option}
          style={[
            styles.dropdownOption,
            selected === option && styles.dropdownOptionActive,
          ]}
          onPress={() => onSelect(option)}
        >
          <Text
            style={[
              styles.dropdownOptionText,
              selected === option && styles.dropdownOptionTextActive,
            ]}
          >
            {formatLabel(option)}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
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
  headerTextBlock: {
    flex: 1,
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
  ispSection: {
    backgroundColor: "#ffffff",
    borderRadius: 24,
    padding: 18,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  ispHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  sectionTitle: {
    color: "#0f172a",
    fontWeight: "900",
    fontSize: 20,
  },
  goalCountBadge: {
    backgroundColor: "#eef2ff",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  goalCountText: {
    color: "#4f46e5",
    fontWeight: "900",
    fontSize: 12,
  },
  ispDescription: {
    color: "#64748b",
    marginBottom: 18,
    lineHeight: 22,
  },
  loadingBox: {
    paddingVertical: 16,
    alignItems: "center",
  },
  loadingText: {
    marginTop: 8,
    color: "#64748b",
    fontWeight: "700",
  },
  emptyGoalBox: {
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#cbd5e1",
    borderRadius: 20,
    padding: 20,
    backgroundColor: "#f8fafc",
  },
  emptyGoalText: {
    color: "#64748b",
    textAlign: "center",
    fontWeight: "700",
  },
  modernGoalCard: {
    backgroundColor: "#f8fafc",
    borderRadius: 22,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#dbeafe",
  },
  goalTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 10,
    marginBottom: 14,
  },
  goalTitleBlock: {
    flex: 1,
  },
  modernGoalTitle: {
    color: "#0f172a",
    fontWeight: "900",
    fontSize: 17,
  },
  goalDescriptionText: {
    marginTop: 6,
    color: "#64748b",
    lineHeight: 20,
  },
  goalCategoryBadge: {
    backgroundColor: "#ede9fe",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  goalCategoryBadgeText: {
    color: "#5b21b6",
    fontWeight: "800",
    fontSize: 11,
  },
  dropdownLabel: {
    color: "#334155",
    fontWeight: "800",
    marginBottom: 10,
  },
  horizontalOptions: {
    marginBottom: 16,
  },
  dropdownOption: {
    backgroundColor: "#ffffff",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    marginRight: 10,
  },
  dropdownOptionActive: {
    backgroundColor: "#4f46e5",
    borderColor: "#4f46e5",
  },
  dropdownOptionText: {
    color: "#334155",
    fontWeight: "800",
    fontSize: 12,
  },
  dropdownOptionTextActive: {
    color: "#ffffff",
  },
  modernGoalInput: {
    minHeight: 100,
    backgroundColor: "#ffffff",
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    color: "#0f172a",
  },
  behaviorSection: {
    backgroundColor: "#ffffff",
    borderRadius: 24,
    padding: 18,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  behaviorHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  addBehaviorButton: {
    backgroundColor: "#2563eb",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  addBehaviorText: {
    color: "#ffffff",
    fontWeight: "900",
  },
  behaviorCard: {
    backgroundColor: "#f8fafc",
    borderRadius: 22,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#dbeafe",
  },
  behaviorCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  behaviorCardTitle: {
    color: "#0f172a",
    fontWeight: "900",
    fontSize: 16,
  },
  removeText: {
    color: "#dc2626",
    fontWeight: "900",
  },
  shiftToggle: {
    backgroundColor: "#ffffff",
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    marginBottom: 16,
  },
  shiftToggleActive: {
    backgroundColor: "#dcfce7",
    borderColor: "#16a34a",
  },
  shiftToggleText: {
    color: "#334155",
    fontWeight: "900",
  },
  shiftToggleTextActive: {
    color: "#166534",
  },
  signatureContainer: {
    marginBottom: 20,
  },
  signatureTitle: {
    marginBottom: 10,
    color: "#334155",
    fontWeight: "900",
    fontSize: 15,
  },
  signaturePad: {
    height: 260,
    backgroundColor: "#ffffff",
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  signatureActions: {
    flexDirection: "row",
    gap: 12,
    marginTop: 14,
  },
  clearSignatureButton: {
    flex: 1,
    backgroundColor: "#e2e8f0",
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: "center",
  },
  saveSignatureButton: {
    flex: 1,
    backgroundColor: "#2563eb",
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: "center",
  },
  clearSignatureText: {
    color: "#334155",
    fontWeight: "900",
  },
  saveSignatureText: {
    color: "#ffffff",
    fontWeight: "900",
  },
  signatureSaved: {
    marginTop: 10,
    color: "#16a34a",
    fontWeight: "800",
  },
  signatureMissing: {
    marginTop: 10,
    color: "#dc2626",
    fontWeight: "800",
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