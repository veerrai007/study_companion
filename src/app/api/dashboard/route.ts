import mongoose from "mongoose";
import { getServerSession } from "next-auth";
import { authOptions } from "../auth/[...nextauth]/options";
import DocumentModel from "@/models/Document";
import QuizModel, { IQuizAttempt } from "@/models/Quiz";
import { dbConnect } from "@/lib/DB";

function calculateStudyStreak(activityDates: Date[]): number {
    if (!activityDates.length) return 0;

    // Convert dates to distinct YYYY-MM-DD set
    const activeDays = new Set(
        activityDates.map(d => {
            const date = new Date(d);
            return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
        })
    );

    const today = new Date();
    const todayStr = `${today.getUTCFullYear()}-${String(today.getUTCMonth() + 1).padStart(2, '0')}-${String(today.getUTCDate()).padStart(2, '0')}`;

    const yesterday = new Date(today);
    yesterday.setUTCDate(today.getUTCDate() - 1);
    const yesterdayStr = `${yesterday.getUTCFullYear()}-${String(yesterday.getUTCMonth() + 1).padStart(2, '0')}-${String(yesterday.getUTCDate()).padStart(2, '0')}`;

    // Streak must include either today or yesterday to be active
    let checkDate = new Date(today);
    if (!activeDays.has(todayStr)) {
        if (!activeDays.has(yesterdayStr)) {
            return 0; // Streak broken
        }
        checkDate = yesterday;
    }

    let streak = 0;
    while (true) {
        const dateStr = `${checkDate.getUTCFullYear()}-${String(checkDate.getUTCMonth() + 1).padStart(2, '0')}-${String(checkDate.getUTCDate()).padStart(2, '0')}`;
        if (activeDays.has(dateStr)) {
            streak++;
            checkDate.setUTCDate(checkDate.getUTCDate() - 1);
        } else {
            break;
        }
    }

    return streak;
}

export async function GET() {
    try {
        await dbConnect();

        const session = await getServerSession(authOptions);
        const user = session?.user?.id;
        
        if (!user) {
            return Response.json({
                success: false,
                message: "Unauthorized: User not logged in",
            }, { status: 401 });
        }

        const mongooseID = new mongoose.Types.ObjectId(user);

        // Fetch documents
        const documents = await DocumentModel.find({ user: mongooseID }).sort({ createdAt: -1 });
        const totalDocuments = documents.length;

        // Fetch recent documents (top 3)
        const recentDocs = documents.slice(0, 3).map(doc => {
            // Estimated pages based on text content if pages field is not explicitly present (~2500 chars/page)
            const estimatedPages = doc.pages || (doc.content ? Math.max(1, Math.round(doc.content.length / 2500)) : 1);
            return {
                id: doc._id.toString(),
                title: doc.originalFileName || doc.topic || "Untitled Document",
                date: doc.createdAt,
                pages: estimatedPages,
            };
        });

        // Fetch quizzes
        const quizzes = await QuizModel.find({ user: mongooseID });
        const totalQuizzesTaken = quizzes.reduce((acc, quiz) => acc + (quiz.totalAttempts || 0), 0);
        
        // Calculate average score & collect activity dates
        let totalScore = 0;
        let scoreCount = 0;
        const activityDates: Date[] = [];

        documents.forEach(doc => {
            if (doc.createdAt) activityDates.push(new Date(doc.createdAt));
        });

        quizzes.forEach(quiz => {
            if (quiz.createdAt) activityDates.push(new Date(quiz.createdAt));
            if (quiz.attempts && quiz.attempts.length > 0) {
                quiz.attempts.forEach((attempt: IQuizAttempt) => {
                    if (attempt.completedAt) activityDates.push(new Date(attempt.completedAt));
                    if (attempt.score && typeof attempt.score.percentage === 'number') {
                        totalScore += attempt.score.percentage;
                        scoreCount++;
                    }
                });
            }
        });
        
        const averageScore = scoreCount > 0 ? Math.round(totalScore / scoreCount) : 0;
        const studyStreak = calculateStudyStreak(activityDates);

        return Response.json({
            success: true,
            data: {
                totalDocuments,
                totalQuizzesTaken,
                averageScore,
                studyStreak,
                recentDocs
            }
        }, { status: 200 });

    } catch (error) {
        console.error("Dashboard fetch error:", error);
        return Response.json({
            success: false,
            message: "Failed to fetch dashboard data",
        }, { status: 500 });
    }
}
