import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export default api;

// Auth
export const login = (email: string, password: string) =>
  api.post('/auth/login', { email, password });
export const register = (name: string, email: string, password: string) =>
  api.post('/auth/register', { name, email, password });

// Users
export const getUsers = () => api.get('/users');
export const getPresenters = () => api.get('/users/presenters');
export const createUser = (data: { name: string; email: string; password: string; role: string }) =>
  api.post('/users', data);
export const updateUserRole = (id: string, role: string) =>
  api.patch(`/users/${id}/role`, { role });
export const deleteUser = (id: string) => api.delete(`/users/${id}`);

// Trainings
export const getTrainings = () => api.get('/trainings');
export const getTraining = (id: string) => api.get(`/trainings/${id}`);
export const createTraining = (data: any) => api.post('/trainings', data);
export const updateTraining = (id: string, data: any) => api.patch(`/trainings/${id}`, data);
export const deleteTraining = (id: string) => api.delete(`/trainings/${id}`);

// Topics
export const getTopics = () => api.get('/topics');
export const createTopic = (data: { title: string; description?: string }) =>
  api.post('/topics', data);
export const voteTopic = (id: string, vote: 1 | -1 | 0) =>
  api.post(`/topics/${id}/vote`, { vote });
export const updateTopicStatus = (id: string, status: string) =>
  api.patch(`/topics/${id}/status`, { status });
export const deleteTopic = (id: string) => api.delete(`/topics/${id}`);
