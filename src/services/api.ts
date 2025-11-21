import axios from 'axios';

// Use environment variable for API URL
// In development: uses localhost
// In production (Vercel): uses Render backend
const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://vocabbackend-f2gn.onrender.com/api';

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Add request interceptor to include JWT token
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Add response interceptor to handle 401 errors
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            // Only redirect if not already on login/register page to avoid loops
            if (!window.location.pathname.includes('/login') && !window.location.pathname.includes('/register')) {
                localStorage.removeItem('token');
                // Optional: window.location.href = '/login';
            }
        }
        return Promise.reject(error);
    }
);

export const authApi = {
    login: (usernameOrEmail: string, password: string) =>
        api.post('/auth/login', { usernameOrEmail, password }).then(res => res.data),
    register: (username: string, email: string, password: string) =>
        api.post('/auth/register', { username, email, password }).then(res => res.data),
    getCurrentUser: (token: string) =>
        api.get('/auth/me', { headers: { Authorization: `Bearer ${token}` } }).then(res => res.data),
    changePassword: (data: any) => api.post('/auth/change-password', data),
    refreshToken: (refreshToken: string) =>
        api.post('/auth/refreshtoken', { refreshToken }).then(res => res.data),
};


export interface Vocabulary {
    id?: number;
    word: string;
    meaning: string;
    phonetic?: string;
    wordType?: string;
    example?: string;
    synonym?: string;
    antonym?: string;
    category?: string;
    difficulty?: number;
    learned?: boolean;
    reviewCount?: number;
    lastReviewedAt?: string;
    createdAt?: string;
    updatedAt?: string;
    collections?: Collection[];
}

export interface Collection {
    id?: number;
    name: string;
    description?: string;
    vocabularies?: Vocabulary[];
    isPublic?: boolean;
}

export interface UserProgress {
    id?: number;
    totalWords: number;
    learnedWords: number;
    streakDays: number;
    studyTimeMinutes: number;
    studyTimeToday?: number;
    wordsLearnedToday?: number;
    quizzesTaken: number;
    correctAnswers: number;
    totalAnswers: number;
    lastStudyDate?: string;
}

export interface Page<T> {
    content: T[];
    totalPages: number;
    totalElements: number;
    size: number;
    number: number;
    first: boolean;
    last: boolean;
    empty: boolean;
}

// Vocabulary API
export const vocabularyApi = {
    getAll: () => api.get<Vocabulary[]>('/vocabulary'),
    getPage: (page: number = 0, size: number = 10, filter: string = 'all', keyword: string = '', collectionId?: number) =>
        api.get<Page<Vocabulary>>(
            `/vocabulary/list?page=${page}&size=${size}&filter=${filter}&keyword=${keyword}` +
            (collectionId ? `&collectionId=${collectionId}` : '')
        ),
    getById: (id: number) => api.get<Vocabulary>(`/vocabulary/${id}`),
    getByWord: (word: string) => api.get<Vocabulary>(`/vocabulary/word/${word}`),
    getByCategory: (category: string) => api.get<Vocabulary[]>(`/vocabulary/category/${category}`),
    search: (keyword: string) => api.get<Vocabulary[]>(`/vocabulary/search?keyword=${keyword}`),
    getLearned: () => api.get<Vocabulary[]>('/vocabulary/learned'),
    getUnlearned: () => api.get<Vocabulary[]>('/vocabulary/unlearned'),
    getQuizWords: (limit: number = 10, type: 'all' | 'learned' | 'unlearned' = 'all') =>
        api.get<Vocabulary[]>(`/vocabulary/quiz?limit=${limit}&type=${type}`),
    getByCollectionId: (id: number) => api.get<Vocabulary[]>(`/vocabulary/collection/${id}`),
    // NEW: Get vocabularies with collection-specific progress
    getByCollectionIdWithProgress: (id: number) =>
        api.get<{ data: Vocabulary[]; count: number; learned: number; unlearned: number }>(`/vocabulary/collection/${id}/progress`),
    getReviewWords: (limit: number = 20) => api.get<Vocabulary[]>(`/vocabulary/review?limit=${limit}`),
    getStats: () => api.get<{ total: number; learned: number }>('/vocabulary/stats'),
    create: (vocab: Partial<Vocabulary>) => api.post<Vocabulary>('/vocabulary', vocab),
    createBatch: (vocabList: Partial<Vocabulary>[]) => api.post<Vocabulary[]>('/vocabulary/batch', vocabList),
    update: (id: number, vocab: Partial<Vocabulary>) => api.put<Vocabulary>(`/vocabulary/${id}`, vocab),
    markAsLearned: (id: number, learned: boolean) =>
        api.patch<Vocabulary>(`/vocabulary/${id}/learned?learned=${learned}`),
    // NEW: Toggle learned status in a specific collection
    toggleLearnedInCollection: (vocabularyId: number, collectionId: number) =>
        api.patch(`/vocabulary/${vocabularyId}/collection/${collectionId}/toggle-learned`),
    // NEW: Mark as learned/unlearned in a specific collection
    markAsLearnedInCollection: (vocabularyId: number, collectionId: number, learned: boolean) =>
        api.patch(`/vocabulary/${vocabularyId}/collection/${collectionId}/learned?learned=${learned}`),
    // NEW: Add vocabulary to a collection
    addToCollection: (vocabularyId: number, collectionId: number) =>
        api.post<Vocabulary>(`/vocabulary/${vocabularyId}/collection/${collectionId}`),
    // NEW: Remove vocabulary from a collection
    removeFromCollection: (vocabularyId: number, collectionId: number) =>
        api.delete<Vocabulary>(`/vocabulary/${vocabularyId}/collection/${collectionId}`),
    delete: (id: number) => api.delete(`/vocabulary/${id}`),
};

// Progress API
export const progressApi = {
    get: () => api.get<UserProgress>('/progress'),
    incrementLearned: () => api.post<UserProgress>('/progress/learned'),
    addStudyTime: (minutes: number) => api.post<UserProgress>('/progress/study-time', { minutes }),
    recordQuizResult: (correct: number, total: number) =>
        api.post<UserProgress>('/progress/quiz-result', { correct, total }),
};

// Collection API
export const collectionApi = {
    getAll: () => api.get<Collection[]>('/collections'),
    getById: (id: number) => api.get<Collection>(`/collections/${id}`),
    create: (col: Collection) => api.post<Collection>('/collections', col),
    update: (id: number, col: Collection) => api.put<Collection>(`/collections/${id}`, col),
    delete: (id: number) => api.delete(`/collections/${id}`),
    // NEW: Public Collection APIs
    searchPublic: (keyword: string = '', page: number = 0, size: number = 10) =>
        api.get<Page<Collection>>(`/collections/public?keyword=${keyword}&page=${page}&size=${size}`),
    copy: (id: number) => api.post<Collection>(`/collections/${id}/copy`),
    toggleVisibility: (id: number) => api.patch<Collection>(`/collections/${id}/visibility`),
    getVocabularies: (id: number) => api.get<Vocabulary[]>(`/collections/${id}/vocabularies`),
};

// Learning API
export const learningApi = {
    getStats: (collectionId: number) => api.get(`/learning/stats/${collectionId}`),
    getNextQuestion: (collectionId: number) => api.get(`/learning/next/${collectionId}`),
    submitAnswer: (data: { vocabularyId: number; collectionId: number; answer: string; testType: string }) =>
        api.post('/learning/submit', data),
};

export default api;
