import React, { useState, useEffect } from 'react';
import { FaSearch, FaCopy, FaGlobe, FaSpinner } from 'react-icons/fa';
import { FiEye, FiX } from 'react-icons/fi';
import { collectionApi } from '../services/api';
import type { Collection, Vocabulary } from '../services/api';

const PublicCollections: React.FC = () => {
    const [keyword, setKeyword] = useState('');
    const [collections, setCollections] = useState<Collection[]>([]);
    const [loading, setLoading] = useState(false);
    const [copyingId, setCopyingId] = useState<number | null>(null);
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

    // View details state
    const [viewingCollection, setViewingCollection] = useState<Collection | null>(null);
    const [viewVocabs, setViewVocabs] = useState<Vocabulary[]>([]);
    const [loadingVocabs, setLoadingVocabs] = useState(false);

    useEffect(() => {
        searchCollections();
    }, []);

    const searchCollections = async () => {
        setLoading(true);
        try {
            const response = await collectionApi.searchPublic(keyword);
            setCollections(response.data.content);
        } catch (error) {
            console.error('Error searching collections:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        searchCollections();
    };

    const handleCopy = async (id: number) => {
        if (!id) return;
        setCopyingId(id);
        setMessage(null);
        try {
            await collectionApi.copy(id);
            setMessage({ type: 'success', text: 'Đã sao chép bộ sưu tập thành công!' });
            // Clear message after 3 seconds
            setTimeout(() => setMessage(null), 3000);
        } catch (error) {
            console.error('Error copying collection:', error);
            setMessage({ type: 'error', text: 'Lỗi khi sao chép bộ sưu tập.' });
        } finally {
            setCopyingId(null);
        }
    };

    const handleView = async (collection: Collection) => {
        if (!collection.id) return;
        setViewingCollection(collection);
        setLoadingVocabs(true);
        try {
            const res = await collectionApi.getVocabularies(collection.id);
            setViewVocabs(res.data);
        } catch (error) {
            console.error('Error fetching vocabularies:', error);
            setViewVocabs([]);
        } finally {
            setLoadingVocabs(false);
        }
    };

    const closeViewModal = () => {
        setViewingCollection(null);
        setViewVocabs([]);
    };

    return (
        <div className="container mx-auto px-4 py-8 animate-fade-in">
            <div className="text-center mb-8">
                <h1 className="text-3xl font-bold text-gray-800 dark:text-white mb-2 flex items-center justify-center gap-3">
                    <FaGlobe className="text-blue-500" />
                    Thư viện Cộng đồng
                </h1>
                <p className="text-gray-600 dark:text-gray-400">
                    Khám phá và sao chép các bộ từ vựng từ cộng đồng người học
                </p>
            </div>

            {/* Search Bar */}
            <div className="max-w-2xl mx-auto mb-10">
                <form onSubmit={handleSearch} className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <FaSearch className="text-gray-400" />
                    </div>
                    <input
                        type="text"
                        value={keyword}
                        onChange={(e) => setKeyword(e.target.value)}
                        className="input-field pl-12 w-full py-4 rounded-full shadow-lg border-2 border-transparent focus:border-blue-500 transition-all"
                        placeholder="Tìm kiếm bộ từ vựng (ví dụ: TOEIC, IELTS, Basic...)"
                    />
                    <button
                        type="submit"
                        className="absolute right-2 top-2 bottom-2 bg-blue-600 hover:bg-blue-700 text-white px-6 rounded-full transition-colors font-medium"
                    >
                        Tìm kiếm
                    </button>
                </form>
            </div>

            {/* Message Alert */}
            {message && (
                <div className={`max-w-2xl mx-auto mb-6 p-4 rounded-lg text-center ${message.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                    } animate-fade-in`}>
                    {message.text}
                </div>
            )}

            {/* Results Grid */}
            {loading ? (
                <div className="flex justify-center py-12">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {collections.length > 0 ? (
                        collections.map((col) => (
                            <div key={col.id} className="bg-white dark:bg-gray-800 rounded-xl shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden border border-gray-100 dark:border-gray-700 flex flex-col">
                                <div className="p-6 flex-grow">
                                    <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2 line-clamp-1">
                                        {col.name}
                                    </h3>
                                    <p className="text-gray-600 dark:text-gray-400 text-sm mb-4 line-clamp-2 h-10">
                                        {col.description || 'Không có mô tả'}
                                    </p>
                                    <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-500">
                                        <span className="bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 px-2 py-1 rounded-md">
                                            Public
                                        </span>
                                    </div>
                                </div>
                                <div className="bg-gray-50 dark:bg-gray-700/30 p-4 border-t border-gray-100 dark:border-gray-700 flex gap-2">
                                    <button
                                        onClick={() => handleView(col)}
                                        className="flex-1 flex items-center justify-center gap-2 py-2 rounded-lg font-medium bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all"
                                    >
                                        <FiEye /> Xem chi tiết
                                    </button>
                                    <button
                                        onClick={() => col.id && handleCopy(col.id)}
                                        disabled={copyingId === col.id}
                                        className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg font-medium transition-all ${copyingId === col.id
                                            ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                                            : 'bg-blue-600 text-white hover:bg-blue-700'
                                            }`}
                                    >
                                        {copyingId === col.id ? (
                                            <FaSpinner className="animate-spin" />
                                        ) : (
                                            <>
                                                <FaCopy /> Sao chép
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="col-span-full text-center py-12 text-gray-500 dark:text-gray-400">
                            <p className="text-lg">Không tìm thấy bộ sưu tập nào.</p>
                            <p className="text-sm mt-2">Hãy thử tìm kiếm với từ khóa khác.</p>
                        </div>
                    )}
                </div>
            )}

            {/* View Details Modal */}
            {viewingCollection && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 animate-fade-in">
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col">
                        <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center bg-gray-50 dark:bg-gray-800">
                            <div>
                                <h2 className="text-2xl font-bold text-gray-800 dark:text-white">{viewingCollection.name}</h2>
                                {viewingCollection.description && (
                                    <p className="text-gray-600 dark:text-gray-400 text-sm mt-1">{viewingCollection.description}</p>
                                )}
                            </div>
                            <button onClick={closeViewModal} className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
                                <FiX size={24} />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-6">
                            {loadingVocabs ? (
                                <div className="flex justify-center py-12">
                                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
                                </div>
                            ) : viewVocabs.length > 0 ? (
                                <div className="grid gap-4">
                                    {viewVocabs.map((vocab) => (
                                        <div key={vocab.id} className="p-4 border border-gray-200 dark:border-gray-700 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                                            <div className="flex justify-between items-start">
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <h3 className="text-lg font-bold text-gray-800 dark:text-white">{vocab.word}</h3>
                                                        {vocab.phonetic && <span className="text-sm text-gray-500 italic">{vocab.phonetic}</span>}
                                                        {vocab.wordType && <span className="text-xs bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded text-gray-600 dark:text-gray-300">{vocab.wordType}</span>}
                                                    </div>
                                                    <p className="text-gray-700 dark:text-gray-300 mt-1">{vocab.meaning}</p>
                                                    {vocab.example && <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 italic">"{vocab.example}"</p>}
                                                </div>
                                                {vocab.difficulty && (
                                                    <span className={`text-xs px-2 py-1 rounded text-white ${vocab.difficulty <= 2 ? 'bg-green-500' :
                                                            vocab.difficulty <= 4 ? 'bg-yellow-500' : 'bg-red-500'
                                                        }`}>
                                                        Cấp {vocab.difficulty}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-12 text-gray-500 dark:text-gray-400">
                                    <p>Bộ sưu tập này chưa có từ vựng nào.</p>
                                </div>
                            )}
                        </div>

                        <div className="p-6 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 flex justify-end gap-3">
                            <button onClick={closeViewModal} className="btn-secondary">
                                Đóng
                            </button>
                            <button
                                onClick={() => {
                                    if (viewingCollection.id) {
                                        handleCopy(viewingCollection.id);
                                        closeViewModal();
                                    }
                                }}
                                className="btn-primary flex items-center gap-2"
                            >
                                <FaCopy /> Sao chép về máy
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PublicCollections;
