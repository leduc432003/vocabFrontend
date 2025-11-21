import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { FaVolumeUp } from 'react-icons/fa';
import './LearningMode.css';

interface QuizQuestion {
    vocabularyId: number;
    word: string;
    phonetic?: string;
    type: 'multiple_choice' | 'typing';
    options?: string[];
    correctAnswer: string;
}

interface QuizResult {
    correct: boolean;
    correctAnswer: string;
    learningStatus: string;
    message: string;
}

interface LearningStats {
    notStarted: number;
    learning: number;
    mastered: number;
    total: number;
}

interface LearningModeProps {
    collectionId: number;
    collectionName: string;
    onClose: () => void;
}

const LearningMode: React.FC<LearningModeProps> = ({ collectionId, collectionName, onClose }) => {
    // Session Setup State
    const [isSetup, setIsSetup] = useState(true);
    const [sessionLimit, setSessionLimit] = useState(10);
    const [wordsLearnedInSession, setWordsLearnedInSession] = useState(0);

    // Learning State
    const [question, setQuestion] = useState<QuizQuestion | null>(null);
    const [userAnswer, setUserAnswer] = useState('');
    const [selectedOption, setSelectedOption] = useState('');
    const [result, setResult] = useState<QuizResult | null>(null);
    const [stats, setStats] = useState<LearningStats | null>(null);
    const [loading, setLoading] = useState(false);
    const [showResult, setShowResult] = useState(false);

    useEffect(() => {
        loadStats();
    }, [collectionId]);

    const loadStats = async () => {
        try {
            const token = localStorage.getItem('token');
            const response = await axios.get(
                `http://localhost:8080/api/learning/stats/${collectionId}`,
                {
                    headers: { Authorization: `Bearer ${token}` }
                }
            );
            setStats(response.data);
        } catch (error) {
            console.error('Error loading stats:', error);
        }
    };

    const startSession = () => {
        setIsSetup(false);
        setWordsLearnedInSession(0);
        loadNextQuestion();
    };

    const loadNextQuestion = async () => {
        // Check session limit
        if (wordsLearnedInSession >= sessionLimit) {
            setQuestion(null); // Trigger completion screen
            return;
        }

        try {
            setLoading(true);
            setShowResult(false);
            setUserAnswer('');
            setSelectedOption('');
            setResult(null);

            const token = localStorage.getItem('token');
            const response = await axios.get(
                `http://localhost:8080/api/learning/next/${collectionId}`,
                {
                    headers: { Authorization: `Bearer ${token}` }
                }
            );

            if (response.status === 204) {
                // No more questions
                setQuestion(null);
            } else {
                setQuestion(response.data);
                // Auto-play pronunciation for typing questions (optional)
                // if (response.data.type === 'typing') speakWord(response.data.correctAnswer);
            }
        } catch (error) {
            console.error('Error loading question:', error);
        } finally {
            setLoading(false);
        }
    };

    const submitAnswer = async () => {
        if (!question) return;

        const answer = question.type === 'multiple_choice' ? selectedOption : userAnswer;

        if (!answer.trim()) {
            alert('Please provide an answer');
            return;
        }

        try {
            setLoading(true);
            const token = localStorage.getItem('token');

            const testType = question.type === 'multiple_choice' ? 'first' : 'second';

            const response = await axios.post(
                'http://localhost:8080/api/learning/submit',
                {
                    vocabularyId: question.vocabularyId,
                    collectionId: collectionId,
                    answer: answer,
                    testType: testType
                },
                {
                    headers: { Authorization: `Bearer ${token}` }
                }
            );

            const resultData = response.data;
            setResult(resultData);
            setShowResult(true);
            loadStats(); // Refresh stats

            // If mastered, increment session counter
            if (resultData.learningStatus === 'MASTERED' && resultData.correct) {
                setWordsLearnedInSession(prev => prev + 1);
            }

            // Play sound effect (optional)

        } catch (error) {
            console.error('Error submitting answer:', error);
            alert('Error submitting answer');
        } finally {
            setLoading(false);
        }
    };

    const handleNext = () => {
        loadNextQuestion();
    };

    const speakWord = (text: string) => {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'en-US';
        window.speechSynthesis.speak(utterance);
    };

    const getProgressPercentage = () => {
        if (!stats || stats.total === 0) return 0;
        return Math.round((stats.mastered / stats.total) * 100);
    };

    // Setup Screen
    if (isSetup) {
        return (
            <div className="learning-mode">
                <div className="setup-screen">
                    <h2>🎯 Thiết Lập Buổi Học</h2>
                    <p>Bạn muốn học bao nhiêu từ trong buổi này?</p>

                    <div className="limit-selector">
                        {[5, 10, 15, 20].map(num => (
                            <button
                                key={num}
                                className={`limit-btn ${sessionLimit === num ? 'selected' : ''}`}
                                onClick={() => setSessionLimit(num)}
                            >
                                {num} từ
                            </button>
                        ))}
                    </div>

                    <div className="custom-limit">
                        <label>Hoặc nhập số lượng:</label>
                        <input
                            type="number"
                            min="1"
                            max="100"
                            value={sessionLimit}
                            onChange={(e) => setSessionLimit(parseInt(e.target.value) || 10)}
                        />
                    </div>

                    <button onClick={startSession} className="btn-primary start-btn">
                        Bắt Đầu Học 🚀
                    </button>

                    <button onClick={onClose} className="btn-close-setup">
                        Hủy
                    </button>
                </div>
            </div>
        );
    }

    if (loading && !question) {
        return (
            <div className="learning-mode">
                <div className="loading">Loading...</div>
            </div>
        );
    }

    if (!question && !loading) {
        return (
            <div className="learning-mode">
                <div className="completion-screen">
                    <h2>🎉 Hoàn Thành Buổi Học!</h2>
                    <p>Bạn đã học xong {wordsLearnedInSession} từ trong phiên này.</p>
                    {stats && (
                        <div className="final-stats">
                            <div className="stat-item">
                                <span className="stat-label">Mastered:</span>
                                <span className="stat-value">{stats.mastered}</span>
                            </div>
                            <div className="stat-item">
                                <span className="stat-label">Learning:</span>
                                <span className="stat-value">{stats.learning}</span>
                            </div>
                            <div className="stat-item">
                                <span className="stat-label">Total:</span>
                                <span className="stat-value">{stats.total}</span>
                            </div>
                        </div>
                    )}
                    <div className="action-buttons">
                        <button onClick={() => setIsSetup(true)} className="btn-secondary">
                            Học Tiếp 🔄
                        </button>
                        <button onClick={onClose} className="btn-primary">
                            Về Dashboard 🏠
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="learning-mode">
            <div className="learning-header">
                <div className="header-info">
                    <h2>{collectionName}</h2>
                    <span className="session-progress">Session: {wordsLearnedInSession}/{sessionLimit}</span>
                </div>
                <button onClick={onClose} className="btn-close">×</button>
            </div>

            {stats && (
                <div className="progress-bar-container">
                    <div className="progress-bar">
                        <div
                            className="progress-fill"
                            style={{ width: `${getProgressPercentage()}%` }}
                        />
                    </div>
                </div>
            )}

            {question && !showResult && (
                <div className="question-container">
                    <div className="question-type-badge">
                        {question.type === 'multiple_choice' ? '📝 Chọn Nghĩa Đúng' : '⌨️ Nhập Từ Tiếng Anh'}
                    </div>

                    <div className="question-word-section">
                        <h3 className="main-word">{question.word}</h3>

                        {/* Show pronunciation for Multiple Choice (English word shown) */}
                        {question.type === 'multiple_choice' && (
                            <div className="pronunciation">
                                {question.phonetic && <span className="phonetic">{question.phonetic}</span>}
                                <button
                                    className="btn-speak"
                                    onClick={() => speakWord(question.word)}
                                    title="Listen"
                                >
                                    <FaVolumeUp />
                                </button>
                            </div>
                        )}

                        {/* For Typing, we show meaning, so we might want to speak the answer AFTER result */}
                    </div>

                    {question.type === 'multiple_choice' ? (
                        <div className="options-container">
                            {question.options?.map((option, index) => (
                                <button
                                    key={index}
                                    className={`option-btn ${selectedOption === option ? 'selected' : ''}`}
                                    onClick={() => setSelectedOption(option)}
                                >
                                    {option}
                                </button>
                            ))}
                        </div>
                    ) : (
                        <div className="typing-container">
                            <input
                                type="text"
                                value={userAnswer}
                                onChange={(e) => setUserAnswer(e.target.value)}
                                onKeyPress={(e) => e.key === 'Enter' && submitAnswer()}
                                placeholder="Nhập từ tiếng Anh..."
                                className="typing-input"
                                autoFocus
                            />
                        </div>
                    )}

                    <button
                        onClick={submitAnswer}
                        disabled={loading || (question.type === 'multiple_choice' ? !selectedOption : !userAnswer)}
                        className="btn-submit"
                    >
                        {loading ? 'Checking...' : 'Kiểm Tra'}
                    </button>
                </div>
            )}

            {showResult && result && (
                <div className={`result-container ${result.correct ? 'correct' : 'incorrect'}`}>
                    <div className="result-icon">
                        {result.correct ? '✅' : '❌'}
                    </div>
                    <h3>{result.message}</h3>

                    <div className="word-review">
                        <p className="correct-word">
                            {question?.type === 'typing' ? result.correctAnswer : question?.word}
                        </p>
                        <div className="pronunciation-review">
                            {question?.phonetic && <span className="phonetic">{question.phonetic}</span>}
                            <button
                                className="btn-speak-small"
                                onClick={() => speakWord(question?.type === 'typing' ? result.correctAnswer : question!.word)}
                            >
                                <FaVolumeUp />
                            </button>
                        </div>
                    </div>

                    {!result.correct && question?.type === 'typing' && (
                        <div className="correct-answer-box">
                            <p>Đáp án đúng: <strong>{result.correctAnswer}</strong></p>
                        </div>
                    )}

                    <div className="status-badge">
                        Status: {result.learningStatus.replace('_', ' ')}
                    </div>
                    <button onClick={handleNext} className="btn-next">
                        Tiếp Tục →
                    </button>
                </div>
            )}
        </div>
    );
};

export default LearningMode;
