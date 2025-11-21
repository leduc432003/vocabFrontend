import { useState, useEffect } from 'react';
import { FaBook, FaQuestionCircle, FaList, FaMoon, FaSun, FaGraduationCap, FaCog, FaCheckCircle, FaCircle, FaSignOutAlt, FaGlobe } from 'react-icons/fa';
import Stats from './Stats';
import Flashcard from './Flashcard';
import Quiz from './Quiz';
import WordList from './WordList';
import VocabManagement from './VocabManagement';
import PublicCollections from './PublicCollections';
import type { Vocabulary, UserProgress } from '../services/api';
import { vocabularyApi, progressApi } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

type Mode = 'flashcard' | 'quiz' | 'list' | 'learned' | 'unlearned' | 'manage' | 'public';

function Dashboard() {
    const [mode, setMode] = useState<Mode>('flashcard');
    const [words, setWords] = useState<Vocabulary[]>([]);
    const [progress, setProgress] = useState<UserProgress | null>(null);
    const [loading, setLoading] = useState(true);
    const [darkMode, setDarkMode] = useState(false);
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        // Check for dark mode preference
        const isDark = localStorage.getItem('darkMode') === 'true';
        setDarkMode(isDark);
        if (isDark) {
            document.documentElement.classList.add('dark');
        }

        loadData();
    }, []);

    const loadData = async () => {
        try {
            setLoading(true);
            const [wordsRes, progressRes] = await Promise.all([
                vocabularyApi.getAll(),
                progressApi.get(),
            ]);
            setWords(wordsRes.data);
            setProgress(progressRes.data);
        } catch (error) {
            console.error('Error loading data:', error);
        } finally {
            setLoading(false);
        }
    };

    const toggleDarkMode = () => {
        const newDarkMode = !darkMode;
        setDarkMode(newDarkMode);
        localStorage.setItem('darkMode', String(newDarkMode));

        if (newDarkMode) {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    };

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const handleModeChange = (newMode: Mode) => {
        setMode(newMode);
    };

    const handleFlashcardComplete = () => {
        loadData();
    };

    const handleQuizComplete = () => {
        loadData();
        setMode('flashcard');
    };

    const handleWordUpdate = () => {
        loadData();
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-500 mx-auto mb-4"></div>
                    <p className="text-xl text-gray-600 dark:text-gray-400">Đang tải dữ liệu...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen pb-12 bg-gray-50 dark:bg-gray-900 transition-colors duration-300">
            {/* Header */}
            <header className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-lg shadow-lg sticky top-0 z-50">
                <div className="container mx-auto px-4 py-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg">
                                <FaGraduationCap className="text-3xl" />
                            </div>
                            <div>
                                <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                                    VocabMaster
                                </h1>
                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                    Xin chào, {user?.username}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            <button
                                onClick={toggleDarkMode}
                                className="p-3 rounded-xl bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                                title="Chế độ sáng/tối"
                            >
                                {darkMode ? <FaSun className="text-xl" /> : <FaMoon className="text-xl" />}
                            </button>
                            <button
                                onClick={handleLogout}
                                className="p-3 rounded-xl bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 hover:bg-red-200 dark:hover:bg-red-900/50 transition-colors"
                                title="Đăng xuất"
                            >
                                <FaSignOutAlt className="text-xl" />
                            </button>
                        </div>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="container mx-auto px-4 py-8">
                {/* Stats */}
                <Stats progress={progress} />

                {/* Mode Selection */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                    <button
                        onClick={() => handleModeChange('flashcard')}
                        className={`card p-6 text-left transition-all duration-300 transform hover:scale-105 ${mode === 'flashcard'
                            ? 'ring-4 ring-blue-500 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20'
                            : ''
                            }`}
                    >
                        <div className="flex items-center gap-4 mb-3">
                            <div className="p-4 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg">
                                <FaBook className="text-2xl" />
                            </div>
                            <h3 className="text-xl font-bold text-gray-800 dark:text-white">
                                Flashcards
                            </h3>
                        </div>
                        <p className="text-gray-600 dark:text-gray-400">
                            Học từ vựng với thẻ lật tương tác
                        </p>
                    </button>

                    <button
                        onClick={() => handleModeChange('quiz')}
                        className={`card p-6 text-left transition-all duration-300 transform hover:scale-105 ${mode === 'quiz'
                            ? 'ring-4 ring-purple-500 bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20'
                            : ''
                            }`}
                    >
                        <div className="flex items-center gap-4 mb-3">
                            <div className="p-4 rounded-xl bg-gradient-to-br from-purple-500 to-pink-600 text-white shadow-lg">
                                <FaQuestionCircle className="text-2xl" />
                            </div>
                            <h3 className="text-xl font-bold text-gray-800 dark:text-white">
                                Quiz
                            </h3>
                        </div>
                        <p className="text-gray-600 dark:text-gray-400">
                            Kiểm tra kiến thức của bạn
                        </p>
                    </button>

                    <button
                        onClick={() => handleModeChange('public')}
                        className={`card p-6 text-left transition-all duration-300 transform hover:scale-105 ${mode === 'public'
                            ? 'ring-4 ring-teal-500 bg-gradient-to-br from-teal-50 to-cyan-50 dark:from-teal-900/20 dark:to-cyan-900/20'
                            : ''
                            }`}
                    >
                        <div className="flex items-center gap-4 mb-3">
                            <div className="p-4 rounded-xl bg-gradient-to-br from-teal-500 to-cyan-600 text-white shadow-lg">
                                <FaGlobe className="text-2xl" />
                            </div>
                            <h3 className="text-xl font-bold text-gray-800 dark:text-white">
                                Cộng đồng
                            </h3>
                        </div>
                        <p className="text-gray-600 dark:text-gray-400">
                            Khám phá bộ từ vựng công khai
                        </p>
                    </button>

                    <button
                        onClick={() => handleModeChange('manage')}
                        className={`card p-6 text-left transition-all duration-300 transform hover:scale-105 ${mode === 'manage'
                            ? 'ring-4 ring-orange-500 bg-gradient-to-br from-orange-50 to-amber-50 dark:from-orange-900/20 dark:to-amber-900/20'
                            : ''
                            }`}
                    >
                        <div className="flex items-center gap-4 mb-3">
                            <div className="p-4 rounded-xl bg-gradient-to-br from-orange-500 to-amber-600 text-white shadow-lg">
                                <FaCog className="text-2xl" />
                            </div>
                            <h3 className="text-xl font-bold text-gray-800 dark:text-white">
                                Quản lý
                            </h3>
                        </div>
                        <p className="text-gray-600 dark:text-gray-400">
                            Thêm, sửa, xóa từ vựng
                        </p>
                    </button>

                    <button
                        onClick={() => handleModeChange('list')}
                        className={`card p-6 text-left transition-all duration-300 transform hover:scale-105 ${mode === 'list'
                            ? 'ring-4 ring-gray-500 bg-gradient-to-br from-gray-50 to-slate-50 dark:from-gray-900/20 dark:to-slate-900/20'
                            : ''
                            }`}
                    >
                        <div className="flex items-center gap-4 mb-3">
                            <div className="p-4 rounded-xl bg-gradient-to-br from-gray-500 to-slate-600 text-white shadow-lg">
                                <FaList className="text-2xl" />
                            </div>
                            <h3 className="text-xl font-bold text-gray-800 dark:text-white">
                                Tất cả từ vựng
                            </h3>
                        </div>
                        <p className="text-gray-600 dark:text-gray-400">
                            Xem danh sách đầy đủ
                        </p>
                    </button>

                    <button
                        onClick={() => handleModeChange('learned')}
                        className={`card p-6 text-left transition-all duration-300 transform hover:scale-105 ${mode === 'learned'
                            ? 'ring-4 ring-green-500 bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20'
                            : ''
                            }`}
                    >
                        <div className="flex items-center gap-4 mb-3">
                            <div className="p-4 rounded-xl bg-gradient-to-br from-green-500 to-emerald-600 text-white shadow-lg">
                                <FaCheckCircle className="text-2xl" />
                            </div>
                            <div>
                                <h3 className="text-xl font-bold text-gray-800 dark:text-white">
                                    Đã học
                                </h3>
                                <p className="text-sm font-semibold text-green-600 dark:text-green-400">
                                    {progress?.learnedWords || 0} từ
                                </p>
                            </div>
                        </div>
                        <p className="text-gray-600 dark:text-gray-400">
                            Danh sách từ đã thuộc
                        </p>
                    </button>

                    <button
                        onClick={() => handleModeChange('unlearned')}
                        className={`card p-6 text-left transition-all duration-300 transform hover:scale-105 ${mode === 'unlearned'
                            ? 'ring-4 ring-red-500 bg-gradient-to-br from-red-50 to-rose-50 dark:from-red-900/20 dark:to-rose-900/20'
                            : ''
                            }`}
                    >
                        <div className="flex items-center gap-4 mb-3">
                            <div className="p-4 rounded-xl bg-gradient-to-br from-red-500 to-rose-600 text-white shadow-lg">
                                <FaCircle className="text-2xl" />
                            </div>
                            <div>
                                <h3 className="text-xl font-bold text-gray-800 dark:text-white">
                                    Chưa học
                                </h3>
                                <p className="text-sm font-semibold text-red-600 dark:text-red-400">
                                    {(progress?.totalWords || 0) - (progress?.learnedWords || 0)} từ
                                </p>
                            </div>
                        </div>
                        <p className="text-gray-600 dark:text-gray-400">
                            Danh sách từ cần học
                        </p>
                    </button>
                </div>

                {/* Content Area */}
                <div className="animate-fade-in">
                    {mode === 'flashcard' && (
                        <Flashcard words={words} onComplete={handleFlashcardComplete} />
                    )}
                    {mode === 'quiz' && (
                        <Quiz onComplete={handleQuizComplete} />
                    )}
                    {mode === 'public' && (
                        <PublicCollections />
                    )}
                    {mode === 'list' && (
                        <WordList onWordUpdate={handleWordUpdate} initialFilter="all" />
                    )}
                    {mode === 'learned' && (
                        <WordList onWordUpdate={handleWordUpdate} initialFilter="learned" />
                    )}
                    {mode === 'unlearned' && (
                        <WordList onWordUpdate={handleWordUpdate} initialFilter="unlearned" />
                    )}
                    {mode === 'manage' && (
                        <VocabManagement onVocabChange={handleWordUpdate} />
                    )}
                </div>
            </main>

            {/* Footer */}
            <footer className="mt-12 py-6 text-center text-gray-600 dark:text-gray-400">
                <p>© 2025 VocabMaster - Học từ vựng tiếng Anh hiệu quả</p>
            </footer>
        </div>
    );
}

export default Dashboard;
