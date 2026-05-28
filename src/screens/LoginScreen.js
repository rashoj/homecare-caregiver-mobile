import React, { useState } from "react"
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native"

import api from "../api/api"

export default function LoginScreen({ onLogin }) {
  const [email, setEmail] = useState("alex@carebridge-demo.com")
  const [password, setPassword] = useState("Demo@12345")
  const [loading, setLoading] = useState(false)

  async function handleLogin() {
    if (!email.trim() || !password.trim()) {
      Alert.alert("Missing Fields", "Please enter email and password.")
      return
    }

    try {
      setLoading(true)

      const response = await api.post("/auth/login", {
        email,
        password,
      })

      onLogin(response.data)

    } catch (error) {
      Alert.alert(
        "Login Failed",
        error?.response?.data?.message ||
          "Unable to login."
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.container}
      >
        <View style={styles.card}>
          <View style={styles.logoCircle}>
            <Text style={styles.logoText}>HC</Text>
          </View>

          <Text style={styles.title}>
            Caregiver Portal
          </Text>

          <Text style={styles.subtitle}>
            Mobile EVV + Medication Workflow
          </Text>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Email</Text>

            <TextInput
              style={styles.input}
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
              placeholder="Email"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Password</Text>

            <TextInput
              style={styles.input}
              secureTextEntry
              value={password}
              onChangeText={setPassword}
              placeholder="Password"
            />
          </View>

          <TouchableOpacity
            style={styles.button}
            onPress={handleLogin}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.buttonText}>
                Login
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#eff6ff",
  },

  container: {
    flex: 1,
    justifyContent: "center",
    padding: 20,
  },

  card: {
    backgroundColor: "#ffffff",
    borderRadius: 30,
    padding: 28,
  },

  logoCircle: {
    width: 64,
    height: 64,
    borderRadius: 22,
    backgroundColor: "#2563eb",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 22,
  },

  logoText: {
    color: "#ffffff",
    fontSize: 22,
    fontWeight: "900",
  },

  title: {
    fontSize: 32,
    fontWeight: "900",
    color: "#0f172a",
  },

  subtitle: {
    marginTop: 8,
    marginBottom: 24,
    color: "#64748b",
  },

  inputGroup: {
    marginBottom: 18,
  },

  label: {
    marginBottom: 8,
    fontWeight: "700",
    color: "#334155",
  },

  input: {
    backgroundColor: "#f8fafc",
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },

  button: {
    marginTop: 10,
    backgroundColor: "#2563eb",
    borderRadius: 18,
    paddingVertical: 18,
    alignItems: "center",
  },

  buttonText: {
    color: "#ffffff",
    fontWeight: "900",
    fontSize: 16,
  },
})