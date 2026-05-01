import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '',
  timeout: 8000
});

export function toErrorMessage(error) {
  return error.response?.data?.message || error.response?.data?.detail || error.message;
}
