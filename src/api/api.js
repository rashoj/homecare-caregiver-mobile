import axios from "axios"

export const API_BASE_URL = "https://homecare-backend-3.onrender.com/api"

const api = axios.create({
  baseURL: API_BASE_URL,
})

export default api