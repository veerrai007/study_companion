import { dbConnect } from "@/lib/DB";
import { getServerSession } from "next-auth";
import { NextRequest } from "next/server";
import { authOptions } from "../../auth/[...nextauth]/options";
import mongoose from "mongoose";
import QuizModel from "@/models/Quiz";


export async function POST(request: NextRequest) {

    try {

        const { answers, timeSpent } = await request.json();

        if (!answers || !Array.isArray(answers)) {
            return Response.json({
                success: false,
                message: 'Answers array is required'
            }, { status: 400 });
        }

        await dbConnect();

        const id = request.nextUrl.searchParams.get('id');

        // ── Authorization ─────────────────────────────────────────────
        const session = await getServerSession(authOptions);
        const userId = session?.user.id;
        if (!userId) {
            return Response.json({
                success: false,
                message: "Unauthorized",
            }, { status: 401 });
        }
        const user = new mongoose.Types.ObjectId(userId);

        if (!id) {
            return Response.json({
                success: false,
                message: 'Quiz ID is required',
            }, { status: 400 });
        }

        // ── IDOR fix: verify quiz belongs to current user ─────────────
        const quiz = await QuizModel.findOne({
            _id: id,
            user: user,          // ← ownership check
        });

        if (!quiz) {
            return Response.json({
                success: false,
                message: 'Quiz not found'
            }, { status: 404 });
        }

        // Calculate results
        let correctCount = 0;

        const attemptAnswers = answers.map((userAnswer: string, index: number) => {
            const question = quiz.questions[index];
            if (!question) return null;

            const isCorrect = userAnswer === question.correctAnswer;
            if (isCorrect) {
                correctCount++;
            }

            return {
                questionId: question._id,
                userAnswer,
                isCorrect,
                timeTaken: Math.floor((timeSpent ?? 0) / quiz.questions.length)
            };
        }).filter(Boolean);

        const percentage = Math.round((correctCount / quiz.questions.length) * 100);
        const feedback = `You scored ${percentage}%. ${percentage >= 80
            ? "Excellent work — you have a strong grasp of this material!"
            : percentage >= 60
                ? "Good effort! Review the questions you missed and try again."
                : "Keep studying! Focus on the topics where you struggled and retake the quiz."}`;

        // Create attempt record
        const attempt = {
            attemptNumber: quiz.attempts.length + 1,
            startedAt: new Date(Date.now() - ((timeSpent ?? 0) * 1000)),
            completedAt: new Date(),
            answers: attemptAnswers,
            score: {
                correct: correctCount,
                total: quiz.questions.length,
                percentage
            },
            timeSpent: timeSpent ?? 0,
            feedback
        };

        // Update quiz with attempt
        quiz.attempts.push(attempt);
        quiz.totalAttempts += 1;
        quiz.averageScore = Math.round(
            quiz.attempts.reduce((sum: number, att: { score: { percentage: number } }) => sum + att.score.percentage, 0) / quiz.attempts.length
        );
        quiz.bestScore = Math.max(quiz.bestScore, percentage);

        await quiz.save();

        const result = {
            score: attempt.score,
            timeSpent: attempt.timeSpent,
            feedback: attempt.feedback,
            questions: quiz.questions.map((q: {
                question: string;
                correctAnswer: string;
                explanation: string;
                topic: string;
            }, index: number) => ({
                question: q.question,
                correctAnswer: q.correctAnswer,
                userAnswer: answers[index],
                isCorrect: answers[index] === q.correctAnswer,
                explanation: q.explanation,
                topic: q.topic
            }))
        };

        return Response.json({
            success: true,
            message: 'Quiz completed successfully',
            data: {
                result,
                attempt: attempt.attemptNumber
            }
        }, { status: 200 })


    } catch (error) {

        console.error('Submit quiz attempt error:', error);
        return Response.json({
            success: false,
            message: 'Error submitting quiz attempt'
        }, { status: 500 })
    }
}