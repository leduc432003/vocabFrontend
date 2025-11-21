import React from 'react';
import { FaCheckCircle, FaFire, FaBook } from 'react-icons/fa';
import type { UserProgress } from '../services/api';

interface StatsProps {
    progress: UserProgress | null;
}

const Stats: React.FC<StatsProps> = ({ progress }) => {
    if (!progress) return null;

    const stats = [
        {
            icon: <FaCheckCircle className="text-2xl" />,
            value: `${progress.learnedWords} / ${progress.totalWords}`,
            label: 'Từ đã học / Tổng số',
            gradient: 'from-green-500 to-emerald-500',
            bgGradient: 'from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20',
        },
        {
            icon: <FaFire className="text-2xl" />,
            value: progress.streakDays,
            label: 'Ngày liên tiếp',
            gradient: 'from-orange-500 to-red-500',
            bgGradient: 'from-orange-50 to-red-50 dark:from-orange-900/20 dark:to-red-900/20',
        },
        {
            icon: <FaBook className="text-2xl" />,
            value: progress.wordsLearnedToday || 0,
            label: 'Từ học hôm nay',
            gradient: 'from-blue-500 to-cyan-500',
            bgGradient: 'from-blue-50 to-cyan-50 dark:from-blue-900/20 dark:to-cyan-900/20',
        },
    ];

    return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {stats.map((stat, index) => (
                <div
                    key={index}
                    className={`stat-card bg-gradient-to-br ${stat.bgGradient} border border-gray-100 dark:border-gray-700`}
                >
                    <div className={`p-4 rounded-xl bg-gradient-to-br ${stat.gradient} text-white shadow-lg`}>
                        {stat.icon}
                    </div>
                    <div className="flex-1">
                        <div className="text-3xl font-bold text-gray-800 dark:text-white">
                            {stat.value}
                        </div>
                        <div className="text-sm text-gray-600 dark:text-gray-400">
                            {stat.label}
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
};

export default Stats;
