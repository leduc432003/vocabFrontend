import React, { useState } from 'react';
import { FaVolumeUp, FaChevronLeft, FaChevronRight, FaTimes, FaMinus, FaCheck } from 'react-icons/fa';
import type { Vocabulary } from '../services/api';
import { vocabularyApi } from '../services/api';

interface FlashcardProps {
    words: Vocabulary[];
    onComplete: () => void;
}

const Flashcard: React.FC<FlashcardProps> = ({ words, onComplete }) => {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isFlipped, setIsFlipped] = useState(false);

    if (words.length === 0) {
        return (
            <div className="text-center py-12">
                <p className="text-xl text-gray-600 dark:text-gray-400">
                    Không có từ vựng nào để học. Vui lòng thêm từ vựng mới!
                </p>
            </div>
        );
    }

    const currentWord = words[currentIndex];

    const handleFlip = () => {
        setIsFlipped(!isFlipped);
    };

    const handleNext = () => {
        setIsFlipped(false);
        if (currentIndex < words.length - 1) {
            setCurrentIndex(currentIndex + 1);
        } else {
            onComplete();
        }
    };

    const handlePrev = () => {
        setIsFlipped(false);
        if (currentIndex > 0) {
            setCurrentIndex(currentIndex - 1);
        }
    };

    const handleSpeak = () => {
        const utterance = new SpeechSynthesisUtterance(currentWord.word);
        utterance.lang = 'en-US';
        speechSynthesis.speak(utterance);
    };

    const handleDifficulty = async (difficulty: 'hard' | 'medium' | 'easy') => {
        try {
            if (difficulty === 'easy' && currentWord.id) {
                await vocabularyApi.markAsLearned(currentWord.id, true);
            }
            handleNext();
        } catch (error) {
            console.error('Error marking word:', error);
            handleNext();
        }
    };

    const getDifficultyColor = (diff: number) => {
        if (diff <= 2) return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300';
        if (diff <= 3) return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300';
        return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300';
    };

    return (
        <div className="max-w-3xl mx-auto">
            {/* Progress */}
            <div className="mb-6 flex items-center justify-between">
                <div className="text-lg font-semibold text-gray-700 dark:text-gray-300">
                    Thẻ {currentIndex + 1} / {words.length}
                </div>
                <div className="w-64 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                    <div
                        className="h-full bg-gradient-to-r from-blue-500 to-indigo-600 transition-all duration-300"
                        style={{ width: `${((currentIndex + 1) / words.length) * 100}%` }}
                    />
                </div>
            </div>

            {/* Flashcard */}
            <div className="perspective-1000 mb-8">
                <div
                    className={`relative w-full h-96 cursor-pointer transition-transform duration-500 transform-style-3d ${isFlipped ? 'rotate-y-180' : ''
                        }`}
                    onClick={handleFlip}
                    style={{ transformStyle: 'preserve-3d' }}
                >
                    {/* Front */}
                    <div
                        className={`absolute w-full h-full backface-hidden ${isFlipped ? 'invisible' : 'visible'
                            }`}
                    >
                        <div className="card h-full flex flex-col items-center justify-center p-8 bg-gradient-to-br from-white to-blue-50 dark:from-gray-800 dark:to-blue-900/20">
                            <div className="mb-4">
                                <span className={`px-4 py-2 rounded-full text-sm font-semibold ${getDifficultyColor(currentWord.difficulty || 1)}`}>
                                    {currentWord.wordType || 'word'}
                                </span>
                            </div>
                            <h1 className="text-5xl font-bold text-gray-800 dark:text-white mb-4">
                                {currentWord.word}
                            </h1>
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    handleSpeak();
                                }}
                                className="mb-4 p-4 rounded-full bg-blue-500 hover:bg-blue-600 text-white shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-110"
                            >
                                <FaVolumeUp className="text-2xl" />
                            </button>
                            {currentWord.phonetic && (
                                <p className="text-xl text-gray-600 dark:text-gray-400 mb-6">
                                    {currentWord.phonetic}
                                </p>
                            )}
                            <p className="text-gray-500 dark:text-gray-400 text-sm">
                                Nhấn để xem nghĩa →
                            </p>
                        </div>
                    </div>

                    {/* Back */}
                    <div
                        className={`absolute w-full h-full backface-hidden ${isFlipped ? 'visible' : 'invisible'
                            }`}
                        style={{ transform: 'rotateY(180deg)' }}
                    >
                        <div className="card h-full flex flex-col items-center justify-center p-8 bg-gradient-to-br from-white to-purple-50 dark:from-gray-800 dark:to-purple-900/20">
                            <h2 className="text-4xl font-bold text-gray-800 dark:text-white mb-6">
                                {currentWord.meaning}
                            </h2>
                            {currentWord.example && (
                                <div className="mb-6 p-4 bg-gray-100 dark:bg-gray-700/50 rounded-xl">
                                    <p className="text-sm font-semibold text-gray-600 dark:text-gray-400 mb-2">
                                        Ví dụ:
                                    </p>
                                    <p className="text-gray-700 dark:text-gray-300 italic">
                                        "{currentWord.example}"
                                    </p>
                                </div>
                            )}
                            {(currentWord.synonym || currentWord.antonym) && (
                                <div className="space-y-2 text-sm">
                                    {currentWord.synonym && (
                                        <p className="text-gray-600 dark:text-gray-400">
                                            <span className="font-semibold">Từ đồng nghĩa:</span> {currentWord.synonym}
                                        </p>
                                    )}
                                    {currentWord.antonym && (
                                        <p className="text-gray-600 dark:text-gray-400">
                                            <span className="font-semibold">Từ trái nghĩa:</span> {currentWord.antonym}
                                        </p>
                                    )}
                                </div>
                            )}
                            <p className="text-gray-500 dark:text-gray-400 text-sm mt-6">
                                Nhấn để xem từ →
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Controls */}
            <div className="flex items-center justify-between gap-4">
                <button
                    onClick={handlePrev}
                    disabled={currentIndex === 0}
                    className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                    <FaChevronLeft /> Trước
                </button>

                <div className="flex gap-3">
                    <button
                        onClick={() => handleDifficulty('hard')}
                        className="p-4 rounded-xl bg-red-500 hover:bg-red-600 text-white shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-110"
                        title="Khó"
                    >
                        <FaTimes className="text-xl" />
                    </button>
                    <button
                        onClick={() => handleDifficulty('medium')}
                        className="p-4 rounded-xl bg-yellow-500 hover:bg-yellow-600 text-white shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-110"
                        title="Trung bình"
                    >
                        <FaMinus className="text-xl" />
                    </button>
                    <button
                        onClick={() => handleDifficulty('easy')}
                        className="p-4 rounded-xl bg-green-500 hover:bg-green-600 text-white shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-110"
                        title="Dễ"
                    >
                        <FaCheck className="text-xl" />
                    </button>
                </div>

                <button
                    onClick={handleNext}
                    className="btn-primary flex items-center gap-2"
                >
                    Tiếp <FaChevronRight />
                </button>
            </div>
        </div>
    );
};

export default Flashcard;
