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
} from "react-native"
import * as Location from "expo-location"

import api from "../api/api"

export default function DashboardScreen({
  user,
  token,
  onLogout,
  onOpenMAR,
  onOpenVisitNote,
  onOpenServiceDocs,
  onOpenIncident,
  setAssignment,
}) {
  const [assignment, setAssignmentData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [clockedIn, setClockedIn] = useState(false)
  const [clockedOut, setClockedOut] = useState(false)
  const [gpsStatus, setGpsStatus] = useState("")

  useEffect(() => {
    loadAssignment()
  }, [])

  async function loadAssignment() {
    try {
      setLoading(true)

      const response = await api.get(
        `/caregiver/assignments/today?caregiverId=${user.id}`,
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }
      )

      setAssignmentData(response.data)

      if (setAssignment) {
        setAssignment(response.data)
      }

      if (response.data?.status === "IN_PROGRESS") {
        setClockedIn(true)
        setClockedOut(false)
      }

      if (response.data?.status === "COMPLETED") {
        setClockedIn(false)
        setClockedOut(true)
      }
    } catch {
      setAssignmentData(null)

      if (setAssignment) {
        setAssignment(null)
      }
    } finally {
      setLoading(false)
    }
  }

  async function getCurrentLocation() {
    const permission = await Location.requestForegroundPermissionsAsync()

    if (permission.status !== "granted") {
      throw new Error("Location permission denied")
    }

    const location = await Location.getCurrentPositionAsync({})

    return {
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
    }
  }

  function getAppointmentId() {
    return assignment?.appointmentId || assignment?.id
  }

  async function handleClockIn() {
    if (!assignment) {
      Alert.alert("No Assignment", "No assignment found.")
      return
    }

    try {
      setGpsStatus("Getting GPS location...")

      const gps = await getCurrentLocation()

      await api.post(
        "/clock/in",
        {
          appointmentId: getAppointmentId(),
          latitude: gps.latitude,
          longitude: gps.longitude,
          notes: "",
        },
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }
      )

      setClockedIn(true)
      setClockedOut(false)
      setGpsStatus(`Clocked in successfully at ${new Date().toLocaleTimeString()}`)
    } catch (error) {
      Alert.alert(
        "Clock In Failed",
        error?.response?.data?.message || error.message || "Unable to clock in."
      )
    }
  }

  async function handleClockOut() {
    if (!assignment) {
      Alert.alert("No Assignment", "No assignment found.")
      return
    }

    try {
      setGpsStatus("Getting GPS location...")

      const gps = await getCurrentLocation()

      await api.post(
        "/clock/out",
        {
          appointmentId: getAppointmentId(),
          latitude: gps.latitude,
          longitude: gps.longitude,
          notes: "",
        },
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }
      )

      setClockedOut(true)
      setClockedIn(false)
      setGpsStatus(`Clocked out successfully at ${new Date().toLocaleTimeString()}`)
    } catch (error) {
      Alert.alert(
        "Clock Out Failed",
        error?.response?.data?.message || error.message || "Unable to clock out."
      )
    }
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.center}>
          <ActivityIndicator color="#2563eb" />
          <Text style={styles.loadingText}>Loading today&apos;s visit...</Text>
        </View>
      </SafeAreaView>
    )
  }

  const clientName =
    assignment?.client?.name ||
    assignment?.client?.fullName ||
    assignment?.clientName ||
    "Assigned Client"

  const clientAddress =
    assignment?.client?.address ||
    assignment?.clientAddress ||
    "Address not available"

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.smallText}>Caregiver Portal</Text>
            <Text style={styles.title}>Welcome, {user.fullName || user.name}</Text>
          </View>

          <TouchableOpacity style={styles.logoutButton} onPress={onLogout}>
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </View>

        {!assignment ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No visit scheduled today</Text>
            <Text style={styles.emptyText}>
              You are logged in successfully. No assigned client visit was found
              for today.
            </Text>
          </View>
        ) : (
          <>
            <View style={styles.shiftCard}>
              <View style={styles.statusPill}>
                <Text style={styles.statusPillText}>
                  {clockedOut
                    ? "CLOCKED OUT"
                    : clockedIn
                    ? "CLOCKED IN"
                    : assignment.status || "SCHEDULED"}
                </Text>
              </View>

              <Text style={styles.shiftLabel}>Today&apos;s Assignment</Text>
              <Text style={styles.clientName}>{clientName}</Text>

              <InfoBox label="Client Address" value={clientAddress} />
              <InfoBox label="Appointment ID" value={getAppointmentId() || "—"} />
            </View>

            <View style={styles.actionGrid}>
              <TouchableOpacity
                style={[styles.actionCard, clockedIn && styles.activeCard]}
                onPress={handleClockIn}
                disabled={clockedIn || clockedOut}
              >
                <Text style={styles.actionTitle}>Clock In</Text>
                <Text style={styles.actionSubtitle}>GPS EVV verification</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.actionCard, clockedOut && styles.activeCard]}
                onPress={handleClockOut}
                disabled={!clockedIn || clockedOut}
              >
                <Text style={styles.actionTitle}>Clock Out</Text>
                <Text style={styles.actionSubtitle}>Complete shift</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionCard}
                onPress={() => onOpenMAR(assignment)}
              >
                <Text style={styles.actionTitle}>MAR</Text>
                <Text style={styles.actionSubtitle}>Medication pass</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionCard}
                onPress={() => onOpenVisitNote(assignment)}
              >
                <Text style={styles.actionTitle}>Visit Notes</Text>
                <Text style={styles.actionSubtitle}>Daily care note</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionCard}
                onPress={() => onOpenServiceDocs(assignment)}
              >
                <Text style={styles.actionTitle}>Service Docs</Text>
                <Text style={styles.actionSubtitle}>Shift documentation</Text>
              </TouchableOpacity>

              <TouchableOpacity
  style={styles.actionCard}
  onPress={() => onOpenIncident(assignment)}
>
                <Text style={styles.actionTitle}>Incident</Text>
                <Text style={styles.actionSubtitle}>Report issue</Text>
              </TouchableOpacity>
            </View>

            {gpsStatus ? (
              <View style={styles.gpsBox}>
                <Text style={styles.gpsText}>{gpsStatus}</Text>
              </View>
            ) : null}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

function InfoBox({ label, value }) {
  return (
    <View style={styles.infoBox}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#eff6ff" },
  container: { padding: 20, paddingBottom: 40 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  loadingText: { marginTop: 12, color: "#64748b", fontWeight: "700" },
  headerRow: {
    marginBottom: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  smallText: { color: "#64748b", fontSize: 13, fontWeight: "800" },
  title: {
    marginTop: 4,
    color: "#0f172a",
    fontSize: 24,
    fontWeight: "900",
  },
  logoutButton: {
    backgroundColor: "#e2e8f0",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
  },
  logoutText: { color: "#334155", fontWeight: "800" },
  shiftCard: {
    backgroundColor: "#1d4ed8",
    borderRadius: 28,
    padding: 24,
  },
  statusPill: {
    alignSelf: "flex-start",
    backgroundColor: "#dbeafe",
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    marginBottom: 18,
  },
  statusPillText: { color: "#1e40af", fontSize: 12, fontWeight: "900" },
  shiftLabel: { color: "#bfdbfe", fontSize: 14, fontWeight: "800" },
  clientName: {
    marginTop: 6,
    color: "#ffffff",
    fontSize: 30,
    fontWeight: "900",
  },
  infoBox: {
    marginTop: 16,
    backgroundColor: "rgba(255,255,255,0.12)",
    padding: 14,
    borderRadius: 18,
  },
  infoLabel: { color: "#bfdbfe", fontSize: 12, fontWeight: "800" },
  infoValue: { marginTop: 4, color: "#ffffff", fontSize: 15, fontWeight: "800" },
  actionGrid: {
    marginTop: 20,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  actionCard: {
    width: "48%",
    backgroundColor: "#ffffff",
    borderRadius: 22,
    padding: 18,
  },
  activeCard: { backgroundColor: "#dbeafe" },
  actionTitle: { color: "#0f172a", fontSize: 17, fontWeight: "900" },
  actionSubtitle: { marginTop: 6, color: "#64748b", fontSize: 13 },
  gpsBox: {
    marginTop: 18,
    backgroundColor: "#ecfeff",
    borderRadius: 18,
    padding: 16,
  },
  gpsText: { color: "#155e75", fontWeight: "800" },
  emptyCard: {
    backgroundColor: "#ffffff",
    borderRadius: 28,
    padding: 26,
  },
  emptyTitle: { color: "#0f172a", fontSize: 26, fontWeight: "900" },
  emptyText: { marginTop: 12, color: "#64748b", fontSize: 15, lineHeight: 23 },
})