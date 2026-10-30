'use client'
import { useCallback, useContext, useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import ApiResponse from '@/types/ApiResponse';
import { AlertTriangle, ArrowLeft, ArrowRight, BookOpen, Brain, CheckCircle, Pause, Play, Loader2, Sparkles } from 'lucide-react';
import { QuizContext } from '@/context/quizContext';

export interface QuestionItem {
    _id: string;
    question: string;
    type: string;
    options?: string[];
    correctAnswer: string;
    explanation?: string;
    difficulty?: string;
    points?: number;
    topic?: string;
}

export interface QuizDetails {
    _id: string;
    topic: string;
    subject?: string;
    description?: string;
    document?: string;
    questions: QuestionItem[];
}

export default function QuizTakePage() {
    const { setResult } = useContext(QuizContext);
    const router = useRouter();
    const param = useParams();
    const id = param.id?.toString() || "";

    const [quiz, setQuiz] = useState<QuizDetails | null>(null);
    const [quizStarted, setQuizStarted] = useState(false);
    const [currentQuestion, setCurrentQuestion] = useState(0);
    const [answers, setAnswers] = useState<Record<number, string>>({});
    const [quizStartTime, setQuizStartTime] = useState<number>();
    const [showConfirmSubmit, setShowConfirmSubmit] = useState(false);
    const [quizPaused, setQuizPaused] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    const fetchAll = useCallback(async () => {
        if (!id) return;
        setIsLoading(true);
        try {
            const res = await fetch(`/api/quiz/get-single?id=${id}`, {
                method: "GET",
            });
            const result: ApiResponse = await res.json();
            const quizData = result?.data?.quiz;

            if (quizData && typeof quizData === 'object') {
                setQuiz(quizData as unknown as QuizDetails);
            }
        } catch (err) {
            console.error("Failed to load quiz:", err);
        } finally {
            setIsLoading(false);
        }
    }, [id]);

    const handleSubmitQuiz = async () => {
        if (!quiz) return;
        const timeSpent = quizStartTime ? Math.floor((Date.now() - quizStartTime) / 1000) : 0;
        const answerArray = quiz.questions.map((_, index: number) => answers[index] || '');
        setIsLoading(true);
        try {
            const res = await fetch(`/api/quiz/submit?id=${id}`, {
                method: "POST",
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ answers: answerArray, timeSpent })
            });
            const result: ApiResponse = await res.json();
            setResult(result?.data?.result);
            router.push(`/quiz-results/${id}`);
        } catch (err) {
            console.error("Failed to submit quiz:", err);
            setIsLoading(false);
        }
    };

    const handlePauseResume = () => {
        setQuizPaused(!quizPaused);
    };

    const handleStartQuiz = () => {
        setQuizStarted(true);
        setQuizStartTime(Date.now());
    };

    const handleAnswerChange = (questionIndex: number, answer: string) => {
        setAnswers(prev => ({
            ...prev,
            [questionIndex]: answer
        }));
    };

    const goToQuestion = (index: number) => {
        setCurrentQuestion(index);
    };

    const goToNextQuestion = () => {
        if (quiz && currentQuestion < quiz.questions.length - 1) {
            setCurrentQuestion(currentQuestion + 1);
        }
    };

    const goToPreviousQuestion = () => {
        if (currentQuestion > 0) {
            setCurrentQuestion(currentQuestion - 1);
        }
    };

    const getCompletionStats = () => {
        const answered = Object.keys(answers).length;
        const total = quiz?.questions?.length || 0;
        return { answered, total };
    };

    useEffect(() => {
        fetchAll();
    }, [fetchAll]);

    if (isLoading && !quiz) {
        return (
            <div className="min-h-screen w-full flex items-center justify-center bg-neutral-50">
                <div className="flex flex-col items-center space-y-4 animate-pulse">
                    <Loader2 className="w-12 h-12 text-purple-600 animate-spin" />
                    <p className="text-purple-700 font-medium">Loading Quiz Mission...</p>
                </div>
            </div>
        );
    }

    if (!quiz) {
        return (
            <div className="min-h-screen w-full flex items-center justify-center bg-neutral-50">
                <div className="flex flex-col items-center space-y-4 text-center bg-white border border-neutral-200 rounded-3xl p-8 shadow-sm">
                    <Brain className="w-12 h-12 text-purple-600" />
                    <p className="text-neutral-700 font-medium">Quiz not found</p>
                    <button
                        onClick={() => router.push('/documentPage')}
                        className="mt-4 px-6 py-2.5 bg-purple-600 text-white rounded-xl hover:bg-purple-700 transition-colors font-medium shadow-sm"
                    >
                        Back to Documents
                    </button>
                </div>
            </div>
        );
    }

    // Start Screen
    if (!quizStarted) {
        return (
            <div className="bg-neutral-50 min-h-screen w-full flex flex-col justify-center items-center p-4 md:p-8 font-sans">
                <div className="w-full max-w-2xl bg-white border border-neutral-200/80 rounded-3xl shadow-sm p-8 md:p-12 relative overflow-hidden animate-in fade-in zoom-in-95 duration-500">
                    <div className="absolute top-0 right-0 p-32 bg-purple-100/40 rounded-bl-full pointer-events-none"></div>

                    <div className="relative z-10">
                        <button
                            onClick={() => router.push(quiz.document ? `/quizzes/${quiz.document}` : '/documentPage')}
                            className="flex items-center text-neutral-500 hover:text-neutral-900 transition-colors mb-8 group font-medium"
                        >
                            <ArrowLeft className="h-4 w-4 mr-2 transform group-hover:-translate-x-1 transition-transform" />
                            Back to Quizzes
                        </button>

                        <div className="flex items-center space-x-3 mb-4">
                            <span className="px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-purple-700 bg-purple-50 border border-purple-200/80 rounded-full">
                                {quiz.subject || 'General'}
                            </span>
                        </div>

                        <h1 className="text-3xl md:text-5xl font-black text-neutral-900 mb-6 tracking-tight leading-tight">
                            {quiz.topic}
                        </h1>

                        <div className="grid grid-cols-2 gap-4 mb-8">
                            <div className="bg-neutral-50 border border-neutral-200/80 rounded-xl p-5 hover:bg-neutral-100/60 transition-colors flex items-center justify-between">
                                <div className="flex items-center">
                                    <div className="p-3 bg-blue-50 text-blue-600 rounded-lg mr-4 border border-blue-100">
                                        <BookOpen className="h-6 w-6" />
                                    </div>
                                    <span className="font-semibold text-neutral-700">Questions</span>
                                </div>
                                <span className="text-2xl font-bold text-neutral-900">{quiz.questions.length}</span>
                            </div>
                            <div className="bg-neutral-50 border border-neutral-200/80 rounded-xl p-5 hover:bg-neutral-100/60 transition-colors flex items-center justify-between">
                                <div className="flex items-center">
                                    <div className="p-3 bg-pink-50 text-pink-600 rounded-lg mr-4 border border-pink-100">
                                        <Sparkles className="h-6 w-6" />
                                    </div>
                                    <span className="font-semibold text-neutral-700">Points Total</span>
                                </div>
                                <span className="text-2xl font-bold text-neutral-900">{quiz.questions.reduce((acc, cur) => acc + (cur.points || 1), 0)}</span>
                            </div>
                        </div>

                        <div className="bg-indigo-50/70 border border-indigo-100 rounded-xl p-6 mb-10 relative z-10">
                            <h3 className="text-lg font-semibold text-indigo-950 mb-4 flex items-center">
                                <AlertTriangle className="h-5 w-5 mr-2 text-indigo-600" />
                                Before you begin
                            </h3>
                            <ul className="text-indigo-900/80 space-y-3 font-medium">
                                <li className="flex items-start">
                                    <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-2 mr-3 shrink-0" />
                                    Read each question carefully before answering.
                                </li>
                                <li className="flex items-start">
                                    <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-2 mr-3 shrink-0" />
                                    You can navigate back and forth between questions anytime.
                                </li>
                                <li className="flex items-start">
                                    <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-2 mr-3 shrink-0" />
                                    Your total study time will be tracked for analytics.
                                </li>
                            </ul>
                        </div>

                        <button
                            onClick={handleStartQuiz}
                            className="w-full flex items-center justify-center py-4 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-extrabold text-lg rounded-2xl shadow-md shadow-purple-500/20 transform hover:-translate-y-0.5 transition-all"
                        >
                            <Play className="h-5 w-5 mr-3 fill-current" />
                            Start Quiz Mission
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    const currentQ = quiz.questions[currentQuestion];
    const stats = getCompletionStats();

    return (
        <div className="bg-neutral-50 min-h-screen w-full flex flex-col p-4 md:p-8 font-sans text-neutral-800">
            <div className="w-full max-w-5xl mx-auto space-y-6">

                {/* Top Bar Navigation & Actions */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-neutral-200/80 p-4 rounded-2xl shadow-sm">
                    <div className="flex items-center space-x-3">
                        <span className="px-3 py-1 bg-purple-50 text-purple-700 border border-purple-200 rounded-lg text-xs font-bold uppercase tracking-wider">
                            Q {currentQuestion + 1} of {quiz.questions.length}
                        </span>
                        <h2 className="text-sm font-semibold text-neutral-700 truncate max-w-xs md:max-w-md">
                            {quiz.topic}
                        </h2>
                    </div>

                    <div className="flex items-center space-x-3">
                        <button
                            onClick={handlePauseResume}
                            className="flex items-center px-4 py-2 bg-neutral-100 hover:bg-neutral-200/80 border border-neutral-200 rounded-xl text-xs font-semibold text-neutral-700 transition-colors"
                        >
                            {quizPaused ? <Play className="h-3.5 w-3.5 mr-1.5 text-emerald-600 fill-current" /> : <Pause className="h-3.5 w-3.5 mr-1.5 text-amber-600 fill-current" />}
                            {quizPaused ? 'Resume' : 'Pause'}
                        </button>
                        <button
                            onClick={() => setShowConfirmSubmit(true)}
                            className="flex items-center px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded-xl text-xs font-bold text-white transition-colors shadow-sm shadow-purple-500/20"
                        >
                            <CheckCircle className="h-3.5 w-3.5 mr-1.5" />
                            Finish & Submit
                        </button>
                    </div>
                </div>

                {/* Pause Modal */}
                {quizPaused && (
                    <div className="fixed inset-0 bg-neutral-900/40 backdrop-blur-sm flex items-center justify-center z-50 animate-in fade-in duration-300">
                        <div className="bg-white border border-neutral-200 rounded-2xl shadow-2xl p-10 text-center max-w-sm w-full mx-4 transform transition-all scale-100">
                            <div className="bg-purple-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
                                <Pause className="h-10 w-10 text-purple-600 fill-current" />
                            </div>
                            <h2 className="text-2xl font-bold text-neutral-900 mb-3">Quiz Paused</h2>
                            <p className="text-neutral-500 mb-8">Take a deep breath. You can resume whenever you&apos;re ready.</p>
                            <button
                                onClick={handlePauseResume}
                                className="w-full py-4 text-sm font-bold text-white bg-purple-600 rounded-xl hover:bg-purple-700 transition-colors shadow-md shadow-purple-500/20"
                            >
                                Resume Quiz
                            </button>
                        </div>
                    </div>
                )}

                <div className="flex flex-col lg:flex-row gap-6">
                    {/* Main Question Area */}
                    <div className="lg:w-3/4 flex flex-col space-y-6">
                        <div className="bg-white border border-neutral-200/80 rounded-2xl shadow-sm p-6 md:p-8 relative">
                            {/* Question meta badges */}
                            <div className="flex flex-wrap items-center gap-2 mb-6">
                                {currentQ.topic && (
                                    <span className="px-3 py-1 bg-neutral-100 border border-neutral-200 rounded-lg text-xs font-medium text-neutral-600">
                                        {currentQ.topic}
                                    </span>
                                )}
                                {currentQ.difficulty && (
                                    <span className="px-3 py-1 bg-neutral-100 border border-neutral-200 rounded-lg text-xs font-medium text-neutral-600 capitalize">
                                        {currentQ.difficulty}
                                    </span>
                                )}
                                <span className="px-3 py-1 bg-neutral-100 border border-neutral-200 rounded-lg text-xs font-medium text-neutral-600">
                                    {currentQ.points || 1} pts
                                </span>
                            </div>

                            {/* Question Title */}
                            <h2 className="text-xl md:text-2xl font-bold text-neutral-900 mb-8 leading-relaxed">
                                {currentQ.question}
                            </h2>

                            {/* Options Form based on question type */}
                            <div className="mt-6">
                                {currentQ.type === 'multiple-choice' && (
                                    <MultipleChoice
                                        question={currentQ}
                                        selectedAnswer={answers[currentQuestion]}
                                        onAnswerChange={(val) => handleAnswerChange(currentQuestion, val)}
                                    />
                                )}
                                {currentQ.type === 'true-false' && (
                                    <TrueFalse
                                        selectedAnswer={answers[currentQuestion]}
                                        onAnswerChange={(val) => handleAnswerChange(currentQuestion, val)}
                                    />
                                )}
                                {currentQ.type === 'fill-in-the-blank' && (
                                    <FillBlank
                                        selectedAnswer={answers[currentQuestion]}
                                        onAnswerChange={(val) => handleAnswerChange(currentQuestion, val)}
                                    />
                                )}
                                {currentQ.type === 'short-answer' && (
                                    <FillBlank
                                        selectedAnswer={answers[currentQuestion]}
                                        onAnswerChange={(val) => handleAnswerChange(currentQuestion, val)}
                                    />
                                )}
                            </div>
                        </div>

                        {/* Navigation Buttons */}
                        <div className="flex items-center justify-between gap-4">
                            <button
                                onClick={goToPreviousQuestion}
                                disabled={currentQuestion === 0}
                                className="flex items-center px-6 py-3 bg-white hover:bg-neutral-100 border border-neutral-200 rounded-xl text-sm font-semibold text-neutral-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed shadow-sm"
                            >
                                <ArrowLeft className="h-4 w-4 mr-2" />
                                Previous
                            </button>

                            {currentQuestion < quiz.questions.length - 1 ? (
                                <button
                                    onClick={goToNextQuestion}
                                    className="flex items-center px-6 py-3 bg-purple-600 hover:bg-purple-700 rounded-xl text-sm font-bold text-white transition-colors shadow-sm shadow-purple-500/20"
                                >
                                    Next
                                    <ArrowRight className="h-4 w-4 ml-2" />
                                </button>
                            ) : (
                                <button
                                    onClick={() => setShowConfirmSubmit(true)}
                                    className="flex items-center px-8 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 rounded-xl text-sm font-bold text-white transition-colors shadow-md shadow-emerald-500/20"
                                >
                                    <CheckCircle className="h-4 w-4 mr-2" />
                                    Complete Quiz
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Sidebar / Question Map */}
                    <div className="lg:w-1/4 space-y-6">
                        {/* Question Navigator */}
                        <div className="bg-white border border-neutral-200/80 rounded-2xl shadow-sm p-6 relative overflow-hidden">
                            <h3 className="text-sm font-bold uppercase tracking-wider text-neutral-500 mb-5 pb-4 border-b border-neutral-100">Question Map</h3>
                            
                            <div className="grid grid-cols-5 gap-2 md:gap-3 mb-6">
                                {quiz.questions.map((_, index: number) => {
                                    const isCurrent = index === currentQuestion;
                                    const isAnswered = Boolean(answers[index]);
                                    
                                    return (
                                        <button
                                            key={index}
                                            onClick={() => goToQuestion(index)}
                                            className={`
                                                relative w-full aspect-square flex items-center justify-center rounded-xl text-sm font-bold transition-all duration-300 transform hover:scale-105
                                                ${isCurrent 
                                                    ? 'bg-purple-600 text-white shadow-md shadow-purple-500/30 scale-105 z-10 border border-purple-600' 
                                                    : isAnswered 
                                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100' 
                                                        : 'bg-neutral-50 text-neutral-600 border border-neutral-200/70 hover:bg-neutral-100 hover:text-neutral-900'
                                                }
                                            `}
                                        >
                                            {index + 1}
                                            {isAnswered && !isCurrent && (
                                                <div className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>

                            <div className="flex flex-col space-y-3 mt-4 text-xs font-medium bg-neutral-50 p-4 rounded-xl border border-neutral-100">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center">
                                        <div className="w-3 h-3 bg-neutral-200 rounded mr-2 border border-neutral-300"></div>
                                        <span className="text-neutral-500">Not Visited</span>
                                    </div>
                                    <span className="text-neutral-600 font-semibold">{stats.total - stats.answered}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center">
                                        <div className="w-3 h-3 bg-emerald-100 border border-emerald-300 rounded mr-2"></div>
                                        <span className="text-emerald-700">Answered</span>
                                    </div>
                                    <span className="text-emerald-700 font-bold">{stats.answered}</span>
                                </div>
                            </div>
                        </div>

                        {/* Quick Submit Block */}
                        <div className="bg-gradient-to-br from-indigo-50 to-purple-50 border border-purple-200/80 rounded-2xl p-6 text-center shadow-sm">
                            <Brain className="h-10 w-10 text-purple-500 mx-auto mb-3" />
                            <h4 className="text-neutral-900 font-semibold mb-1">Ready to finish?</h4>
                            <p className="text-xs text-neutral-500 mb-4">Double-check your answers before submitting.</p>
                            <button
                                onClick={() => setShowConfirmSubmit(true)}
                                className="w-full py-3 text-sm font-bold text-neutral-800 bg-white hover:bg-neutral-50 border border-neutral-200 rounded-xl transition-all shadow-sm flex justify-center items-center"
                            >
                                Submit Full Quiz
                            </button>
                        </div>
                    </div>
                </div>

                {/* Submit Confirmation Modal */}
                {showConfirmSubmit && (
                    <SubmitConfirmationModal
                        stats={stats}
                        onConfirm={handleSubmitQuiz}
                        onCancel={() => setShowConfirmSubmit(false)}
                        isLoading={isLoading}
                    />
                )}
            </div>
        </div>
    );
}

// Component helper types
interface MultiProps {
    question?: QuestionItem;
    selectedAnswer?: string;
    onAnswerChange: (e: string) => void;
}

const MultipleChoice = ({ question, selectedAnswer, onAnswerChange }: MultiProps) => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {question?.options?.map((option: string, index: number) => {
            const isSelected = selectedAnswer === option;
            return (
                <label
                    key={index}
                    className={`
                        group relative flex items-center p-5 rounded-xl cursor-pointer transition-all duration-300 overflow-hidden
                        ${isSelected
                            ? 'bg-purple-50 border-2 border-purple-600 shadow-sm transform scale-[1.01]'
                            : 'bg-neutral-50 border-2 border-neutral-200/80 hover:bg-neutral-100/70 hover:border-neutral-300 hover:scale-[1.005]'
                        }
                    `}
                >
                    <div className={`
                        flex-shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center mr-4 transition-colors
                        ${isSelected ? 'border-purple-600 bg-purple-600' : 'border-neutral-300 group-hover:border-neutral-400 bg-white'}
                    `}>
                        {isSelected && <div className="w-2.5 h-2.5 rounded-full bg-white" />}
                    </div>
                    <input
                        type="radio"
                        value={option}
                        checked={isSelected}
                        onChange={(e) => onAnswerChange(e.target.value)}
                        className="sr-only"
                    />
                    <span className={`text-base font-medium transition-colors ${isSelected ? 'text-purple-950 font-semibold' : 'text-neutral-700 group-hover:text-neutral-900'}`}>
                        {option}
                    </span>
                </label>
            );
        })}
    </div>
);

const TrueFalse = ({ selectedAnswer, onAnswerChange }: Omit<MultiProps, 'question'>) => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl">
        {['True', 'False'].map((option) => {
            const isSelected = selectedAnswer === option;
            const isTrue = option === 'True';
            return (
                <label
                    key={option}
                    className={`
                        relative flex flex-col items-center justify-center p-8 rounded-2xl cursor-pointer transition-all duration-300
                        ${isSelected
                            ? isTrue 
                                ? 'bg-emerald-50 border-2 border-emerald-500 shadow-sm transform scale-[1.02]' 
                                : 'bg-rose-50 border-2 border-rose-500 shadow-sm transform scale-[1.02]'
                            : 'bg-neutral-50 border-2 border-neutral-200/80 hover:bg-neutral-100/70 hover:border-neutral-300'
                        }
                    `}
                >
                    <input
                        type="radio"
                        value={option}
                        checked={isSelected}
                        onChange={(e) => onAnswerChange(e.target.value)}
                        className="sr-only"
                    />
                    <span className={`text-2xl font-bold mb-3 ${
                        isSelected ? (isTrue ? 'text-emerald-700' : 'text-rose-700') : 'text-neutral-600'
                    }`}>
                        {option}
                    </span>
                    <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center transition-all ${
                        isSelected 
                            ? (isTrue ? 'border-emerald-600 bg-emerald-600' : 'border-rose-600 bg-rose-600') 
                            : 'border-neutral-300 bg-white'
                    }`}>
                        {isSelected && <div className="w-3.5 h-3.5 rounded-full bg-white" />}
                    </div>
                </label>
            );
        })}
    </div>
);

const FillBlank = ({ selectedAnswer, onAnswerChange }: Omit<MultiProps, 'question'>) => (
    <div className="max-w-2xl group">
        <label className="block text-sm font-medium text-neutral-600 mb-2 group-focus-within:text-purple-600 transition-colors">Your Answer</label>
        <div className="relative">
            <input
                type="text"
                value={selectedAnswer || ''}
                onChange={(e) => onAnswerChange(e.target.value)}
                placeholder="Type your answer here..."
                className="w-full px-5 py-4 bg-white border-2 border-neutral-200 text-neutral-900 rounded-xl focus:ring-0 focus:outline-none focus:border-purple-600 transition-all text-lg placeholder-neutral-400 shadow-sm"
            />
            <div className="absolute inset-x-0 bottom-0 h-0.5 bg-gradient-to-r from-purple-500 to-indigo-500 scale-x-0 group-focus-within:scale-x-100 transition-transform origin-left duration-300 rounded-b-xl"></div>
        </div>
    </div>
);

const SubmitConfirmationModal = ({
    stats,
    onConfirm,
    onCancel,
    isLoading
}: {
    stats: { answered: number; total: number };
    onConfirm: () => void;
    onCancel: () => void;
    isLoading: boolean;
}) => (
    <div className="fixed inset-0 bg-neutral-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-[100] animate-in fade-in duration-300">
        <div className="bg-white border border-neutral-200 rounded-3xl shadow-2xl max-w-md w-full overflow-hidden transform animate-in zoom-in-95 duration-300">
            {/* Modal Header */}
            <div className={`p-6 text-center ${stats.total - stats.answered > 0 ? 'bg-amber-50' : 'bg-purple-50'}`}>
                <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${stats.total - stats.answered > 0 ? 'bg-amber-100 text-amber-600' : 'bg-purple-100 text-purple-600'}`}>
                    <AlertTriangle className="h-8 w-8" />
                </div>
                <h3 className="text-2xl font-bold text-neutral-900">Submit Quiz?</h3>
            </div>

            <div className="p-6">
                <p className="text-neutral-600 text-center mb-6">
                    You won&apos;t be able to change your answers after submission. Are you absolutely sure?
                </p>

                <div className="bg-neutral-50 rounded-2xl p-5 space-y-3 mb-6 border border-neutral-200/80">
                    <div className="flex justify-between items-center pb-3 border-b border-neutral-200/60">
                        <span className="text-neutral-600 font-medium">Total Questions</span>
                        <span className="text-xl font-bold text-neutral-900">{stats.total}</span>
                    </div>
                    <div className="flex justify-between items-center pb-3 border-b border-neutral-200/60">
                        <span className="text-neutral-600 font-medium">Answered Questions</span>
                        <span className="text-xl font-bold text-emerald-600">{stats.answered}</span>
                    </div>
                    <div className="flex justify-between items-center">
                        <span className="text-neutral-600 font-medium">Unanswered Questions</span>
                        <span className="text-xl font-bold text-amber-600">{stats.total - stats.answered}</span>
                    </div>
                </div>

                <div className="flex items-center space-x-3">
                    <button
                        onClick={onCancel}
                        disabled={isLoading}
                        className="flex-1 py-3 text-sm font-semibold text-neutral-700 bg-neutral-100 hover:bg-neutral-200/80 border border-neutral-200 rounded-xl transition-colors disabled:opacity-50"
                    >
                        Back to Quiz
                    </button>
                    <button
                        onClick={onConfirm}
                        disabled={isLoading}
                        className="flex-1 flex items-center justify-center py-3 text-sm font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-xl transition-colors shadow-md shadow-purple-500/20 disabled:opacity-50"
                    >
                        {isLoading ? (
                            <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        ) : null}
                        Yes, Submit
                    </button>
                </div>
            </div>
        </div>
    </div>
);
