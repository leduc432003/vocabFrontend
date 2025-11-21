import { useState, useEffect } from 'react';
import { vocabularyApi, collectionApi } from '../services/api';
import type { Vocabulary, Collection } from '../services/api';
import { FiPlus, FiEdit2, FiTrash2, FiSave, FiX, FiSearch, FiFolderPlus, FiEye } from 'react-icons/fi';
import { FaVolumeUp, FaGlobe, FaLock, FaGraduationCap } from 'react-icons/fa';
import LearningMode from './LearningMode';

interface VocabManagementProps {
    onVocabChange?: () => void;
}

export default function VocabManagement({ onVocabChange }: VocabManagementProps) {
    // Vocabulary state
    const [vocabularies, setVocabularies] = useState<Vocabulary[]>([]);
    const [filteredVocabs, setFilteredVocabs] = useState<Vocabulary[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingVocab, setEditingVocab] = useState<Vocabulary | null>(null);

    // Collection state
    const [collections, setCollections] = useState<Collection[]>([]);
    const [isCollectionModalOpen, setIsCollectionModalOpen] = useState(false);
    const [collectionForm, setCollectionForm] = useState<{ name: string; description: string }>({ name: '', description: '' });
    const [selectedCollection, setSelectedCollection] = useState<Collection | null>(null);
    const [collectionVocabs, setCollectionVocabs] = useState<Vocabulary[]>([]);
    const [isCollectionViewModalOpen, setIsCollectionViewModalOpen] = useState(false);

    // Bulk Add State
    const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
    const [bulkText, setBulkText] = useState('');
    const [bulkCollectionId, setBulkCollectionId] = useState<number | ''>('');

    // Learning mode state
    const [isLearningMode, setIsLearningMode] = useState(false);
    const [learningCollection, setLearningCollection] = useState<Collection | null>(null);

    // Form state for vocabularies
    const [formData, setFormData] = useState<Vocabulary>({
        word: '',
        meaning: '',
        phonetic: '',
        wordType: '',
        example: '',
        synonym: '',
        antonym: '',
        category: '',
        difficulty: 1,
        collections: [],
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    // ---------------------------------------------------------------------
    // Initial data load
    // ---------------------------------------------------------------------
    useEffect(() => {
        fetchVocabularies();
        fetchCollections();
    }, []);

    // ---------------------------------------------------------------------
    // Search filtering
    // ---------------------------------------------------------------------
    useEffect(() => {
        if (searchTerm.trim() === '') {
            setFilteredVocabs(vocabularies);
        } else {
            const filtered = vocabularies.filter(v =>
                v.word.toLowerCase().includes(searchTerm.toLowerCase()) ||
                v.meaning.toLowerCase().includes(searchTerm.toLowerCase())
            );
            setFilteredVocabs(filtered);
        }
    }, [searchTerm, vocabularies]);

    // ---------------------------------------------------------------------
    // API helpers
    // ---------------------------------------------------------------------
    const fetchVocabularies = async () => {
        try {
            setLoading(true);
            const response = await vocabularyApi.getAll();
            setVocabularies(response.data);
            setFilteredVocabs(response.data);
        } catch (err) {
            setError('Không thể tải danh sách từ vựng');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const fetchCollections = async () => {
        try {
            const res = await collectionApi.getAll();
            setCollections(res.data);
        } catch (e) {
            console.error('Failed to load collections', e);
        }
    };

    const fetchCollectionVocabs = async (id: number) => {
        try {
            const res = await vocabularyApi.getByCollectionIdWithProgress(id);
            setCollectionVocabs(res.data.data);
            setIsCollectionViewModalOpen(true);
        } catch (e) {
            console.error('Failed to load vocabularies for collection', e);
        }
    };

    // ---------------------------------------------------------------------
    // Collection modal (create)
    // ---------------------------------------------------------------------
    const handleOpenCollectionModal = () => {
        setCollectionForm({ name: '', description: '' });
        setIsCollectionModalOpen(true);
    };

    const handleCloseCollectionModal = () => {
        setIsCollectionModalOpen(false);
    };

    const handleCollectionSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await collectionApi.create(collectionForm);
            await fetchCollections();
            setIsCollectionModalOpen(false);
        } catch (err) {
            console.error('Error creating collection', err);
        }
    };

    // ---------------------------------------------------------------------
    // Vocabulary modal (add / edit)
    // ---------------------------------------------------------------------
    const handleOpenModal = (vocab?: Vocabulary) => {
        if (vocab) {
            setEditingVocab(vocab);
            setFormData(vocab);
        } else {
            setEditingVocab(null);
            setFormData({
                word: '',
                meaning: '',
                phonetic: '',
                wordType: '',
                example: '',
                synonym: '',
                antonym: '',
                category: '',
                difficulty: 1,
                collections: [],
            });
        }
        setIsModalOpen(true);
        setError('');
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setEditingVocab(null);
        setError('');
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        if (name === 'collectionIds') {
            const options = (e.target as HTMLSelectElement).options;
            const selectedCols: Collection[] = [];
            for (let i = 0; i < options.length; i++) {
                if (options[i].selected) {
                    const colId = Number(options[i].value);
                    const col = collections.find(c => c.id === colId);
                    if (col) selectedCols.push(col);
                }
            }
            setFormData(prev => ({ ...prev, collections: selectedCols }));
        } else {
            setFormData(prev => ({
                ...prev,
                [name]: name === 'difficulty' ? parseInt(value) : value,
            }));
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            if (editingVocab && editingVocab.id) {
                await vocabularyApi.update(editingVocab.id, formData);
            } else {
                await vocabularyApi.create(formData);
            }
            await fetchVocabularies();
            onVocabChange?.();
            handleCloseModal();
        } catch (err: any) {
            setError(err.response?.data?.message || 'Có lỗi xảy ra khi lưu từ vựng');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    // ---------------------------------------------------------------------
    // Bulk Add Logic
    // ---------------------------------------------------------------------
    const handleOpenBulkModal = () => {
        setIsBulkModalOpen(true);
        setBulkText('');
        setBulkCollectionId('');
        setError('');
    };

    const handleCloseBulkModal = () => {
        setIsBulkModalOpen(false);
        setBulkText('');
        setError('');
    };

    const handleBulkSubmit = async () => {
        if (!bulkText.trim()) {
            setError('Please enter vocabulary data');
            return;
        }

        setLoading(true);
        setError('');

        try {
            const lines = bulkText.split('\n');
            const vocabsToCreate: Partial<Vocabulary>[] = [];
            const selectedCollection = bulkCollectionId ? collections.find(c => c.id === Number(bulkCollectionId)) : null;

            for (const line of lines) {
                if (!line.trim()) continue;

                // Try splitting by pipe first (Word | Meaning | Phonetic)
                let parts = line.split('|');
                if (parts.length < 2) {
                    // Try splitting by dash (Word - Meaning)
                    parts = line.split('-');
                }

                if (parts.length >= 2) {
                    const vocab: Partial<Vocabulary> = {
                        word: parts[0].trim(),
                        meaning: parts[1].trim(),
                        phonetic: parts[2] ? parts[2].trim() : '',
                        difficulty: 1,
                        collections: selectedCollection ? [selectedCollection] : []
                    };
                    vocabsToCreate.push(vocab);
                }
            }

            if (vocabsToCreate.length === 0) {
                setError('No valid vocabulary lines found. Format: Word - Meaning');
                setLoading(false);
                return;
            }

            await vocabularyApi.createBatch(vocabsToCreate);
            await fetchVocabularies();
            onVocabChange?.();
            handleCloseBulkModal();
            alert(`Successfully added ${vocabsToCreate.length} vocabularies!`);
        } catch (err: any) {
            console.error('Error adding bulk vocabularies:', err);
            setError('Failed to add vocabularies. Please check format.');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id: number) => {
        if (!window.confirm('Bạn có chắc chắn muốn xóa từ vựng này?')) return;
        try {
            setLoading(true);
            await vocabularyApi.delete(id);
            await fetchVocabularies();
            onVocabChange?.();
        } catch (err) {
            setError('Không thể xóa từ vựng');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleToggleLearned = async (vocab: Vocabulary) => {
        try {
            setLoading(true);
            const updatedVocab = { ...vocab, learned: !vocab.learned };
            await vocabularyApi.update(vocab.id!, updatedVocab);
            await fetchVocabularies();
            onVocabChange?.();
        } catch (err) {
            setError('Không thể cập nhật trạng thái học');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleToggleLearnedInCollection = async (vocab: Vocabulary) => {
        if (!selectedCollection?.id || !vocab.id) return;
        try {
            setLoading(true);
            await vocabularyApi.toggleLearnedInCollection(vocab.id, selectedCollection.id);
            // Refresh collection vocabs
            await fetchCollectionVocabs(selectedCollection.id);
            onVocabChange?.();
        } catch (err) {
            setError('Không thể cập nhật trạng thái học');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    // ---------------------------------------------------------------------
    // Collection view (list vocabularies inside a collection)
    // ---------------------------------------------------------------------
    const handleOpenCollectionView = (col: Collection) => {
        setSelectedCollection(col);
        if (col.id) fetchCollectionVocabs(col.id);
    };

    const handleCloseCollectionViewModal = () => {
        setIsCollectionViewModalOpen(false);
        setSelectedCollection(null);
        setCollectionVocabs([]);
    };

    // ---------------------------------------------------------------------
    // Helper utilities
    // ---------------------------------------------------------------------
    const getDifficultyColor = (difficulty: number) => {
        const colors = ['bg-green-500', 'bg-blue-500', 'bg-yellow-500', 'bg-orange-500', 'bg-red-500'];
        return colors[difficulty - 1] || 'bg-gray-500';
    };

    // ---------------------------------------------------------------------
    // Text-to-speech helper
    // ---------------------------------------------------------------------
    const handleSpeak = (text: string) => {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'en-US';
        window.speechSynthesis.speak(utterance);
    };

    // Calculate learned/unlearned counts
    const learnedCount = vocabularies.filter(v => v.learned).length;
    const unlearnedCount = vocabularies.filter(v => !v.learned).length;

    // ---------------------------------------------------------------------
    // Render
    // ---------------------------------------------------------------------
    return (
        <div className="max-w-7xl mx-auto p-6">
            {/* Header */}
            <div className="mb-8 flex items-center justify-between">
                <div>
                    <h1 className="text-4xl font-bold text-gray-800 dark:text-white mb-2">Quản Lý Từ Vựng</h1>
                    <p className="text-gray-600 dark:text-gray-400">Thêm, sửa, xóa từ vựng trong kho từ của bạn</p>
                    <div className="flex gap-4 mt-2">
                        <span className="text-sm text-green-600 dark:text-green-400 font-medium">✓ Đã học: {learnedCount}</span>
                        <span className="text-sm text-orange-600 dark:text-orange-400 font-medium">○ Chưa học: {unlearnedCount}</span>
                        <span className="text-sm text-gray-600 dark:text-gray-400 font-medium">Tổng: {vocabularies.length}</span>
                    </div>
                </div>
                <div className="flex gap-2">
                    <button onClick={handleOpenCollectionModal} className="btn-primary flex items-center gap-2 whitespace-nowrap">
                        <FiFolderPlus size={20} /> Thêm Thư Mục
                    </button>
                </div>
            </div>

            {/* Existing Collections */}
            {collections.length > 0 && (
                <section className="mb-8">
                    <h2 className="text-2xl font-semibold text-gray-800 dark:text-white mb-4">Thư Mục Hiện Có</h2>
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {collections.map(col => (
                            <div key={col.id} className="card p-4 hover:shadow-lg transition-shadow bg-white dark:bg-gray-800">
                                <div className="flex justify-between items-start mb-2">
                                    <h3 className="text-xl font-bold text-gray-800 dark:text-white">{col.name}</h3>
                                    <button
                                        onClick={async () => {
                                            if (!col.id) return;
                                            try {
                                                await collectionApi.toggleVisibility(col.id);
                                                await fetchCollections();
                                            } catch (e) {
                                                console.error('Failed to toggle visibility', e);
                                            }
                                        }}
                                        className={`p-2 rounded-full transition-colors ${col.isPublic
                                            ? 'bg-blue-100 text-blue-600 hover:bg-blue-200 dark:bg-blue-900/30 dark:text-blue-400'
                                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-400'
                                            }`}
                                        title={col.isPublic ? 'Công khai (Mọi người có thể thấy)' : 'Riêng tư (Chỉ mình bạn thấy)'}
                                    >
                                        {col.isPublic ? <FaGlobe size={16} /> : <FaLock size={16} />}
                                    </button>
                                </div>
                                {col.description && (
                                    <p className="text-gray-600 dark:text-gray-300 mt-1 mb-3">{col.description}</p>
                                )}
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => {
                                            if (!col.id) {
                                                alert('Collection ID is missing!');
                                                return;
                                            }
                                            setLearningCollection(col);
                                            setIsLearningMode(true);
                                        }}
                                        className="flex-1 bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-600 hover:to-indigo-700 text-white px-4 py-2 rounded-lg transition-all flex items-center justify-center gap-2 font-semibold"
                                    >
                                        <FaGraduationCap size={16} /> Học ngay
                                    </button>
                                    <button
                                        onClick={() => handleOpenCollectionView(col)}
                                        className="flex-1 btn-secondary flex items-center justify-center gap-2"
                                    >
                                        <FiEye size={16} /> Xem Từ
                                    </button>
                                    <button
                                        onClick={async () => {
                                            if (!col.id || !window.confirm('Bạn có chắc chắn muốn xóa thư mục này?')) return;
                                            try {
                                                await collectionApi.delete(col.id);
                                                await fetchCollections();
                                            } catch (e) {
                                                console.error('Failed to delete collection', e);
                                            }
                                        }}
                                        className="p-2 btn-secondary text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                                        title="Xóa thư mục"
                                    >
                                        <FiTrash2 size={16} />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            )}

            {/* Search and Add Vocabulary */}
            <div className="flex flex-col md:flex-row gap-4 mb-6">
                <div className="flex-1 relative">
                    <FiSearch className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                    <input
                        type="text"
                        placeholder="Tìm kiếm từ vựng..."
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                        className="input-field pl-12"
                    />
                </div>
                <div className="flex gap-2">
                    <button onClick={() => handleOpenModal()} className="btn-primary flex items-center gap-2 whitespace-nowrap">
                        <FiPlus size={20} /> Thêm Từ Mới
                    </button>
                    <button onClick={handleOpenBulkModal} className="btn-secondary flex items-center gap-2 whitespace-nowrap">
                        <FiPlus size={20} /> Thêm Nhiều Từ
                    </button>
                </div>
            </div>

            {/* Error Message */}
            {error && (
                <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-xl mb-4">
                    {error}
                </div>
            )}

            {/* Vocabulary List */}
            {loading && !isModalOpen && !isBulkModalOpen ? (
                <div className="text-center py-12">
                    <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500" />
                    <p className="mt-4 text-gray-600 dark:text-gray-400">Đang tải...</p>
                </div>
            ) : (
                <div className="grid gap-4">
                    {filteredVocabs.length === 0 ? (
                        <div className="card p-12 text-center">
                            <p className="text-gray-500 dark:text-gray-400 text-lg">
                                {searchTerm ? 'Không tìm thấy từ vựng nào' : 'Chưa có từ vựng nào. Hãy thêm từ mới!'}
                            </p>
                        </div>
                    ) : (
                        filteredVocabs.map(vocab => (
                            <div key={vocab.id} className="card p-6 hover:shadow-2xl transition-all">
                                <div className="flex flex-col md:flex-row md:items-start gap-4">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-3 mb-2">
                                            <h3 className="text-2xl font-bold text-gray-800 dark:text-white">{vocab.word}</h3>
                                            <button
                                                onClick={() => handleSpeak(vocab.word)}
                                                className="text-blue-500 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors"
                                                title="Phát âm"
                                            >
                                                <FaVolumeUp size={20} />
                                            </button>
                                            {vocab.phonetic && (
                                                <span className="text-gray-500 dark:text-gray-400 text-sm italic">{vocab.phonetic}</span>
                                            )}
                                            {vocab.collections && vocab.collections.length > 0 && (
                                                <div className="flex gap-1">
                                                    {vocab.collections.map(col => (
                                                        <span key={col.id} className="ml-2 px-2 py-1 text-xs bg-indigo-100 dark:bg-indigo-900 text-indigo-800 dark:text-indigo-200 rounded">
                                                            {col.name}
                                                        </span>
                                                    ))}
                                                </div>
                                            )}
                                            <span className={`${getDifficultyColor(vocab.difficulty || 1)} text-white text-xs px-2 py-1 rounded`}>Cấp {vocab.difficulty}</span>
                                            {vocab.learned && (
                                                <span className="ml-2 px-2 py-1 text-xs bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 rounded">✓ Đã học</span>
                                            )}
                                        </div>
                                        <div className="space-y-2">
                                            <p className="text-gray-700 dark:text-gray-300"><span className="font-semibold">Nghĩa:</span> {vocab.meaning}</p>
                                            {vocab.wordType && (
                                                <p className="text-gray-600 dark:text-gray-400 text-sm"><span className="font-semibold">Loại từ:</span> {vocab.wordType}</p>
                                            )}
                                            {vocab.example && (
                                                <p className="text-gray-600 dark:text-gray-400 text-sm italic"><span className="font-semibold not-italic">Ví dụ:</span> {vocab.example}</p>
                                            )}
                                            {vocab.synonym && (
                                                <p className="text-gray-600 dark:text-gray-400 text-sm"><span className="font-semibold">Từ đồng nghĩa:</span> {vocab.synonym}</p>
                                            )}
                                            {vocab.antonym && (
                                                <p className="text-gray-600 dark:text-gray-400 text-sm"><span className="font-semibold">Từ trái nghĩa:</span> {vocab.antonym}</p>
                                            )}
                                            {vocab.category && (
                                                <span className="inline-block bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 text-xs px-3 py-1 rounded-full">{vocab.category}</span>
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex md:flex-col gap-2">
                                        <button
                                            onClick={() => handleToggleLearned(vocab)}
                                            className={`flex items-center gap-2 px-4 py-2 ${vocab.learned ? 'bg-orange-500 hover:bg-orange-600' : 'bg-green-500 hover:bg-green-600'} text-white rounded-lg transition-colors`}
                                            title={vocab.learned ? 'Đánh dấu chưa học' : 'Đánh dấu đã học'}
                                        >
                                            {vocab.learned ? '○' : '✓'}
                                            <span className="hidden md:inline">{vocab.learned ? 'Chưa học' : 'Đã học'}</span>
                                        </button>
                                        <button onClick={() => handleOpenModal(vocab)} className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors">
                                            <FiEdit2 size={18} />
                                            <span className="hidden md:inline">Sửa</span>
                                        </button>
                                        <button onClick={() => vocab.id && handleDelete(vocab.id)} className="flex items-center gap-2 px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors">
                                            <FiTrash2 size={18} />
                                            <span className="hidden md:inline">Xóa</span>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            )}

            {/* Vocabulary Modal (Add / Edit) */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6 flex items-center justify-between">
                            <h2 className="text-2xl font-bold text-gray-800 dark:text-white">
                                {editingVocab ? 'Chỉnh Sửa Từ Vựng' : 'Thêm Từ Vựng Mới'}
                            </h2>
                            <button onClick={handleCloseModal} className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
                                <FiX size={24} />
                            </button>
                        </div>
                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            {error && (
                                <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-xl">
                                    {error}
                                </div>
                            )}
                            <div className="grid md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Từ vựng <span className="text-red-500">*</span></label>
                                    <input type="text" name="word" value={formData.word} onChange={handleInputChange} required className="input-field" placeholder="Nhập từ vựng" />
                                </div>
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Phiên âm</label>
                                    <input type="text" name="phonetic" value={formData.phonetic} onChange={handleInputChange} className="input-field" placeholder="/ˈvəʊkæbjʊləri/" />
                                </div>
                            </div>
                            <div className="grid md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Nghĩa <span className="text-red-500">*</span></label>
                                    <textarea name="meaning" value={formData.meaning} onChange={handleInputChange} required rows={2} className="input-field resize-none" placeholder="Nhập nghĩa của từ" />
                                </div>
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Loại từ</label>
                                    <select name="wordType" value={formData.wordType} onChange={handleInputChange} className="input-field">
                                        <option value="">Chọn loại từ</option>
                                        <option value="noun">Danh từ (Noun)</option>
                                        <option value="verb">Động từ (Verb)</option>
                                        <option value="adjective">Tính từ (Adjective)</option>
                                        <option value="adverb">Trạng từ (Adverb)</option>
                                        <option value="preposition">Giới từ (Preposition)</option>
                                        <option value="conjunction">Liên từ (Conjunction)</option>
                                        <option value="pronoun">Đại từ (Pronoun)</option>
                                    </select>
                                </div>
                            </div>
                            <div className="grid md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Danh mục</label>
                                    <input type="text" name="category" value={formData.category} onChange={handleInputChange} className="input-field" placeholder="TOEIC, IELTS, Basic..." />
                                </div>
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Thư mục (Collections) - Giữ Ctrl để chọn nhiều</label>
                                    <select
                                        name="collectionIds"
                                        multiple
                                        value={formData.collections?.map(c => String(c.id)) || []}
                                        onChange={handleInputChange}
                                        className="input-field h-24"
                                    >
                                        {collections.map(col => (
                                            <option key={col.id} value={col.id}>{col.name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                            <div className="grid md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Ví dụ</label>
                                    <textarea name="example" value={formData.example} onChange={handleInputChange} rows={2} className="input-field resize-none" placeholder="Nhập câu ví dụ" />
                                </div>
                            </div>
                            <div className="grid md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Từ đồng nghĩa</label>
                                    <input type="text" name="synonym" value={formData.synonym} onChange={handleInputChange} className="input-field" placeholder="Các từ đồng nghĩa" />
                                </div>
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Từ trái nghĩa</label>
                                    <input type="text" name="antonym" value={formData.antonym} onChange={handleInputChange} className="input-field" placeholder="Các từ trái nghĩa" />
                                </div>
                            </div>
                            <div className="flex items-center gap-4">
                                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Độ khó (1-5)</label>
                                <input type="range" name="difficulty" min="1" max="5" value={formData.difficulty} onChange={handleInputChange} className="flex-1" />
                                <span className={`${getDifficultyColor(formData.difficulty || 1)} text-white px-4 py-2 rounded-lg font-semibold min-w-[80px] text-center`}>Cấp {formData.difficulty}</span>
                            </div>
                            <div className="flex gap-3 pt-4">
                                <button type="submit" disabled={loading} className="btn-primary flex-1 flex items-center justify-center gap-2">
                                    <FiSave size={20} />
                                    {loading ? 'Đang lưu...' : (editingVocab ? 'Cập Nhật' : 'Thêm Mới')}
                                </button>
                                <button type="button" onClick={handleCloseModal} className="btn-secondary flex items-center justify-center gap-2">
                                    <FiX size={20} />
                                    Hủy
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Bulk Add Modal */}
            {isBulkModalOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
                        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6 flex items-center justify-between">
                            <h2 className="text-2xl font-bold text-gray-800 dark:text-white">Thêm Nhiều Từ Vựng</h2>
                            <button onClick={handleCloseBulkModal} className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
                                <FiX size={24} />
                            </button>
                        </div>
                        <div className="p-6 space-y-4">
                            {error && (
                                <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-xl">
                                    {error}
                                </div>
                            )}

                            <div className="form-group">
                                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Chọn Bộ Từ Vựng (Tùy chọn)</label>
                                <select
                                    value={bulkCollectionId}
                                    onChange={(e) => setBulkCollectionId(Number(e.target.value))}
                                    className="input-field"
                                >
                                    <option value="">-- Không chọn bộ nào --</option>
                                    {collections.map(col => (
                                        <option key={col.id} value={col.id}>{col.name}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="form-group">
                                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Nhập danh sách từ (Mỗi từ một dòng)</label>
                                <p className="text-sm text-gray-500 mb-2">Format: <code>Word - Meaning</code> hoặc <code>Word | Meaning | Phonetic</code></p>
                                <textarea
                                    value={bulkText}
                                    onChange={(e) => setBulkText(e.target.value)}
                                    placeholder={`apple - quả táo\nbanana | quả chuối | bəˈnænə\ncat - con mèo`}
                                    rows={15}
                                    className="input-field font-mono text-sm"
                                />
                            </div>

                            <div className="flex justify-end gap-3 pt-4">
                                <button type="button" onClick={handleCloseBulkModal} className="btn-secondary">
                                    Hủy
                                </button>
                                <button
                                    type="button"
                                    onClick={handleBulkSubmit}
                                    className="btn-primary"
                                    disabled={loading}
                                >
                                    {loading ? 'Đang xử lý...' : 'Thêm Tất Cả'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Collection Creation Modal */}
            {isCollectionModalOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full p-6">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-xl font-bold">Thêm Thư Mục Mới</h2>
                            <button onClick={handleCloseCollectionModal} className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
                                <FiX size={20} />
                            </button>
                        </div>
                        <form onSubmit={handleCollectionSubmit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-semibold mb-1">Tên Thư Mục</label>
                                <input type="text" name="name" value={collectionForm.name} onChange={e => setCollectionForm(prev => ({ ...prev, name: e.target.value }))} required className="input-field w-full" placeholder="Nhập tên thư mục" />
                            </div>
                            <div>
                                <label className="block text-sm font-semibold mb-1">Mô tả</label>
                                <textarea name="description" value={collectionForm.description} onChange={e => setCollectionForm(prev => ({ ...prev, description: e.target.value }))} className="input-field w-full" placeholder="Mô tả (tùy chọn)" />
                            </div>
                            <div className="flex justify-end gap-2">
                                <button type="button" onClick={handleCloseCollectionModal} className="btn-secondary">Hủy</button>
                                <button type="submit" className="btn-primary">Tạo Thư Mục</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Collection View Modal (Read‑only list) */}
            {isCollectionViewModalOpen && selectedCollection && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
                        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6">
                            <div className="flex items-center justify-between mb-3">
                                <h2 className="text-2xl font-bold text-gray-800 dark:text-white">Thư Mục: {selectedCollection.name}</h2>
                                <button onClick={handleCloseCollectionViewModal} className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
                                    <FiX size={24} />
                                </button>
                            </div>
                            {collectionVocabs.length > 0 && (
                                <div className="flex gap-4 text-sm">
                                    <span className="text-green-600 dark:text-green-400 font-medium">
                                        ✓ Đã học: {collectionVocabs.filter(v => v.learned).length}
                                    </span>
                                    <span className="text-orange-600 dark:text-orange-400 font-medium">
                                        ○ Chưa học: {collectionVocabs.filter(v => !v.learned).length}
                                    </span>
                                    <span className="text-gray-600 dark:text-gray-400 font-medium">
                                        Tổng: {collectionVocabs.length}
                                    </span>
                                </div>
                            )}
                        </div>
                        <div className="p-6">
                            {collectionVocabs.length === 0 ? (
                                <p className="text-gray-600 dark:text-gray-400">Không có từ vựng trong thư mục này.</p>
                            ) : (
                                <div className="space-y-4">
                                    {collectionVocabs.map(vocab => (
                                        <div key={vocab.id} className="p-5 border border-gray-200 dark:border-gray-600 rounded-xl bg-gradient-to-br from-white to-gray-50 dark:from-gray-700 dark:to-gray-800 hover:shadow-lg transition-shadow">
                                            <div className="flex items-center gap-3 mb-3">
                                                <h3 className="text-xl font-bold text-gray-800 dark:text-white">{vocab.word}</h3>
                                                <button
                                                    onClick={() => handleSpeak(vocab.word)}
                                                    className="text-blue-500 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors"
                                                    title="Phát âm"
                                                >
                                                    <FaVolumeUp size={18} />
                                                </button>
                                                {vocab.phonetic && (
                                                    <span className="text-gray-500 dark:text-gray-400 text-sm italic">{vocab.phonetic}</span>
                                                )}
                                                {vocab.difficulty && (
                                                    <span className={`${getDifficultyColor(vocab.difficulty)} text-white text-xs px-2 py-1 rounded`}>
                                                        Cấp {vocab.difficulty}
                                                    </span>
                                                )}
                                                {vocab.learned && (
                                                    <span className="px-2 py-1 text-xs bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 rounded">
                                                        ✓ Đã học
                                                    </span>
                                                )}
                                            </div>
                                            <div className="space-y-2">
                                                <p className="text-gray-700 dark:text-gray-300">
                                                    <span className="font-semibold">Nghĩa:</span> {vocab.meaning}
                                                </p>
                                                {vocab.wordType && (
                                                    <p className="text-gray-600 dark:text-gray-400 text-sm">
                                                        <span className="font-semibold">Loại từ:</span> {vocab.wordType}
                                                    </p>
                                                )}
                                                {vocab.example && (
                                                    <p className="text-gray-600 dark:text-gray-400 text-sm italic">
                                                        <span className="font-semibold not-italic">Ví dụ:</span> {vocab.example}
                                                    </p>
                                                )}
                                                {vocab.synonym && (
                                                    <p className="text-gray-600 dark:text-gray-400 text-sm">
                                                        <span className="font-semibold">Từ đồng nghĩa:</span> {vocab.synonym}
                                                    </p>
                                                )}
                                                {vocab.antonym && (
                                                    <p className="text-gray-600 dark:text-gray-400 text-sm">
                                                        <span className="font-semibold">Từ trái nghĩa:</span> {vocab.antonym}
                                                    </p>
                                                )}
                                            </div>
                                            <div className="mt-4 flex justify-end">
                                                <button
                                                    onClick={() => handleToggleLearnedInCollection(vocab)}
                                                    className={`flex items-center gap-2 px-4 py-2 ${vocab.learned ? 'bg-orange-500 hover:bg-orange-600' : 'bg-green-500 hover:bg-green-600'} text-white rounded-lg transition-colors`}
                                                    title={vocab.learned ? 'Đánh dấu chưa học' : 'Đánh dấu đã học'}
                                                >
                                                    {vocab.learned ? '○ Chưa học' : '✓ Đã học'}
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Learning Mode */}
            {isLearningMode && learningCollection && learningCollection.id && (
                <div className="fixed inset-0 bg-white dark:bg-gray-900 z-50 overflow-y-auto">
                    <LearningMode
                        collectionId={learningCollection.id}
                        collectionName={learningCollection.name}
                        onClose={() => {
                            setIsLearningMode(false);
                            setLearningCollection(null);
                            fetchCollections(); // Refresh to update stats
                        }}
                    />
                </div>
            )}
        </div>
    );
}
