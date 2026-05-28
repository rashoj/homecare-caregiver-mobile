import React, { useState } from "react"
import { StatusBar } from "expo-status-bar"

import LoginScreen from "./src/screens/LoginScreen"
import DashboardScreen from "./src/screens/DashboardScreen"
import MARScreen from "./src/screens/MARScreen"
import VisitNoteScreen from "./src/screens/VisitNoteScreen"
import ServiceDocumentationScreen from "./src/screens/ServiceDocumentationScreen"
import IncidentScreen from "./src/screens/IncidentScreen"

export default function App() {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState("")
  const [currentScreen, setCurrentScreen] = useState("dashboard")
  const [assignment, setAssignment] = useState(null)

  function handleLogin(loginData) {
    setUser(loginData)
    setToken(loginData.token || loginData.jwt || "")
    setCurrentScreen("dashboard")
  }

  function handleLogout() {
    setUser(null)
    setToken("")
    setAssignment(null)
    setCurrentScreen("dashboard")
  }

  if (!user) {
    return (
      <>
        <StatusBar style="dark" />
        <LoginScreen onLogin={handleLogin} />
      </>
    )
  }

  if (currentScreen === "mar") {
    return (
      <>
        <StatusBar style="dark" />
        <MARScreen
          user={user}
          token={token}
          assignment={assignment}
          onBack={() => setCurrentScreen("dashboard")}
        />
      </>
    )
  }

  if (currentScreen === "visitNote") {
    return (
      <>
        <StatusBar style="dark" />
        <VisitNoteScreen
          user={user}
          token={token}
          assignment={assignment}
          onBack={() => setCurrentScreen("dashboard")}
        />
      </>
    )
  }

  if (currentScreen === "serviceDocs") {
    return (
      <>
        <StatusBar style="dark" />
        <ServiceDocumentationScreen
          user={user}
          token={token}
          assignment={assignment}
          onBack={() => setCurrentScreen("dashboard")}
        />
      </>
    )
  }

  if (currentScreen === "incident") {
    return (
      <>
        <StatusBar style="dark" />
        <IncidentScreen
          user={user}
          token={token}
          assignment={assignment}
          onBack={() => setCurrentScreen("dashboard")}
        />
      </>
    )
  }

  return (
    <>
      <StatusBar style="dark" />
      <DashboardScreen
        user={user}
        token={token}
        onLogout={handleLogout}
        setAssignment={setAssignment}
        onOpenMAR={(selectedAssignment) => {
          setAssignment(selectedAssignment)
          setCurrentScreen("mar")
        }}
        onOpenVisitNote={(selectedAssignment) => {
          setAssignment(selectedAssignment)
          setCurrentScreen("visitNote")
        }}
        onOpenServiceDocs={(selectedAssignment) => {
          setAssignment(selectedAssignment)
          setCurrentScreen("serviceDocs")
        }}
        onOpenIncident={(selectedAssignment) => {
          setAssignment(selectedAssignment)
          setCurrentScreen("incident")
        }}
      />
    </>
  )
}