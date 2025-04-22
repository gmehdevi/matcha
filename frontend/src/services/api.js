import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL;

export default {
  createUser(userData) {
    return axios.post(`${API_URL}/users`, userData);
  },
  updateUser(userId, userData) {
    return axios.put(`${API_URL}/users/${userId}`, userData);
  },
  getUser(userId) {
    return axios.get(`${API_URL}/users/${userId}`);
  },
  deleteUser(userId) {
    return axios.delete(`${API_URL}/users/${userId}`);
  },
  getUsers() {
    return axios.get(`${API_URL}/users`);
  },

};
