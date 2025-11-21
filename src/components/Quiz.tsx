import React, { useState, useEffect, useRef } from 'react';
import { FaTrophy, FaRedo, FaKeyboard, FaListUl, FaLanguage, FaRandom, FaBookOpen, FaGraduationCap, FaVolumeUp } from 'react-icons/fa';
import type { Vocabulary, Collection } from '../services/api';
import { progressApi, vocabularyApi, collectionApi } from '../services/api';

interface QuizProps {
    onComplete: () => void;
}

type QuizMode = 'meaning' | 'word' | 'writing' | 'mixed';
type QuestionType = 'meaning' | 'word' | 'writing';
type QuizType = 'review' | 'learn' | null;

interface Question {
    word: Vocabulary;
    type: QuestionType;
    options?: string[]; // For multiple choice
    correctAnswer: string;
}

const Quiz: React.FC<QuizProps> = ({ onComplete }) => {
    // Core quiz state
    const [quizType, setQuizType] = useState<QuizType>(null);
    const [mode, setMode] = useState<QuizMode | null>(null);
    const [currentQuestion, setCurrentQuestion] = useState(0);
    const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
    const [inputAnswer, setInputAnswer] = useState('');
    const [score, setScore] = useState(0);
    const [showResult, setShowResult] = useState(false);
    const [isAnswered, setIsAnswered] = useState(false);
    const [questions, setQuestions] = useState<Question[]>([]);
    const [loading, setLoading] = useState(false);

    // Collection handling
    const [collections, setCollections] = useState<Collection[]>([]);
    const [selectedCollectionId, setSelectedCollectionId] = useState<number | null>(null);

    // Track correctly answered words for auto-marking as learned
    const [correctlyAnsweredWords, setCorrectlyAnsweredWords] = useState<Set<number>>(new Set());

    // Timer for study time
    const studyTimeRef = useRef<number>(0);

    // ---------------------------------------------------------------------
    // Load collections on mount (optional for quiz filtering)
    // ---------------------------------------------------------------------
    useEffect(() => {
        const load = async () => {
            try {
                const res = await collectionApi.getAll();
                setCollections(res.data);
            } catch (e) {
                console.error('Failed to load collections for quiz', e);
            }
        };
        load();
    }, []);

    // ---------------------------------------------------------------------
    // Timer handling – start when a mode is chosen, stop on finish
    // ---------------------------------------------------------------------
    useEffect(() => {
        let interval: ReturnType<typeof setInterval> | undefined;
        if (mode && !showResult) {
            interval = setInterval(() => {
                studyTimeRef.current += 1;
            }, 1000);
        }
        return () => {
            if (interval) clearInterval(interval);
        };
    }, [mode, showResult]);

    // ---------------------------------------------------------------------
    // Speech synthesis helper
    // ---------------------------------------------------------------------
    const handleSpeak = (text: string) => {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'en-US';
        window.speechSynthesis.speak(utterance);
    };

    // ---------------------------------------------------------------------
    // Generate quiz questions – now supports optional collection filtering
    // ---------------------------------------------------------------------
    const fetchAndGenerateQuiz = async (selectedMode: QuizMode) => {
        setLoading(true);
        setCorrectlyAnsweredWords(new Set()); // Reset tracking
        try {
            let quizWords: Vocabulary[] = [];
            if (selectedCollectionId) {
                // Fetch words belonging to the chosen collection with collection-specific progress
                const res = await vocabularyApi.getByCollectionIdWithProgress(selectedCollectionId);
                quizWords = res.data.data;

                // Apply learned/unlearned filter based on quiz type
                if (quizType === 'learn') {
                    // Exclude already learned words for "Học từ mới"
                    quizWords = quizWords.filter(v => !v.learned);
                } else if (quizType === 'review') {
                    // Keep only learned words for "Ôn tập"
                    quizWords = quizWords.filter(v => v.learned);
                }
            } else {
                // No collection selected => fetch all words
                const res = await vocabularyApi.getAll();
                quizWords = res.data;

                // Apply learned/unlearned filter for global quiz
                if (quizType === 'learn') {
                    quizWords = quizWords.filter(v => !v.learned);
                } else if (quizType === 'review') {
                    quizWords = quizWords.filter(v => v.learned);
                }
            }

            if (quizWords.length === 0) {
                setLoading(false);
                return; // Will show "no words" state in UI
            }

            const newQuestions = quizWords.map((word) => {
                let type: QuestionType;
                if (selectedMode === 'mixed') {
                    const types: QuestionType[] = ['meaning', 'word', 'writing'];
                    type = types[Math.floor(Math.random() * types.length)];
                } else {
                    type = selectedMode as QuestionType;
                }

                let options: string[] = [];
                let correctAnswer = '';

                if (type === 'meaning') {
                    correctAnswer = word.meaning;
                    const wrongAnswers = quizWords
                        .filter((w) => w.id !== word.id)
                        .map((w) => w.meaning)
                        .sort(() => Math.random() - 0.5)
                        .slice(0, 3);
                    options = [...wrongAnswers, correctAnswer].sort(() => Math.random() - 0.5);
                } else if (type === 'word') {
                    correctAnswer = word.word;
                    const wrongAnswers = quizWords
                        .filter((w) => w.id !== word.id)
                        .map((w) => w.word)
                        .sort(() => Math.random() - 0.5)
                        .slice(0, 3);
                    options = [...wrongAnswers, correctAnswer].sort(() => Math.random() - 0.5);
                } else if (type === 'writing') {
                    correctAnswer = word.word;
                }

                return { word, type, options, correctAnswer } as Question;
            });

            setQuestions(newQuestions);
            setMode(selectedMode);
            setCurrentQuestion(0);
            setScore(0);
            setShowResult(false);
            setIsAnswered(false);
            setInputAnswer('');
        } catch (error) {
            console.error('Error generating quiz:', error);
            alert('Có lỗi xảy ra khi tạo bài kiểm tra. Vui lòng thử lại.');
        } finally {
            setLoading(false);
        }
    };

    // ---------------------------------------------------------------------
    // Answer handling
    // ---------------------------------------------------------------------
    const handleAnswer = (answer: string) => {
        if (isAnswered) return;
        setSelectedAnswer(answer);
        setIsAnswered(true);
        const current = questions[currentQuestion];
        const isCorrect = answer.toLowerCase().trim() === current.correctAnswer.toLowerCase().trim();
        if (isCorrect) {
            setScore((s) => s + 1);
            // Track correctly answered word
            if (current.word.id) {
                setCorrectlyAnsweredWords(prev => new Set(prev).add(current.word.id!));
            }
        }
    };

    const handleNext = () => {
        if (currentQuestion < questions.length - 1) {
            setCurrentQuestion((c) => c + 1);
            setSelectedAnswer(null);
            setInputAnswer('');
            setIsAnswered(false);
        } else {
            handleFinish();
        }
    };

    // ---------------------------------------------------------------------
    // Finish – record result & study time
    // ---------------------------------------------------------------------
    const handleFinish = async () => {
        setShowResult(true);
        try {
            await progressApi.recordQuizResult(score, questions.length);
            const minutes = Math.ceil(studyTimeRef.current / 60);
            if (minutes > 0) await progressApi.addStudyTime(minutes);

            // Auto-mark correctly answered words as learned
            if (quizType === 'learn' && correctlyAnsweredWords.size > 0) {
                if (!selectedCollectionId) {
                    // Global quiz: Mark as learned globally
                    const markPromises = Array.from(correctlyAnsweredWords).map(wordId =>
                        vocabularyApi.markAsLearned(wordId, true).catch(err => {
                            console.error(`Failed to mark word ${wordId} as learned:`, err);
                        })
                    );
                    await Promise.all(markPromises);
                } else {
                    // Collection quiz: Mark as learned in the specific collection
                    const markPromises = Array.from(correctlyAnsweredWords).map(wordId =>
                        vocabularyApi.markAsLearnedInCollection(wordId, selectedCollectionId, true).catch(err => {
                            console.error(`Failed to mark word ${wordId} as learned in collection:`, err);
                        })
                    );
                    await Promise.all(markPromises);
                }
            }
        } catch (error) {
            console.error('Error recording result:', error);
        }
    };

    const handleRetry = () => {
        setQuizType(null);
        setMode(null);
        setQuestions([]);
        setSelectedCollectionId(null);
        setCorrectlyAnsweredWords(new Set());
        studyTimeRef.current = 0;
    };

    // ---------------------------------------------------------------------
    // Helper – difficulty colour (kept for consistency)
    // ---------------------------------------------------------------------
    const getDifficultyColor = (difficulty: number) => {
        const colors = ['bg-green-500', 'bg-blue-500', 'bg-yellow-500', 'bg-orange-500', 'bg-red-500'];
        return colors[difficulty - 1] || 'bg-gray-500';
    };

    // ---------------------------------------------------------------------
    // Render
    // ---------------------------------------------------------------------
    if (loading) {
        return (
            <div className="text-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4" />
                <p className="text-gray-600 dark:text-gray-400">Đang tạo bài kiểm tra...</p>
            </div>
        );
    }

    // Step 1 – Choose collection (optional) and quiz type
    if (!quizType) {
        return (
            <div className="max-w-4xl mx-auto animate-fade-in">
                <h2 className="text-3xl font-bold text-center text-gray-800 dark:text-white mb-8">
                    Bạn muốn làm gì?
                </h2>
                {/* Collection selector */}
                {collections.length > 0 && (
                    <div className="mb-6 flex items-center justify-center gap-2">
                        <label className="text-gray-700 dark:text-gray-300 font-medium">Chọn thư mục (không bắt buộc):</label>
                        <select
                            value={selectedCollectionId ?? ''}
                            onChange={(e) => setSelectedCollectionId(e.target.value ? Number(e.target.value) : null)}
                            className="input-field"
                        >
                            <option value="">Tất cả từ</option>
                            {collections.map((col) => (
                                <option key={col.id} value={col.id}>
                                    {col.name}
                                </option>
                            ))}
                        </select>
                        {selectedCollectionId && (
                            <button
                                onClick={() => setSelectedCollectionId(null)}
                                className="btn-secondary flex items-center gap-1"
                            >
                                <FaRedo size={14} /> Xóa lọc
                            </button>
                        )}
                    </div>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <button onClick={() => setQuizType('learn')} className="card p-8 hover:scale-105 transition-transform text-left group">
                        <div className="flex items-center gap-4 mb-4">
                            <div className="p-4 rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                                <FaBookOpen className="text-3xl" />
                            </div>
                            <h3 className="text-xl font-bold text-gray-800 dark:text-white">Học từ mới</h3>
                        </div>
                        <p className="text-gray-600 dark:text-gray-400">
                            Kiểm tra với các từ bạn chưa học. Các từ đã học sẽ không xuất hiện.
                        </p>
                    </button>
                    <button onClick={() => setQuizType('review')} className="card p-8 hover:scale-105 transition-transform text-left group">
                        <div className="flex items-center gap-4 mb-4">
                            <div className="p-4 rounded-xl bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400 group-hover:bg-green-600 group-hover:text-white transition-colors">
                                <FaGraduationCap className="text-3xl" />
                            </div>
                            <h3 className="text-xl font-bold text-gray-800 dark:text-white">Ôn tập từ đã học</h3>
                        </div>
                        <p className="text-gray-600 dark:text-gray-400">
                            Kiểm tra lại kiến thức với các từ bạn đã đánh dấu là đã học.
                        </p>
                    </button>
                </div>
            </div>
        );
    }

    // Step 2 – Choose mode (meaning, word, writing, mixed)
    if (!mode) {
        return (
            <div className="max-w-4xl mx-auto animate-fade-in">
                <div className="flex items-center justify-between mb-8">
                    <button onClick={() => setQuizType(null)} className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 flex items-center gap-2">
                        <FaRedo className="transform rotate-180" /> Quay lại
                    </button>
                    <h2 className="text-3xl font-bold text-center text-gray-800 dark:text-white">Chọn cách kiểm tra</h2>
                    <div className="w-20" />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <button onClick={() => fetchAndGenerateQuiz('meaning')} className="card p-8 hover:scale-105 transition-transform text-left group">
                        <div className="flex items-center gap-4 mb-4">
                            <div className="p-4 rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                                <FaListUl className="text-3xl" />
                            </div>
                            <h3 className="text-xl font-bold text-gray-800 dark:text-white">Chọn nghĩa đúng</h3>
                        </div>
                        <p className="text-gray-600 dark:text-gray-400">
                            Xem từ tiếng Anh và chọn nghĩa tiếng Việt tương ứng
                        </p>
                    </button>
                    <button onClick={() => fetchAndGenerateQuiz('word')} className="card p-8 hover:scale-105 transition-transform text-left group">
                        <div className="flex items-center gap-4 mb-4">
                            <div className="p-4 rounded-xl bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400 group-hover:bg-purple-600 group-hover:text-white transition-colors">
                                <FaLanguage className="text-3xl" />
                            </div>
                            <h3 className="text-xl font-bold text-gray-800 dark:text-white">Chọn từ đúng</h3>
                        </div>
                        <p className="text-gray-600 dark:text-gray-400">
                            Xem nghĩa tiếng Việt và chọn từ tiếng Anh tương ứng
                        </p>
                    </button>
                    <button onClick={() => fetchAndGenerateQuiz('writing')} className="card p-8 hover:scale-105 transition-transform text-left group">
                        <div className="flex items-center gap-4 mb-4">
                            <div className="p-4 rounded-xl bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400 group-hover:bg-green-600 group-hover:text-white transition-colors">
                                <FaKeyboard className="text-3xl" />
                            </div>
                            <h3 className="text-xl font-bold text-gray-800 dark:text-white">Viết từ vựng</h3>
                        </div>
                        <p className="text-gray-600 dark:text-gray-400">
                            Xem nghĩa và gõ lại từ tiếng Anh chính xác
                        </p>
                    </button>
                    <button onClick={() => fetchAndGenerateQuiz('mixed')} className="card p-8 hover:scale-105 transition-transform text-left group">
                        <div className="flex items-center gap-4 mb-4">
                            <div className="p-4 rounded-xl bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400 group-hover:bg-orange-600 group-hover:text-white transition-colors">
                                <FaRandom className="text-3xl" />
                            </div>
                            <h3 className="text-xl font-bold text-gray-800 dark:text-white">Tổng hợp</h3>
                        </div>
                        <p className="text-gray-600 dark:text-gray-400">
                            Kết hợp ngẫu nhiên tất cả các chế độ trên
                        </p>
                    </button>
                </div>
            </div>
        );
    }

    // Empty state - No words available
    if (mode && questions.length === 0) {
        const getMessage = () => {
            if (selectedCollectionId) {
                return {
                    title: '📚 Thư mục trống',
                    message: 'Thư mục này chưa có từ vựng để làm bài kiểm tra.',
                    icon: '📖'
                };
            }
            if (quizType === 'review') {
                return {
                    title: '🎯 Chưa có từ để ôn tập',
                    message: 'Bạn chưa có từ nào đã học để ôn tập! Hãy học từ mới trước nhé.',
                    icon: '📝'
                };
            }
            return {
                title: '🎉 Chúc mừng!',
                message: 'Bạn đã học hết các từ vựng hiện có! Thật tuyệt vời!',
                icon: '🏆'
            };
        };

        const { title, message, icon } = getMessage();

        return (
            <div className="max-w-2xl mx-auto animate-fade-in">
                <div className="card p-12 text-center">
                    <div className="text-8xl mb-6">{icon}</div>
                    <h2 className="text-3xl font-bold text-gray-800 dark:text-white mb-4">{title}</h2>
                    <p className="text-lg text-gray-600 dark:text-gray-400 mb-8">{message}</p>
                    <div className="flex gap-4 justify-center">
                        <button
                            onClick={handleRetry}
                            className="btn-primary flex items-center gap-2"
                        >
                            <FaRedo /> Thử lại
                        </button>
                        {quizType === 'review' && (
                            <button
                                onClick={() => {
                                    setQuizType('learn');
                                    setMode(null);
                                }}
                                className="btn-secondary flex items-center gap-2"
                            >
                                <FaBookOpen /> Học từ mới
                            </button>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    // Result view
    if (showResult) {
        const percentage = (score / questions.length) * 100;
        return (
            <div className="max-w-2xl mx-auto text-center animate-fade-in">
                <div className="card p-12 bg-gradient-to-br from-white to-purple-50 dark:from-gray-800 dark:to-purple-900/20">
                    <div className="mb-6">
                        <div className="inline-block p-6 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 text-white shadow-2xl animate-bounce-slow">
                            <FaTrophy className="text-6xl" />
                        </div>
                    </div>
                    <h2 className="text-4xl font-bold text-gray-800 dark:text-white mb-4">
                        {percentage === 100 ? 'Hoàn hảo! 🎉' : percentage >= 80 ? 'Xuất sắc! 🌟' : 'Hoàn thành! 👍'}
                    </h2>
                    <div className="text-6xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-6">
                        {score}/{questions.length}
                    </div>
                    <div className="mb-8">
                        <div className="w-full h-4 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                            <div className="h-full bg-gradient-to-r from-green-500 to-emerald-500 transition-all duration-1000" style={{ width: `${percentage}%` }} />
                        </div>
                        <p className="text-gray-600 dark:text-gray-400 mt-2">
                            Thời gian học: {Math.ceil(studyTimeRef.current / 60)} phút
                        </p>
                    </div>
                    <div className="flex gap-4 justify-center">
                        <button onClick={handleRetry} className="btn-secondary flex items-center gap-2">
                            <FaRedo /> Làm bài khác
                        </button>
                        <button onClick={onComplete} className="btn-primary">
                            Về trang chủ
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // Main quiz UI (question display)
    const current = questions[currentQuestion];
    return (
        <div className="max-w-3xl mx-auto animate-fade-in">
            {/* Progress */}
            <div className="mb-6 flex items-center justify-between">
                <div className="text-lg font-semibold text-gray-700 dark:text-gray-300">
                    Câu {currentQuestion + 1} / {questions.length}
                </div>
                <div className="text-lg font-semibold text-blue-600 dark:text-blue-400">
                    Điểm: {score}
                </div>
            </div>
            <div className="mb-4">
                <div className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-blue-500 to-indigo-600 transition-all duration-300" style={{ width: `${((currentQuestion + 1) / questions.length) * 100}%` }} />
                </div>
            </div>
            {/* Question Card */}
            <div className="card p-8 mb-6 bg-gradient-to-br from-white to-blue-50 dark:from-gray-800 dark:to-blue-900/20">
                <div className="text-center">
                    <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300 mb-4">
                        {current.type === 'meaning' ? 'Chọn nghĩa đúng' : current.type === 'word' ? 'Chọn từ đúng' : 'Viết từ vựng'}
                    </span>
                    <div className="flex items-center justify-center gap-3 mb-2">
                        <h3 className="text-3xl font-bold text-gray-800 dark:text-white">
                            {current.type === 'meaning' ? current.word.word : current.word.meaning}
                        </h3>
                        {current.type === 'meaning' && (
                            <button onClick={() => handleSpeak(current.word.word)} className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
                                <FaVolumeUp size={24} />
                            </button>
                        )}
                        {current.type === 'word' && (
                            <button onClick={() => handleSpeak(current.word.meaning)} className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
                                <FaVolumeUp size={24} />
                            </button>
                        )}
                    </div>
                    {/* Difficulty badge */}
                    {current.word.difficulty && (
                        <span className={`${getDifficultyColor(current.word.difficulty)} text-white text-xs px-2 py-1 rounded`}>Cấp {current.word.difficulty}</span>
                    )}
                </div>
                {/* Answer area */}
                <div className="mt-6">
                    {current.type === 'writing' ? (
                        <input
                            type="text"
                            value={inputAnswer}
                            onChange={(e) => setInputAnswer(e.target.value)}
                            disabled={isAnswered}
                            className="input-field w-full"
                            placeholder="Nhập đáp án..."
                        />
                    ) : (
                        <div className="grid md:grid-cols-2 gap-4">
                            {current.options?.map((opt) => (
                                <button
                                    key={opt}
                                    onClick={() => handleAnswer(opt)}
                                    disabled={isAnswered}
                                    className={`p-3 rounded-lg border transition-colors ${isAnswered
                                        ? opt === current.correctAnswer
                                            ? 'bg-green-100 border-green-500 text-green-800'
                                            : opt === selectedAnswer
                                                ? 'bg-red-100 border-red-500 text-red-800'
                                                : 'bg-gray-100 border-gray-300 text-gray-800'
                                        : 'bg-white hover:bg-gray-50 border-gray-300 text-gray-800'
                                        }`}
                                >
                                    {opt}
                                </button>
                            ))}
                        </div>
                    )}
                    {/* Submit / Next button */}
                    <div className="flex justify-end mt-4 gap-2">
                        {current.type === 'writing' && !isAnswered && (
                            <button
                                onClick={() => handleAnswer(inputAnswer)}
                                disabled={!inputAnswer.trim()}
                                className="btn-primary"
                            >
                                Kiểm tra
                            </button>
                        )}
                        {isAnswered && (
                            <button onClick={handleNext} className="btn-primary">
                                {currentQuestion + 1 === questions.length ? 'Hoàn thành' : 'Tiếp theo'}
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Quiz;
