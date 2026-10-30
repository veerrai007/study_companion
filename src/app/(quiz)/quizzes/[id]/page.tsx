'use client'
import ApiResponse, { PaginationType } from "@/types/ApiResponse";
import { BookOpen, Brain, Calendar, Filter, Play, Plus, Search, Target, Loader2 } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

export interface QuizItem {
    _id: string;
    topic: string;
    subject?: string;
    totalAttempts: number;
    questions?: unknown[];
    attempts?: {
        completedAt?: string | Date;
        score?: {
            percentage?: number;
        };
    }[];
    createdAt: string | Date;
}

export default function Page() {
    const param = useParams();
    const id = param.id?.toString() || "";

    const [isLoading, setIsLoading] = useState(false);
    const [quizzes, setQuizzes] = useState<QuizItem[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedSubject, setSelectedSubject] = useState('');
    const [sortBy, setSortBy] = useState('createdAt');
    const [currentPage, setCurrentPage] = useState(1);
    const [pagination, setPagination] = useState<PaginationType>();

    const fetchAll = useCallback(async () => {
        if (!id) return;
        setIsLoading(true);
        try {
            const res = await fetch(`/api/quiz/get-all`, {
                method: "POST",
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    page: currentPage,
                    limit: 12,
                    subject: selectedSubject,
                    documentId: id
                })
            });
            const result: ApiResponse = await res.json();
            const quizArray = result?.data?.quizzes;
            const paginationData = result?.data?.pagination;
            
            if (quizArray && Array.isArray(quizArray)) {
                setQuizzes(quizArray as unknown as QuizItem[]);
            }
            if (paginationData) {
                setPagination(paginationData);
            }
        } catch (error) {
            console.error("Error fetching quizzes:", error);
        } finally {
            setIsLoading(false);
        }
    }, [id, currentPage, selectedSubject]);

    useEffect(() => {
        fetchAll();
    }, [fetchAll]);

    const subjects = [...new Set(quizzes.map(quiz => quiz.subject).filter(Boolean))];

    const filteredQuizzes = quizzes.filter(quiz => {
        const matchesSearch = quiz.topic.toLowerCase().includes(searchTerm.toLowerCase()) ||
                              (quiz.subject && quiz.subject.toLowerCase().includes(searchTerm.toLowerCase()));
        return matchesSearch;
    }).sort((a, b) => {
        if (sortBy === 'attempts') return (b.totalAttempts || 0) - (a.totalAttempts || 0);
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    return (
        <div className="space-y-6 min-w-full min-h-screen p-4 md:p-8 bg-neutral-50 text-neutral-900">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-indigo-600">Quizzes</h1>
                    <p className="text-neutral-500 mt-1">Test your knowledge with AI-generated quizzes</p>
                </div>
                <Link
                    href="/documentPage"
                    className="inline-flex items-center px-5 py-2.5 rounded-xl font-medium text-white bg-purple-600 hover:bg-purple-700 transition-colors shadow-sm shadow-purple-500/20"
                >
                    <Plus className="h-5 w-5 mr-2" />
                    Back to Documents
                </Link>
            </div>

            {/* Filters */}
            <div className="bg-white border border-neutral-200/80 rounded-2xl p-6 shadow-sm">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Search */}
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-neutral-400 h-5 w-5" />
                        <input
                            type="text"
                            placeholder="Search quizzes..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition-all text-sm"
                        />
                    </div>

                    {/* Subject Filter */}
                    <div className="relative">
                        <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-neutral-400 h-5 w-5" />
                        <select
                            value={selectedSubject}
                            onChange={(e) => {
                                setSelectedSubject(e.target.value);
                                setCurrentPage(1);
                            }}
                            className="w-full pl-10 pr-4 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition-all text-sm"
                        >
                            <option value="">All Subjects</option>
                            {subjects.map((sub, idx) => (
                                <option key={idx} value={sub as string}>{sub as string}</option>
                            ))}
                        </select>
                    </div>

                    {/* Sort By */}
                    <div>
                        <select
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value)}
                            className="w-full px-4 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition-all text-sm"
                        >
                            <option value="createdAt">Newest First</option>
                            <option value="attempts">Most Attempted</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Quizzes Grid */}
            {isLoading && quizzes.length === 0 ? (
                <div className="flex justify-center items-center py-24">
                    <Loader2 className="w-10 h-10 text-purple-600 animate-spin" />
                </div>
            ) : filteredQuizzes.length > 0 ? (
                <>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {filteredQuizzes.map((quiz) => (
                            <QuizCard key={quiz._id} quiz={quiz} />
                        ))}
                    </div>

                    {/* Pagination */}
                    {pagination && pagination.total > 1 && (
                        <div className="flex items-center justify-center space-x-2 pt-6">
                            <button
                                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                                disabled={currentPage === 1}
                                className="px-4 py-2 text-sm font-medium text-neutral-700 bg-white border border-neutral-200 rounded-xl hover:bg-neutral-100 disabled:opacity-40 disabled:cursor-not-allowed shadow-sm transition-colors"
                            >
                                Previous
                            </button>

                            {Array.from({ length: pagination.total }, (_, i) => i + 1).map((page) => (
                                <button
                                    key={page}
                                    onClick={() => setCurrentPage(page)}
                                    className={`px-4 py-2 text-sm font-medium rounded-xl border transition-colors shadow-sm ${
                                        currentPage === page
                                            ? 'bg-purple-600 text-white border-purple-600'
                                            : 'bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-100'
                                    }`}
                                >
                                    {page}
                                </button>
                            ))}

                            <button
                                onClick={() => setCurrentPage(Math.min(pagination.total, currentPage + 1))}
                                disabled={currentPage === pagination.total}
                                className="px-4 py-2 text-sm font-medium text-neutral-700 bg-white border border-neutral-200 rounded-xl hover:bg-neutral-100 disabled:opacity-40 disabled:cursor-not-allowed shadow-sm transition-colors"
                            >
                                Next
                            </button>
                        </div>
                    )}
                </>
            ) : (
                <EmptyState />
            )}
        </div>
    );
}

// Quiz Card Component
const QuizCard = ({ quiz }: { quiz: QuizItem }) => {
    const hasAttempts = quiz.totalAttempts > 0;
    const latestAttempt = quiz.attempts?.[quiz.attempts.length - 1];

    const getScoreColor = (score: number) => {
        if (score >= 90) return 'text-emerald-700 bg-emerald-50 border-emerald-200';
        if (score >= 80) return 'text-blue-700 bg-blue-50 border-blue-200';
        if (score >= 70) return 'text-amber-700 bg-amber-50 border-amber-200';
        if (score >= 60) return 'text-orange-700 bg-orange-50 border-orange-200';
        return 'text-rose-700 bg-rose-50 border-rose-200';
    };

    return (
        <div className="bg-white border border-neutral-200/80 rounded-2xl p-6 shadow-sm hover:shadow-md hover:border-purple-300 transition-all flex flex-col justify-between group">
            <div>
                <div className="flex items-center justify-between mb-4">
                    {quiz.subject && (
                        <span className="text-xs font-semibold px-3 py-1 bg-purple-50 text-purple-700 border border-purple-200/80 rounded-full">
                            {quiz.subject}
                        </span>
                    )}
                    <span className="text-xs text-neutral-500 flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {new Date(quiz.createdAt).toLocaleDateString()}
                    </span>
                </div>

                <h3 className="text-xl font-bold text-neutral-900 group-hover:text-purple-600 transition-colors mb-3">
                    {quiz.topic}
                </h3>

                <div className="flex items-center gap-4 text-sm text-neutral-500 mb-6">
                    <span className="flex items-center gap-1.5">
                        <Brain className="w-4 h-4 text-purple-500" />
                        {quiz.questions?.length || 0} Questions
                    </span>
                    <span className="flex items-center gap-1.5">
                        <Target className="w-4 h-4 text-blue-500" />
                        {quiz.totalAttempts} Attempts
                    </span>
                </div>

                {hasAttempts && latestAttempt?.score?.percentage !== undefined && (
                    <div className="mb-6 p-3 bg-neutral-50 border border-neutral-200/80 rounded-xl flex items-center justify-between">
                        <span className="text-xs text-neutral-500">Latest Score:</span>
                        <span className={`text-xs font-bold px-2 py-1 rounded border ${getScoreColor(latestAttempt.score.percentage)}`}>
                            {latestAttempt.score.percentage}%
                        </span>
                    </div>
                )}
            </div>

            <div className="flex items-center gap-3 pt-4 border-t border-neutral-100">
                <Link
                    href={`/quiz-take/${quiz._id}`}
                    className="flex-1 flex items-center justify-center px-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-medium text-sm rounded-xl transition-colors shadow-sm shadow-purple-500/20"
                >
                    <Play className="w-4 h-4 mr-2" />
                    {hasAttempts ? 'Retake' : 'Start Quiz'}
                </Link>
                {hasAttempts && (
                    <Link
                        href={`/quiz-results/${quiz._id}`}
                        className="px-4 py-2.5 bg-neutral-50 hover:bg-neutral-100 text-neutral-700 border border-neutral-200 font-medium text-sm rounded-xl transition-colors"
                    >
                        Results
                    </Link>
                )}
            </div>
        </div>
    );
};

// Empty State Component
const EmptyState = () => (
    <div className="text-center py-16 bg-white border border-neutral-200/80 rounded-2xl p-8 shadow-sm">
        <Brain className="w-16 h-16 text-purple-500 mx-auto mb-4 opacity-40" />
        <h3 className="text-xl font-bold text-neutral-900 mb-2">No quizzes found</h3>
        <p className="text-neutral-500 mb-6 max-w-md mx-auto">
            You haven&apos;t generated any quizzes for this document yet, or no quizzes match your search filter.
        </p>
        <Link
            href="/documentPage"
            className="inline-flex items-center px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-xl transition-colors shadow-sm shadow-purple-500/20"
        >
            <BookOpen className="w-4 h-4 mr-2" />
            Go to Documents
        </Link>
    </div>
);
