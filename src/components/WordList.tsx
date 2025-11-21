import React, { useState, useEffect, useCallback } from 'react';
import { FaVolumeUp, FaCheckCircle, FaCircle, FaSearch, FaChevronLeft, FaChevronRight } from 'react-icons/fa';
import type { Vocabulary, Collection } from '../services/api';
import { vocabularyApi, collectionApi } from '../services/api';

interface WordListProps {
    onWordUpdate: () => void;
    initialFilter?: 'all' | 'learned' | 'unlearned';
}

const WordList: React.FC<WordListProps> = ({ onWordUpdate, initialFilter = 'all' }) => {
    const [words, setWords] = useState<Vocabulary[]>([]);
    const [page, setPage] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [totalElements, setTotalElements] = useState(0);
    const [loading, setLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [filter, setFilter] = useState<'all' | 'learned' | 'unlearned'>(initialFilter);
    const [collections, setCollections] = useState<Collection[]>([]);
    const [selectedCollection, setSelectedCollection] = useState<Collection | null>(null);

    // Load collections once
    useEffect(() => {
        const load = async () => {
            try {
                const res = await collectionApi.getAll();
                setCollections(res.data);
            } catch (e) {
                console.error('Failed to load collections', e);
            }
        };
        load();
    }, []);

    // Update filter when initialFilter changes
    useEffect(() => {
        setFilter(initialFilter);
        setPage(0);
    }, [initialFilter]);

    const fetchWords = useCallback(async () => {
        try {
            setLoading(true);
            const response = await vocabularyApi.getPage(
                page,
                10,
                filter,
                searchTerm,
                selectedCollection?.id
            );
            setWords(response.data.content);
            setTotalPages(response.data.totalPages);
            setTotalElements(response.data.totalElements);
        } catch (error) {
            console.error('Error fetching words:', error);
        } finally {
            setLoading(false);
        }
    }, [page, filter, searchTerm, selectedCollection]);

    // Debounce fetch on search / filter changes
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            fetchWords();
        }, 300);
        return () => clearTimeout(timeoutId);
    }, [fetchWords]);

    const handleSpeak = (word: string) => {
        const utterance = new SpeechSynthesisUtterance(word);
        utterance.lang = 'en-US';
        speechSynthesis.speak(utterance);
    };

    const handleToggleLearned = async (id: number, currentStatus: boolean) => {
        try {
            await vocabularyApi.markAsLearned(id, !currentStatus);
            fetchWords(); // refresh current page
            onWordUpdate(); // update global stats
        } catch (error) {
            console.error('Error updating word:', error);
        }
    };

    const getDifficultyColor = (diff: number) => {
        if (diff <= 2) return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300';
        if (diff <= 3) return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300';
        return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300';
    };

    const handlePageChange = (newPage: number) => {
        if (newPage >= 0 && newPage < totalPages) {
            setPage(newPage);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };

    return (
        <div className="max-w-6xl mx-auto">
            {/* Search, Filter, Collection */}
            <div className="mb-6 flex flex-col md:flex-row gap-4">
                <div className="flex-1 relative">
                    <FaSearch className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Tìm kiếm từ vựng..."
                        value={searchTerm}
                        onChange={e => {
                            setSearchTerm(e.target.value);
                            setPage(0);
                        }}
                        className="input-field pl-12"
                    />
                </div>
                <div className="flex gap-2 overflow-x-auto pb-2 md:pb-0">
                    <button
                        onClick={() => { setFilter('all'); setPage(0); }}
                        className={`px-6 py-3 rounded-xl font-semibold transition-all duration-200 whitespace-nowrap ${filter === 'all'
                            ? 'bg-blue-500 text-white shadow-lg'
                            : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600'}
                        `}
                    >
                        Tất cả
                    </button>
                    <button
                        onClick={() => { setFilter('learned'); setPage(0); }}
                        className={`px-6 py-3 rounded-xl font-semibold transition-all duration-200 whitespace-nowrap ${filter === 'learned'
                            ? 'bg-green-500 text-white shadow-lg'
                            : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600'}
                        `}
                    >
                        Đã học
                    </button>
                    <button
                        onClick={() => { setFilter('unlearned'); setPage(0); }}
                        className={`px-6 py-3 rounded-xl font-semibold transition-all duration-200 whitespace-nowrap ${filter === 'unlearned'
                            ? 'bg-orange-500 text-white shadow-lg'
                            : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600'}
                        `}
                    >
                        Chưa học
                    </button>
                    {/* Collection dropdown */}
                    <select
                        value={selectedCollection?.id || ''}
                        onChange={e => {
                            const colId = Number(e.target.value);
                            const col = collections.find(c => c.id === colId) || null;
                            setSelectedCollection(col);
                            setPage(0);
                        }}
                        className="input-field"
                    >
                        <option value="">Tất cả Thư mục</option>
                        {collections.map(col => (
                            <option key={col.id} value={col.id}>{col.name}</option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Word Count */}
            <div className="mb-4 text-gray-600 dark:text-gray-400 flex justify-between items-center">
                <span>Tìm thấy {totalElements} từ vựng</span>
                <span className="text-sm">Trang {page + 1} / {totalPages || 1}</span>
            </div>

            {/* Word List */}
            <div className="space-y-4">
                {loading ? (
                    <div className="text-center py-12">
                        <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4" />
                        <p className="text-gray-600 dark:text-gray-400">Đang tải...</p>
                    </div>
                ) : words.length === 0 ? (
                    <div className="text-center py-12">
                        <p className="text-xl text-gray-600 dark:text-gray-400">Không tìm thấy từ vựng nào</p>
                    </div>
                ) : (
                    words.map(word => (
                        <div key={word.id} className="card p-6 hover:shadow-xl transition-all duration-300 transform hover:scale-[1.02]">
                            <div className="flex flex-col md:flex-row md:items-start gap-4">
                                <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-2">
                                        <h3 className="text-2xl font-bold text-gray-800 dark:text-white">{word.word}</h3>
                                        {word.collections && word.collections.length > 0 && (
                                            <div className="flex gap-1 flex-wrap">
                                                {word.collections.map(col => (
                                                    <span key={col.id} className="px-2 py-1 text-xs bg-indigo-100 dark:bg-indigo-900 text-indigo-800 dark:text-indigo-200 rounded">
                                                        {col.name}
                                                    </span>
                                                ))}
                                            </div>
                                        )}
                                        <span className={`${getDifficultyColor(word.difficulty || 1)} text-white text-xs px-2 py-1 rounded`}>Cấp {word.difficulty}</span>
                                    </div>
                                    <div className="space-y-2">
                                        <p className="text-gray-700 dark:text-gray-300"><span className="font-semibold">Nghĩa:</span> {word.meaning}</p>
                                        {word.wordType && (
                                            <p className="text-gray-600 dark:text-gray-400 text-sm"><span className="font-semibold">Loại từ:</span> {word.wordType}</p>
                                        )}
                                        {word.example && (
                                            <p className="text-gray-600 dark:text-gray-400 text-sm italic"><span className="font-semibold not-italic">Ví dụ:</span> {word.example}</p>
                                        )}
                                        {word.synonym && (
                                            <p className="text-gray-600 dark:text-gray-400 text-sm"><span className="font-semibold">Từ đồng nghĩa:</span> {word.synonym}</p>
                                        )}
                                        {word.antonym && (
                                            <p className="text-gray-600 dark:text-gray-400 text-sm"><span className="font-semibold">Từ trái nghĩa:</span> {word.antonym}</p>
                                        )}
                                        {word.category && (
                                            <span className="inline-block bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 text-xs px-3 py-1 rounded-full">{word.category}</span>
                                        )}
                                    </div>
                                </div>
                                <div className="flex md:flex-col gap-2">
                                    <button
                                        onClick={() => handleSpeak(word.word)}
                                        className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 hover:bg-blue-200 dark:hover:bg-blue-900/50 transition-colors"
                                    >
                                        <FaVolumeUp />
                                    </button>
                                    <button
                                        onClick={() => word.id && handleToggleLearned(word.id, word.learned || false)}
                                        className={`p-3 rounded-xl transition-all duration-200 transform hover:scale-110 ${word.learned
                                            ? 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400'
                                            : 'bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-500'}
                                        `}
                                        title={word.learned ? 'Đánh dấu chưa học' : 'Đánh dấu đã học'}
                                    >
                                        {word.learned ? <FaCheckCircle className="text-2xl" /> : <FaCircle className="text-2xl" />}
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
                <div className="mt-8 flex justify-center items-center gap-4">
                    <button
                        onClick={() => handlePageChange(page - 1)}
                        disabled={page === 0}
                        className={`p-3 rounded-lg flex items-center gap-2 ${page === 0
                            ? 'bg-gray-100 text-gray-400 cursor-not-allowed dark:bg-gray-800 dark:text-gray-600'
                            : 'bg-white text-gray-700 hover:bg-gray-50 shadow-md dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600'}
                        `}
                    >
                        <FaChevronLeft /> Trước
                    </button>
                    <div className="flex gap-2">
                        {[...Array(totalPages)].map((_, i) => {
                            if (totalPages > 7 && (i < page - 2 || i > page + 2) && i !== 0 && i !== totalPages - 1) {
                                if (i === page - 3 || i === page + 3) return <span key={i} className="px-2">...</span>;
                                return null;
                            }
                            return (
                                <button
                                    key={i}
                                    onClick={() => handlePageChange(i)}
                                    className={`w-10 h-10 rounded-lg font-semibold transition-all ${page === i
                                        ? 'bg-blue-500 text-white shadow-lg'
                                        : 'bg-white text-gray-700 hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'}
                                    `}
                                >
                                    {i + 1}
                                </button>
                            );
                        })}
                    </div>
                    <button
                        onClick={() => handlePageChange(page + 1)}
                        disabled={page === totalPages - 1}
                        className={`p-3 rounded-lg flex items-center gap-2 ${page === totalPages - 1
                            ? 'bg-gray-100 text-gray-400 cursor-not-allowed dark:bg-gray-800 dark:text-gray-600'
                            : 'bg-white text-gray-700 hover:bg-gray-50 shadow-md dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600'}
                        `}
                    >
                        Sau <FaChevronRight />
                    </button>
                </div>
            )}
        </div>
    );
};

export default WordList;
